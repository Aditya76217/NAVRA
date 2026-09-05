"""RailPulse — Station timetable, Corridor Headway & What-If Simulation endpoints."""

from fastapi import APIRouter, HTTPException, Query, Depends
from pydantic import BaseModel
from typing import Optional, List, Dict
from datetime import datetime

router = APIRouter()


class WhatIfRequest(BaseModel):
    """What-if corridor simulation request."""
    train_id: str
    added_dwell_minutes: float = 0.0
    speed_restriction_kmph: Optional[float] = None
    restriction_length_km: float = 0.0
    preceding_train_gap_km: Optional[float] = None
    weather_severity: str = "NORMAL"  # NORMAL, FOG, HEAVY_RAIN


@router.post("/api/prediction/what-if")
async def calculate_what_if_scenario(req: WhatIfRequest):
    """Simulate a what-if operational perturbation and return predicted ETA delta."""
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    base_eta = eta_service.get_eta(req.train_id)
    if not base_eta:
        raise HTTPException(status_code=404, detail=f"Train {req.train_id} not found")

    # Calculate simulated penalties
    dwell_penalty = max(0.0, req.added_dwell_minutes)
    
    speed_penalty = 0.0
    if req.speed_restriction_kmph and req.speed_restriction_kmph < 100:
        normal_time = (req.restriction_length_km / 100.0) * 60.0
        restricted_time = (req.restriction_length_km / max(10.0, req.speed_restriction_kmph)) * 60.0
        speed_penalty = max(0.0, restricted_time - normal_time)

    headway_penalty = 0.0
    if req.preceding_train_gap_km is not None and req.preceding_train_gap_km < 5.0:
        headway_penalty = (5.0 - req.preceding_train_gap_km) * 2.5

    weather_penalty = {"NORMAL": 0.0, "FOG": 12.0, "HEAVY_RAIN": 8.0}.get(req.weather_severity, 0.0)

    total_delta = round(dwell_penalty + speed_penalty + headway_penalty + weather_penalty, 1)

    # Base destination delay
    base_dest_delay = base_eta.get("expected_destination_delay_minutes", 0.0)
    simulated_dest_delay = round(base_dest_delay + total_delta, 1)

    # Calculate station-by-station impact
    station_impacts = []
    accum = 0.0
    for s in base_eta.get("station_etas", []):
        if not s.get("is_completed", False):
            accum += round(total_delta * 0.2, 1)
            accum = min(accum, total_delta)
        station_impacts.append({
            "station_code": s.get("station_code"),
            "station_name": s.get("station_name"),
            "base_eta": s.get("predicted_arrival"),
            "simulated_delay_delta": round(accum, 1) if not s.get("is_completed") else 0.0,
            "is_completed": s.get("is_completed"),
        })

    return {
        "train_id": req.train_id,
        "base_destination_eta": base_eta.get("destination_eta"),
        "base_destination_delay": base_dest_delay,
        "simulated_destination_delay": simulated_dest_delay,
        "total_delay_increase_minutes": total_delta,
        "breakdown": {
            "dwell_penalty": round(dwell_penalty, 1),
            "speed_restriction_penalty": round(speed_penalty, 1),
            "headway_congestion_penalty": round(headway_penalty, 1),
            "weather_penalty": round(weather_penalty, 1),
        },
        "station_impacts": station_impacts,
    }


@router.get("/api/station/{station_code}/timetable")
async def get_station_timetable(station_code: str):
    """Get all arriving and departing trains for a specific station."""
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    stn_query = station_code.strip().upper()
    station = eta_service.train_service.get_station(stn_query)

    # If not found directly by code, check all stations by code or name match
    if not station:
        for s_info in eta_service.train_service.get_all_stations():
            code = s_info.get("station_code", "").upper()
            name = s_info.get("station_name", "").upper()
            if stn_query == code or stn_query in name or name in stn_query:
                station = s_info
                stn_query = code
                break

    trains = eta_service.get_train_list_with_status()
    
    arrivals = []
    departures = []

    for t in trains:
        sched = eta_service.train_service.get_schedule(t["train_id"])
        eta_data = eta_service.get_eta(t["train_id"]) or {}
        station_etas = eta_data.get("station_etas", [])

        # Check if this station is in train's schedule
        for idx, stop in enumerate(sched):
            stop_code = stop.get("station_code", "").upper()
            stop_name = stop.get("station_name", "").upper()
            stn_name = (station.get("station_name", "") if station else "").upper()

            if stop_code == stn_query or (stn_name and stop_name == stn_name):
                intermediate_list = [s["station_name"] for s in sched[1:-1] if s.get("station_name")]
                intermediate_display = ", ".join(intermediate_list[:2]) if intermediate_list else "Non-Stop"
                if len(intermediate_list) > 2:
                    intermediate_display += f" +{len(intermediate_list) - 2} more"

                matching_eta = next((e for e in station_etas if e.get("station_code") == stop["station_code"]), {})

                is_origin = idx == 0
                is_destination = idx == len(sched) - 1

                arr_sched = stop.get("scheduled_arrival") if not is_origin else stop.get("scheduled_departure")
                if not arr_sched or arr_sched == "00:00":
                    arr_sched = stop.get("scheduled_departure") or "00:00"

                dep_sched = stop.get("scheduled_departure") if not is_destination else stop.get("scheduled_arrival")
                if not dep_sched or dep_sched == "00:00":
                    dep_sched = stop.get("scheduled_arrival") or "00:00"

                delay_mins = int(round(matching_eta.get("expected_delay_minutes", t.get("current_delay_minutes", 0)) or 0))

                arr_pred = matching_eta.get("predicted_arrival")
                dep_pred = matching_eta.get("predicted_departure") or matching_eta.get("predicted_arrival")

                def _add_mins_clock(base: str, added: int) -> str:
                    if not base:
                        return "12:00"
                    try:
                        parts = base.strip().split(" ")[0].split(":")
                        total = (int(parts[0]) * 60 + int(parts[1]) + added) % 1440
                        return f"{total // 60:02d}:{total % 60:02d}"
                    except Exception:
                        return base

                if delay_mins > 0:
                    if not arr_pred or arr_pred == arr_sched:
                        arr_pred = _add_mins_clock(arr_sched, delay_mins)
                    if not dep_pred or dep_pred == dep_sched:
                        dep_pred = _add_mins_clock(dep_sched, delay_mins)
                else:
                    arr_pred = arr_sched
                    dep_pred = dep_sched

                if not is_origin:
                    arrivals.append({
                        "train_id": t["train_id"],
                        "train_name": t["train_name"],
                        "source_station": t["source_station"],
                        "destination_station": t["destination_station"],
                        "intermediate_stations": intermediate_list,
                        "intermediate_summary": intermediate_display,
                        "scheduled_time": arr_sched,
                        "predicted_time": arr_pred,
                        "delay_minutes": delay_mins,
                        "platform": f"PF-{(int(t['train_id']) % 7) + 1}",
                        "status": t.get("status", "ON_TIME"),
                        "is_origin": False,
                        "is_destination": is_destination,
                    })
                if not is_destination:
                    departures.append({
                        "train_id": t["train_id"],
                        "train_name": t["train_name"],
                        "source_station": t["source_station"],
                        "destination_station": t["destination_station"],
                        "intermediate_stations": intermediate_list,
                        "intermediate_summary": intermediate_display,
                        "scheduled_time": dep_sched,
                        "predicted_time": dep_pred,
                        "delay_minutes": delay_mins,
                        "platform": f"PF-{(int(t['train_id']) % 7) + 1}",
                        "status": t.get("status", "ON_TIME"),
                        "is_origin": is_origin,
                        "is_destination": False,
                    })

    return {
        "station_code": stn_query,
        "station_name": station.get("station_name", stn_query) if station else stn_query,
        "total_movements": len(arrivals) + len(departures),
        "arrivals": sorted(arrivals, key=lambda x: str(x.get("predicted_time") or x.get("scheduled_time") or "")),
        "departures": sorted(departures, key=lambda x: str(x.get("predicted_time") or x.get("scheduled_time") or "")),
    }


from app.api.auth import get_current_user_scope


@router.get("/api/corridors")
async def list_corridors(
    zone_id: Optional[str] = Query(None, description="Railway Zone ID"),
    user_scope: Dict[str, Any] = Depends(get_current_user_scope),
):
    """List High Density Network (HDN) corridors strictly separated by Railway Zone.
    Enforces server-side RBAC: Zone Controllers can only access their assigned zone.
    """
    from app.services.eta_service import eta_service
    from app.services.train_service import get_corridors_by_zone, get_zone, get_divisions

    if not eta_service.is_initialized:
        eta_service.initialize()

    role = user_scope.get("role", "PASSENGER")
    user_zone_id = (user_scope.get("zone_id") or "").lower()

    # Determine target zone
    target_zone_id = zone_id.lower() if zone_id else None

    # Strict Access Control:
    if role == "ZONE_CONTROLLER":
        if not user_zone_id:
            user_zone_id = "ncr"
        if target_zone_id and target_zone_id != user_zone_id:
            zone_obj = get_zone(target_zone_id)
            zone_name = zone_obj.get("name") if zone_obj else target_zone_id.upper()
            raise HTTPException(
                status_code=403,
                detail=f"Zone Corridor Access Restricted: You are assigned to Zone '{user_zone_id.upper()}' and cannot view or manage corridors in Zone '{zone_name}' ({target_zone_id.upper()})."
            )
        target_zone_id = user_zone_id
    elif role == "DIVISION_CONTROLLER":
        if not user_zone_id:
            user_zone_id = "ncr"
        if target_zone_id and target_zone_id != user_zone_id:
            raise HTTPException(
                status_code=403,
                detail=f"Division Access Restricted: You can only monitor corridors within your parent zone '{user_zone_id.upper()}'."
            )
        target_zone_id = user_zone_id
    elif not target_zone_id and role != "ADMIN":
        target_zone_id = user_zone_id or "ncr"

    # Get corridors for target zone
    raw_corridors = get_corridors_by_zone(target_zone_id)
    all_trains = eta_service.get_train_list_with_status()
    trains_map = {t["train_id"]: t for t in all_trains}

    enriched_corridors = []
    for c in raw_corridors:
        active_trains = [trains_map[tid] for tid in c.get("train_ids", []) if tid in trains_map]
        enriched_corridors.append({
            **c,
            "active_trains": active_trains,
            "active_trains_count": len(active_trains),
        })

    zone_info = get_zone(target_zone_id) if target_zone_id else None
    divisions = get_divisions(target_zone_id) if target_zone_id else []

    return {
        "corridors": enriched_corridors,
        "zone_id": target_zone_id,
        "zone_name": zone_info.get("name") if zone_info else "All Indian Railways Zones",
        "divisions": [d.get("name") for d in divisions],
        "caller_scope": {
            "role": role,
            "user_zone_id": user_zone_id,
            "authorized": True,
        }
    }


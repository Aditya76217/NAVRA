"""RailPulse — Train endpoints."""

from fastapi import APIRouter, HTTPException, Query, Depends
from typing import Optional

router = APIRouter()


@router.get("/api/stations")
async def list_stations():
    """List all available railway stations for autocomplete / dropdown selection."""
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    stations = eta_service.train_service.get_all_stations()
    # Sort stations alphabetically by name
    sorted_stations = sorted(stations, key=lambda s: s.get("station_name", ""))
    return {"stations": sorted_stations, "total": len(sorted_stations)}


@router.get("/api/trains")
async def list_trains(
    query: Optional[str] = Query(None, description="Search query"),
    source: Optional[str] = Query(None, description="Source station code or name"),
    destination: Optional[str] = Query(None, description="Destination station code or name"),
    zone_id: Optional[str] = Query(None, description="Filter by Railway Zone ID"),
    division_id: Optional[str] = Query(None, description="Filter by Railway Division ID"),
):
    """List active trains, with support for train number search or source->destination route search."""
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    status_list = eta_service.get_train_list_with_status()
    status_map = {s["train_id"]: s for s in status_list}

    if source and destination:
        route_trains = eta_service.train_service.search_trains_between(source, destination)
        result = []
        for t in route_trains:
            live = status_map.get(t["train_id"])
            if live:
                merged = {**live, **t}
            else:
                merged = {**t, "status": "ON_TIME", "current_delay_minutes": 0}
            result.append(merged)
        trains = result
    elif query:
        search_results = eta_service.train_service.search_trains(query)
        result = []
        for t in search_results:
            live = status_map.get(t["train_id"])
            if live:
                result.append({**live, **t})
            else:
                result.append({**t, "status": "ON_TIME", "current_delay_minutes": 0})
        trains = result
    else:
        trains = status_list

    # Filter by zone_id if specified
    if zone_id:
        trains = [t for t in trains if t.get("zone_id") == zone_id]

    # Filter by division_id if specified
    if division_id:
        trains = [t for t in trains if t.get("division_id") == division_id]

    return {"trains": trains, "total": len(trains)}


@router.get("/api/trains/overview")
async def trains_overview():
    """Get system overview statistics."""
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    return eta_service.get_overview_stats()


from app.api.auth import get_current_user_scope, require_operational_user


@router.get("/api/train/{train_id}")
async def get_train(
    train_id: str,
    user_scope: dict = Depends(get_current_user_scope),
):
    """Get train details filtered by authenticated role (Passenger-safe or Operator-complete).
    
    Security: Role is verified server-side via token. Query parameters cannot spoof operator role.
    """
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    train = eta_service.train_service.get_train(train_id)
    if not train:
        raise HTTPException(status_code=404, detail=f"Train {train_id} not found")

    state = eta_service.train_provider.get_train_state(train_id)
    schedule = eta_service.train_service.get_schedule(train_id)
    eta = eta_service.get_eta(train_id)

    current_idx = state.get("current_station_index", 0) if state else 0
    role = user_scope.get("role", "PASSENGER")
    is_operator = role.upper() in [
        "ZONE_CONTROLLER",
        "DIVISION_CONTROLLER",
        "ZONE_OPERATOR",
        "SECTION_CONTROLLER",
        "STATION_MASTER",
        "DIVISION_STATION_MASTER",
        "ROUTE_SECTION_OPERATOR",
        "ADMIN",
        "OPERATOR",
    ]

    # Humanized passenger location
    prev_stn = state.get("previous_location") or state.get("previous_station_name")
    next_stn = eta.get("next_station") or state.get("next_station_name")
    current_stn = state.get("current_location") or state.get("current_station_name")
    if state.get("is_at_station"):
        location_text = f"At {current_stn or 'station'}"
    elif prev_stn and next_stn:
        location_text = f"Between {prev_stn} and {next_stn}"
    elif current_stn:
        location_text = f"Near {current_stn}"
    else:
        location_text = "En route on mainline"

    # Weather summary
    raw_weather = eta.get("weather_data", {}) if eta else {}
    rainfall = raw_weather.get("rainfall_mm", 0)
    weather_summary = {
        "temperature_c": raw_weather.get("temperature_c", 28),
        "condition": raw_weather.get("condition", "Normal"),
        "visibility_km": raw_weather.get("visibility_km", 10),
        "alert": "Rain may cause minor delays along the route" if rainfall > 5 else None,
    }

    station_etas = eta.get("station_etas", []) if eta else []
    enriched_schedule = []
    for i, s in enumerate(schedule):
        eta_data = next((e for e in station_etas if e.get("station_code") == s.get("station_code")), {})
        platform_val = s.get("platform") or s.get("platform_number") or eta_data.get("platform")
        enriched_schedule.append({
            **s,
            "platform": platform_val,
            "is_completed": i < current_idx,
            "is_current": i == current_idx,
            "is_upcoming": i > current_idx,
            "predicted_arrival": eta_data.get("predicted_arrival", s.get("scheduled_arrival")),
            "expected_delay_minutes": eta_data.get("expected_delay_minutes", 0),
        })

    # If Passenger, sanitize technical telemetry and controls
    if not is_operator:
        safe_state = {
            "train_id": state.get("train_id"),
            "current_delay_minutes": state.get("current_delay_minutes", 0),
            "current_location_text": location_text,
            "is_at_station": state.get("is_at_station", False),
            "next_station_name": next_stn,
            "previous_location": prev_stn,
            "distance_to_next_km": state.get("distance_to_next_km"),
            "current_speed": state.get("current_speed", 0),
            "status": "RUNNING" if not state.get("is_at_station") else "HALTED",
        }
        safe_eta = {
            "train_id": eta.get("train_id"),
            "destination": eta.get("destination"),
            "destination_eta": eta.get("destination_eta"),
            "expected_destination_delay_minutes": eta.get("expected_destination_delay_minutes", 0),
            "confidence": eta.get("confidence", 0.85),
            "next_station": next_stn,
            "next_station_eta": eta.get("next_station_eta"),
            "station_etas": station_etas,
            "weather_summary": weather_summary,
        }
        return {
            "info": train,
            "state": safe_state,
            "schedule": enriched_schedule,
            "eta": safe_eta,
            "weather_summary": weather_summary,
            "humanized_location": location_text,
            "route_progress": round((current_idx / max(1, len(schedule) - 1)) * 100, 1) if schedule else 0,
            "total_stops": len(schedule),
            "completed_stops": current_idx + 1,
            "remaining_stops": max(0, len(schedule) - current_idx - 1),
            "role_view": "PASSENGER",
        }

    # Operator response contains full telemetry
    return {
        "info": train,
        "state": state,
        "schedule": enriched_schedule,
        "eta": eta,
        "weather_summary": weather_summary,
        "humanized_location": location_text,
        "route_progress": round((current_idx / max(1, len(schedule) - 1)) * 100, 1) if schedule else 0,
        "total_stops": len(schedule),
        "completed_stops": current_idx + 1,
        "remaining_stops": max(0, len(schedule) - current_idx - 1),
        "role_view": "OPERATOR",
    }


@router.get("/api/train/{train_id}/operator")
async def get_train_operator(
    train_id: str,
    user_scope: dict = Depends(require_operational_user)
):
    """Get full technical telemetry for authorized railway operators only."""
    return await get_train(train_id, user_scope=user_scope)


@router.get("/api/train/{train_id}/route")
async def get_train_route(train_id: str):
    """Get train route with station details."""
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    schedule = eta_service.train_service.get_schedule(train_id)
    if not schedule:
        raise HTTPException(status_code=404, detail=f"Route for train {train_id} not found")

    state = eta_service.train_provider.get_train_state(train_id)
    current_idx = state.get("current_station_index", 0) if state else 0
    eta = eta_service.get_eta(train_id)
    station_etas = eta.get("station_etas", []) if eta else []

    route_stations = []
    for i, s in enumerate(schedule):
        eta_data = next((e for e in station_etas if e.get("station_code") == s.get("station_code")), {})
        route_stations.append({
            **s,
            "is_completed": i < current_idx,
            "is_current": i == current_idx,
            "is_upcoming": i > current_idx,
            "predicted_arrival": eta_data.get("predicted_arrival", s.get("scheduled_arrival")),
            "expected_delay_minutes": eta_data.get("expected_delay_minutes", 0),
            "confidence": eta_data.get("confidence", 0),
        })

    train = eta_service.train_service.get_train(train_id)
    return {
        "train_id": train_id,
        "train_name": train.get("train_name", "") if train else "",
        "stations": route_stations,
        "current_station_index": current_idx,
        "total_distance_km": train.get("total_distance_km", 0) if train else 0,
    }

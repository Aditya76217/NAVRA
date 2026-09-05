"""NAVRA — Supabase Data Synchronization Engine.

Connects the backend directly to Supabase PostgREST tables.
Ensures real-time synchronization of train states, locations,
predictions, and operational incidents.
"""

import json
import logging
import threading
from datetime import datetime, timezone
from typing import Optional, Dict, List, Any
import urllib.request
import urllib.parse
import urllib.error

from app.config import settings

logger = logging.getLogger(__name__)


class SupabaseSyncEngine:
    """Synchronizes NAVRA data to Supabase database tables."""

    def __init__(self):
        self.base_url = settings.supabase_url.rstrip("/") if settings.supabase_url else ""
        self.anon_key = settings.supabase_anon_key or ""
        self.is_enabled = bool(self.base_url and self.anon_key)

    def _headers(self, prefer_merge: bool = False) -> Dict[str, str]:
        headers = {
            "apikey": self.anon_key,
            "Authorization": f"Bearer {self.anon_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if prefer_merge:
            headers["Prefer"] = "resolution=merge-duplicates,return=representation"
        return headers

    def _request(
        self,
        endpoint: str,
        method: str = "GET",
        data: Optional[Any] = None,
        prefer_merge: bool = False,
        timeout: float = 8.0,
    ) -> Optional[Any]:
        if not self.is_enabled:
            return None

        url = f"{self.base_url}/rest/v1/{endpoint}"
        payload = json.dumps(data).encode("utf-8") if data is not None else None
        headers = self._headers(prefer_merge=prefer_merge)

        try:
            req = urllib.request.Request(url, data=payload, headers=headers, method=method)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                resp_data = resp.read().decode("utf-8")
                return json.loads(resp_data) if resp_data else {}
        except urllib.error.HTTPError as e:
            err_msg = e.read().decode("utf-8") if e.fp else str(e)
            logger.warning(f"Supabase HTTP {e.code} error on {method} {endpoint}: {err_msg}")
            return None
        except Exception as e:
            logger.warning(f"Supabase connection error on {method} {endpoint}: {e}")
            return None

    def seed_database_if_empty(self):
        """Seed trains, stations, and schedules if tables in Supabase are empty."""
        if not self.is_enabled:
            logger.info("Supabase sync engine not enabled (missing URL or Anon Key)")
            return

        def _run_seed():
            try:
                # 1. Check trains
                existing_trains = self._request("trains?select=train_id&limit=1")
                if existing_trains is not None and len(existing_trains) > 0:
                    logger.info("Supabase trains table is already populated")
                    return

                from app.services.train_service import train_service
                train_service.load_data()

                all_trains = train_service.get_all_trains()
                all_stations = train_service.get_all_stations()

                logger.info(f"Seeding {len(all_stations)} stations to Supabase...")
                station_rows = []
                for s in all_stations:
                    station_rows.append({
                        "station_code": s["station_code"],
                        "station_name": s["station_name"],
                        "state": s.get("state", "Delhi"),
                        "zone": s.get("zone", "NR"),
                        "latitude": float(s.get("latitude", 28.6)),
                        "longitude": float(s.get("longitude", 77.2)),
                    })
                for i in range(0, len(station_rows), 50):
                    self._request("stations", method="POST", data=station_rows[i:i + 50], prefer_merge=True)

                logger.info(f"Seeding {len(all_trains)} trains to Supabase...")
                train_rows = []
                for t in all_trains:
                    train_rows.append({
                        "train_id": t["train_id"],
                        "train_name": t["train_name"],
                        "train_type": t.get("train_type", "Express"),
                        "source_station": t.get("source_station", "Origin"),
                        "source_station_code": t.get("source_station_code", "NDLS"),
                        "destination_station": t.get("destination_station", "Destination"),
                        "destination_station_code": t.get("destination_station_code", "PRYJ"),
                        "total_distance_km": float(t.get("total_distance_km", 500.0)),
                        "zone": t.get("zone", "NCR"),
                    })
                for i in range(0, len(train_rows), 50):
                    self._request("trains", method="POST", data=train_rows[i:i + 50], prefer_merge=True)

                logger.info("Seeding schedules to Supabase...")
                schedule_rows = []
                for t in all_trains:
                    tid = t["train_id"]
                    stops = train_service.get_schedule(tid)
                    for stop in stops:
                        schedule_rows.append({
                            "train_id": tid,
                            "station_code": stop["station_code"],
                            "station_name": stop["station_name"],
                            "sequence_number": int(stop.get("sequence_number", 1)),
                            "scheduled_arrival": stop.get("scheduled_arrival", "12:00"),
                            "scheduled_departure": stop.get("scheduled_departure", "12:05"),
                            "distance_from_source": float(stop.get("distance_from_source", 0.0)),
                            "day": int(stop.get("day", 1)),
                            "halt_minutes": float(stop.get("halt_minutes", 2.0)),
                        })
                for i in range(0, len(schedule_rows), 100):
                    self._request("schedules", method="POST", data=schedule_rows[i:i + 100], prefer_merge=True)

                logger.info("Seeding initial train states to Supabase...")
                from app.services.eta_service import eta_service
                states = eta_service.train_provider.get_all_train_states()
                now_str = datetime.now(timezone.utc).isoformat()
                state_rows = []
                for st in states:
                    state_rows.append({
                        "train_id": st["train_id"],
                        "latitude": float(st.get("latitude", 28.0)),
                        "longitude": float(st.get("longitude", 77.0)),
                        "current_speed": float(st.get("current_speed", 0.0)),
                        "current_delay_minutes": float(st.get("current_delay_minutes", 0.0)),
                        "current_station_code": st.get("current_station_code"),
                        "current_station_name": st.get("current_station_name"),
                        "next_station_code": st.get("next_station_code"),
                        "next_station_name": st.get("next_station_name"),
                        "current_section_progress": float(st.get("current_section_progress", 0.0)),
                        "is_at_station": bool(st.get("is_at_station", False)),
                        "data_source": "SIMULATED",
                        "last_updated": now_str,
                    })
                if state_rows:
                    self._request("train_states", method="POST", data=state_rows, prefer_merge=True)

                logger.info("Supabase database successfully initialized with Railway core data!")
            except Exception as e:
                logger.warning(f"Error during Supabase seeding: {e}", exc_info=True)

        threading.Thread(target=_run_seed, daemon=True).start()

    def sync_train_state(self, state: Dict[str, Any]):
        """Upsert updated train state to Supabase."""
        if not self.is_enabled or "train_id" not in state:
            return

        payload = [{
            "train_id": state["train_id"],
            "latitude": float(state.get("latitude", 0.0)),
            "longitude": float(state.get("longitude", 0.0)),
            "current_speed": float(state.get("current_speed", 0.0)),
            "current_delay_minutes": float(state.get("current_delay_minutes", 0.0)),
            "current_station_code": state.get("current_station_code"),
            "current_station_name": state.get("current_station_name"),
            "next_station_code": state.get("next_station_code"),
            "next_station_name": state.get("next_station_name"),
            "current_section_progress": float(state.get("current_section_progress", 0.0)),
            "is_at_station": bool(state.get("is_at_station", False)),
            "data_source": state.get("data_source", "SIMULATED"),
            "last_updated": datetime.now(timezone.utc).isoformat(),
        }]

        def _do_sync():
            self._request("train_states", method="POST", data=payload, prefer_merge=True)

        threading.Thread(target=_do_sync, daemon=True).start()

    def record_train_location(self, location: Dict[str, Any]):
        """Append high-frequency GPS / RTIS location telemetry to Supabase."""
        if not self.is_enabled or "train_id" not in location:
            return

        payload = [{
            "train_id": location["train_id"],
            "latitude": float(location.get("latitude", 0.0)),
            "longitude": float(location.get("longitude", 0.0)),
            "speed": float(location.get("speed", 0.0)),
            "heading": float(location.get("heading", 0.0)),
            "nearest_section": location.get("nearest_section", ""),
            "data_source": location.get("data_source", "SIMULATED"),
            "is_anomaly": bool(location.get("is_anomaly", False)),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }]

        def _do_record():
            self._request("train_locations", method="POST", data=payload)

        threading.Thread(target=_do_record, daemon=True).start()

    def sync_prediction(self, train_id: str, prediction_data: Dict[str, Any], confidence: float = 0.95):
        """Save latest dynamic prediction into Supabase."""
        if not self.is_enabled:
            return

        payload = [{
            "train_id": train_id,
            "prediction_data": prediction_data,
            "confidence": float(confidence),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }]

        def _do_pred():
            self._request("predictions", method="POST", data=payload)

        threading.Thread(target=_do_pred, daemon=True).start()

    def sync_incident(self, incident: Dict[str, Any]) -> bool:
        """Create new operational incident in Supabase."""
        if not self.is_enabled:
            return False

        payload = [{
            "id": incident["id"],
            "timestamp": incident.get("timestamp") or datetime.now(timezone.utc).isoformat(),
            "type": incident.get("type", "SIGNAL_HOLD"),
            "severity": incident.get("severity", "MEDIUM"),
            "corridor_id": incident.get("corridor_id", "HDN-1"),
            "station_code": incident.get("station_code"),
            "section": incident.get("section", ""),
            "title": incident.get("title", ""),
            "description": incident.get("description", ""),
            "affected_trains": incident.get("affected_trains", []),
            "status": incident.get("status", "ACTIVE"),
            "logged_by": incident.get("logged_by", "controller"),
            "impact_eta_min": int(incident.get("impact_eta_min", 0)),
        }]

        res = self._request("incidents", method="POST", data=payload, prefer_merge=True)
        return res is not None

    def resolve_incident(self, incident_id: str, resolved_by: str) -> bool:
        """Mark operational incident resolved in Supabase."""
        if not self.is_enabled:
            return False

        payload = {
            "status": "RESOLVED",
            "resolved_at": datetime.now(timezone.utc).isoformat(),
            "resolved_by": resolved_by,
        }
        res = self._request(f"incidents?id=eq.{incident_id}", method="PATCH", data=payload)
        return res is not None

    def fetch_incidents(self, corridor_id: Optional[str] = None, train_id: Optional[str] = None, status: Optional[str] = None) -> Optional[List[Dict]]:
        """Fetch incidents from Supabase."""
        if not self.is_enabled:
            return None

        query = "incidents?select=*&order=timestamp.desc"
        if corridor_id:
            query += f"&corridor_id=eq.{corridor_id}"
        if status:
            query += f"&status=eq.{status.upper()}"

        res = self._request(query)
        if res is not None and isinstance(res, list):
            if train_id:
                res = [r for r in res if train_id in r.get("affected_trains", [])]
            return res
        return None


supabase_sync = SupabaseSyncEngine()

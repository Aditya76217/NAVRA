"""RailPulse — Simulated train position/speed/delay provider.

This provider simulates current train data for the prototype.
In production, this would be replaced by an authorized Indian Railways data feed.

DEMO / SIMULATED DATA
"""

import random
import math
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, List
from abc import ABC, abstractmethod

logger = logging.getLogger(__name__)


class TrainProviderBase(ABC):
    """Abstract interface for train data providers.
    
    This interface can be implemented by:
    - SimulatedTrainProvider (prototype)
    - AuthorizedRailwayProvider (future production)
    """

    @abstractmethod
    def get_train_state(self, train_id: str) -> Optional[Dict]:
        """Get current state for a specific train."""
        pass

    @abstractmethod
    def get_all_train_states(self) -> List[Dict]:
        """Get current state for all active trains."""
        pass


def calculate_bearing(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    try:
        lat1_r, lon1_r = math.radians(lat1), math.radians(lon1)
        lat2_r, lon2_r = math.radians(lat2), math.radians(lon2)
        dlon = lon2_r - lon1_r
        y = math.sin(dlon) * math.cos(lat2_r)
        x = math.cos(lat1_r) * math.sin(lat2_r) - math.sin(lat1_r) * math.cos(lat2_r) * math.cos(dlon)
        bearing = math.degrees(math.atan2(y, x))
        return round((bearing + 360) % 360, 1)
    except Exception:
        return 0.0


def bearing_to_cardinal(deg: float) -> str:
    dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
    ix = round(deg / 22.5) % 16
    return dirs[ix]


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    try:
        R = 6371.0
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return round(R * c, 1)
    except Exception:
        return 12.5


class SimulatedTrainProvider(TrainProviderBase):
    """Simulated train data provider for development/demo with RTIS-compatible architecture.
    
    Generates realistic-looking train position, speed, heading, and GPS data.
    Data is clearly marked as SIMULATED / RTIS-READY.
    """

    def __init__(self):
        self._train_states: Dict[str, Dict] = {}
        self._schedules: Dict[str, List[Dict]] = {}
        self._initialized = False

    def initialize_trains(self, trains: List[Dict], schedules: Dict[str, List[Dict]]):
        """Initialize simulated states for trains."""
        self._schedules = schedules
        for train in trains:
            tid = train["train_id"]
            schedule = schedules.get(tid, [])
            if not schedule:
                continue

            total_stops = len(schedule)
            if total_stops < 2:
                continue

            current_idx = random.randint(0, max(0, total_stops - 2))
            current_station = schedule[current_idx]
            next_station = schedule[min(current_idx + 1, total_stops - 1)]
            prev_station = schedule[max(0, current_idx - 1)] if current_idx > 0 else current_station

            # Generate realistic delay (-5 to +60 min, weighted toward small delays)
            delay = max(-5, random.gauss(10, 15))
            delay = round(delay, 1)

            # Generate speed (0 if at station, 30-130 km/h otherwise)
            at_station = random.random() < 0.2
            speed = 0.0 if at_station else round(random.uniform(30, 130), 1)

            # Coordinates
            cur_lat = current_station.get("latitude", 28.6139 + random.uniform(-2, 2))
            cur_lon = current_station.get("longitude", 77.2090 + random.uniform(-2, 2))
            next_lat = next_station.get("latitude", cur_lat + 0.5)
            next_lon = next_station.get("longitude", cur_lon + 0.5)

            # Interpolate position if between stations
            progress = 0.0 if at_station else round(random.uniform(0.1, 0.9), 2)
            lat = cur_lat if at_station else cur_lat + (next_lat - cur_lat) * progress
            lon = cur_lon if at_station else cur_lon + (next_lon - cur_lon) * progress

            # Heading & distance calculation
            bearing_deg = calculate_bearing(lat, lon, next_lat, next_lon)
            cardinal = bearing_to_cardinal(bearing_deg)
            dist_next = 0.0 if at_station else haversine_km(lat, lon, next_lat, next_lon)

            # Section identification
            sec_name = f"{current_station.get('station_code', 'STN')}-{next_station.get('station_code', 'STN')} Section (Block {current_idx + 1})"
            cur_loc_desc = (
                f"Station Platform {current_station.get('station_name')}"
                if at_station
                else f"Inter-block between {current_station.get('station_name')} and {next_station.get('station_name')}"
            )
            prev_loc_desc = f"{prev_station.get('station_name', 'Origin')} ({prev_station.get('station_code', '')})"

            self._train_states[tid] = {
                "train_id": tid,
                "latitude": round(lat, 4),
                "longitude": round(lon, 4),
                "current_speed": speed,
                "current_delay_minutes": delay,
                "heading": bearing_deg,
                "heading_cardinal": cardinal,
                "heading_display": f"{bearing_deg}° {cardinal}",
                "current_location": cur_loc_desc,
                "previous_location": prev_loc_desc,
                "previous_station_code": prev_station.get("station_code", ""),
                "previous_station_name": prev_station.get("station_name", ""),
                "current_station_code": current_station.get("station_code", ""),
                "current_station_name": current_station.get("station_name", ""),
                "next_station": next_station.get("station_name", ""),
                "next_station_code": next_station.get("station_code", ""),
                "next_station_name": next_station.get("station_name", ""),
                "distance_to_next_km": dist_next,
                "route_section": sec_name,
                "current_section_progress": progress,
                "is_at_station": at_station,
                "current_station_index": current_idx,
                "gps_accuracy_meters": round(random.uniform(2.5, 6.0), 1),
                "satellites_connected": random.randint(9, 14),
                "timestamp": datetime.utcnow().isoformat(),
                "last_updated": datetime.utcnow().isoformat(),
                "data_source": "SIMULATED_GPS_RTIS_READY",
            }

        self._initialized = True
        logger.info(f"Initialized simulated states for {len(self._train_states)} trains")

    def get_train_state(self, train_id: str) -> Optional[Dict]:
        return self._train_states.get(train_id)

    def get_all_train_states(self) -> List[Dict]:
        return list(self._train_states.values())

    def update_train_state(self, train_id: str, updates: Dict):
        """Manually update a train's simulated state (for simulation controls)."""
        if train_id in self._train_states:
            self._train_states[train_id].update(updates)
            now_iso = datetime.now(timezone.utc).isoformat()
            self._train_states[train_id]["last_updated"] = now_iso
            self._train_states[train_id]["timestamp"] = now_iso
            logger.info(f"Updated simulated state for train {train_id}: {list(updates.keys())}")

            # Push state and telemetry to Supabase
            try:
                from app.services.supabase_sync import supabase_sync
                supabase_sync.sync_train_state(self._train_states[train_id])
                supabase_sync.record_train_location({
                    "train_id": train_id,
                    "latitude": self._train_states[train_id].get("latitude"),
                    "longitude": self._train_states[train_id].get("longitude"),
                    "speed": self._train_states[train_id].get("current_speed", 0.0),
                    "heading": self._train_states[train_id].get("heading", 0.0),
                    "nearest_section": self._train_states[train_id].get("route_section", ""),
                    "data_source": self._train_states[train_id].get("data_source", "SIMULATED"),
                })
            except Exception as e:
                logger.debug(f"Supabase sync failed: {e}")

    def tick(self, train_id: str = None):
        """Advance simulation by one time step."""
        targets = [train_id] if train_id else list(self._train_states.keys())
        for tid in targets:
            if tid not in self._train_states:
                continue
            state = self._train_states[tid]

            # Advance position slightly along route
            if not state["is_at_station"]:
                state["current_section_progress"] = min(1.0, state["current_section_progress"] + random.uniform(0.01, 0.05))
                # Slight speed variation
                state["current_speed"] = max(0, state["current_speed"] + random.uniform(-4, 4))
                state["current_speed"] = round(min(160, state["current_speed"]), 1)
                state["distance_to_next_km"] = max(0.5, round(state["distance_to_next_km"] - random.uniform(0.5, 1.8), 1))

            # Slight delay variation
            state["current_delay_minutes"] = round(
                state["current_delay_minutes"] + random.uniform(-0.3, 0.3), 1
            )
            now_iso = datetime.now(timezone.utc).isoformat()
            state["last_updated"] = now_iso
            state["timestamp"] = now_iso

            # Sync to Supabase
            try:
                from app.services.supabase_sync import supabase_sync
                supabase_sync.sync_train_state(state)
                supabase_sync.record_train_location({
                    "train_id": tid,
                    "latitude": state.get("latitude"),
                    "longitude": state.get("longitude"),
                    "speed": state.get("current_speed", 0.0),
                    "heading": state.get("heading", 0.0),
                    "nearest_section": state.get("route_section", ""),
                    "data_source": state.get("data_source", "SIMULATED"),
                })
            except Exception:
                pass

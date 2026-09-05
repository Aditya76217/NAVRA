"""RailPulse — Pydantic models for routes and sections."""

from pydantic import BaseModel
from typing import Optional, List


class Section(BaseModel):
    """A railway section between two adjacent stations."""
    section_id: str
    source_station_code: str
    source_station_name: str
    destination_station_code: str
    destination_station_name: str
    distance_km: float
    historical_avg_travel_time_min: Optional[float] = None
    historical_median_travel_time_min: Optional[float] = None
    historical_travel_time_std: Optional[float] = None
    average_speed_kmph: Optional[float] = None
    speed_limit_kmph: Optional[float] = None


class Route(BaseModel):
    """A train's route as a sequence of stations and sections."""
    train_id: str
    train_name: str
    source_station: str
    destination_station: str
    total_distance_km: float
    sections: List[Section] = []
    station_sequence: List[str] = []  # station codes in order


class RouteProgress(BaseModel):
    """Current route progress of a train."""
    train_id: str
    total_stations: int
    completed_stations: int
    current_station_index: int
    current_section_index: int
    remaining_distance_km: float
    completed_distance_km: float
    progress_pct: float  # 0–100

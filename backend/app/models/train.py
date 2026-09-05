"""RailPulse — Pydantic models for trains."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class TrainBase(BaseModel):
    """Base train information."""
    train_id: str
    train_name: str
    train_type: Optional[str] = None
    source_station: str
    source_station_code: str
    destination_station: str
    destination_station_code: str
    total_distance_km: Optional[float] = None
    zone: Optional[str] = None


class TrainCurrentState(BaseModel):
    """Current real-time state of a train."""
    train_id: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    current_speed: Optional[float] = None
    current_delay_minutes: float = 0.0
    current_station_code: Optional[str] = None
    current_station_name: Optional[str] = None
    next_station_code: Optional[str] = None
    next_station_name: Optional[str] = None
    current_section_progress: float = 0.0  # 0.0 to 1.0
    direction: Optional[str] = None
    is_at_station: bool = False
    last_updated: datetime = datetime.utcnow()
    data_source: str = "SIMULATED"


class TrainListItem(BaseModel):
    """Summary item for train listing."""
    train_id: str
    train_name: str
    source_station: str
    destination_station: str
    current_delay_minutes: float = 0.0
    current_station: Optional[str] = None
    next_station_eta: Optional[str] = None
    destination_eta: Optional[str] = None
    status: str = "ON_TIME"  # ON_TIME, DELAYED, SEVERELY_DELAYED
    data_source: str = "SIMULATED"


class TrainDetail(BaseModel):
    """Full train detail response."""
    info: TrainBase
    state: TrainCurrentState
    route_progress: Optional[float] = None  # 0.0 to 1.0
    total_stops: int = 0
    completed_stops: int = 0
    remaining_stops: int = 0

"""RailPulse — Pydantic models for stations."""

from pydantic import BaseModel
from typing import Optional


class Station(BaseModel):
    """Railway station."""
    station_code: str
    station_name: str
    state: Optional[str] = None
    zone: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class StationSchedule(BaseModel):
    """Station in a train's schedule."""
    station_code: str
    station_name: str
    sequence_number: int
    scheduled_arrival: Optional[str] = None
    scheduled_departure: Optional[str] = None
    distance_from_source: float = 0.0
    day: int = 1
    halt_minutes: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

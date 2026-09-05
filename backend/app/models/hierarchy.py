"""RailPulse — Pydantic models for Railway Zones and Divisions."""

from pydantic import BaseModel
from typing import Optional, List, Dict, Any


class RailwayDivision(BaseModel):
    """Division representation."""
    id: str
    zone_id: str
    zone_name: str
    name: str
    code: str
    headquarters: str
    status: str = "AUTHORIZED"  # "AUTHORIZED" or "LOCKED"
    train_count: int = 0
    active_alerts: int = 0
    on_time_percentage: float = 85.0
    avg_delay_minutes: float = 12.0
    weather_risk: str = "LOW"  # "LOW", "MODERATE", "ELEVATED"


class RailwayZone(BaseModel):
    """Railway Zone representation."""
    id: str
    name: str
    code: str
    headquarters: str
    status: str = "AUTHORIZED"  # "AUTHORIZED" or "LOCKED"
    division_count: int = 0
    divisions: List[RailwayDivision] = []
    total_active_trains: int = 0
    delayed_trains: int = 0
    on_time_percentage: float = 85.0
    avg_delay_minutes: float = 14.0
    active_alerts: int = 0
    weather_risk: str = "LOW"


class UserScope(BaseModel):
    """User authorization scope."""
    user_id: str
    username: str
    role: str
    zone_id: Optional[str] = None
    zone_name: Optional[str] = None
    division_id: Optional[str] = None
    division_name: Optional[str] = None
    authorized_divisions: List[str] = []

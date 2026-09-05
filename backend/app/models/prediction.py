"""RailPulse — Pydantic models for predictions."""

from pydantic import BaseModel
from typing import Optional, List, Dict
from datetime import datetime


class ETARange(BaseModel):
    """Expected ETA range."""
    early: str  # ISO time string
    late: str


class StationETA(BaseModel):
    """ETA prediction for a single station."""
    station_code: str
    station_name: str
    platform: Optional[str] = None
    scheduled_arrival: Optional[str] = None
    scheduled_departure: Optional[str] = None
    predicted_arrival: str
    predicted_departure: Optional[str] = None
    actual_arrival: Optional[str] = None
    actual_departure: Optional[str] = None
    expected_delay_minutes: float
    predicted_dwell_minutes: Optional[float] = None
    is_completed: bool = False
    is_current: bool = False
    confidence: float = 0.0


class ETAPrediction(BaseModel):
    """Full ETA prediction for a train."""
    train_id: str
    train_name: str
    current_location: Optional[str] = None
    current_speed: Optional[float] = None
    current_delay_minutes: float = 0.0
    next_station: Optional[str] = None
    next_station_code: Optional[str] = None
    next_station_eta: Optional[str] = None
    destination: Optional[str] = None
    destination_eta: Optional[str] = None
    expected_destination_delay_minutes: float = 0.0
    confidence: float = 0.0
    eta_range: Optional[ETARange] = None
    station_etas: List[StationETA] = []
    updated_at: datetime = datetime.utcnow()
    data_source: str = "SIMULATED"


class DelayFactor(BaseModel):
    """A factor contributing to ETA change."""
    factor: str
    impact_minutes: float
    description: str


class ETAChangeExplanation(BaseModel):
    """Explanation for a significant ETA change."""
    train_id: str
    previous_eta: str
    new_eta: str
    change_minutes: float
    factors: List[DelayFactor] = []
    timestamp: datetime = datetime.utcnow()


class PredictionDetail(BaseModel):
    """Detailed prediction view data."""
    train_id: str
    current_delay_minutes: float
    predicted_delay_trajectory: List[Dict[str, float]] = []
    station_etas: List[StationETA] = []
    travel_time_prediction_min: Optional[float] = None
    dwell_time_prediction_min: Optional[float] = None
    congestion_impact_min: Optional[float] = None
    signal_impact: Optional[str] = None
    weather_data: Optional[Dict] = None
    eta_history: List[Dict] = []
    explanation: Optional[ETAChangeExplanation] = None


class ModelMetrics(BaseModel):
    """Model performance metrics."""
    model_name: str
    model_type: str  # baseline, xgboost, lightgbm
    mae_minutes: float
    rmse_minutes: float
    within_5_min_pct: float
    within_10_min_pct: float
    within_15_min_pct: float
    is_selected: bool = False
    trained_at: Optional[str] = None
    training_samples: int = 0
    validation_samples: int = 0


class AllModelMetrics(BaseModel):
    """Comparison of all model metrics."""
    models: List[ModelMetrics] = []
    selected_model: Optional[str] = None
    selection_reason: Optional[str] = None

"""RailPulse — ETA and prediction endpoints."""

from fastapi import APIRouter, HTTPException
from typing import Optional

router = APIRouter()


@router.get("/api/train/{train_id}/eta")
async def get_train_eta(train_id: str, refresh: bool = False):
    """Get current ETA prediction for a train.
    
    This returns the latest ETA from the central platform state.
    All interfaces (website, mobile, dashboard, station display)
    consume this same endpoint.
    """
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    if refresh:
        prediction = await eta_service.update_prediction_async(train_id)
    else:
        prediction = eta_service.get_eta(train_id)

    if not prediction:
        raise HTTPException(status_code=404, detail=f"No prediction available for train {train_id}")

    return {
        "train_id": prediction.get("train_id"),
        "train_name": prediction.get("train_name", ""),
        "current_location": prediction.get("current_location", ""),
        "current_speed": prediction.get("current_speed"),
        "current_delay_minutes": prediction.get("current_delay_minutes", 0),
        "next_station": prediction.get("next_station"),
        "next_station_code": prediction.get("next_station_code"),
        "next_station_eta": prediction.get("next_station_eta"),
        "destination": prediction.get("destination"),
        "destination_eta": prediction.get("destination_eta"),
        "expected_destination_delay_minutes": prediction.get("expected_destination_delay_minutes", 0),
        "confidence": prediction.get("confidence", 0),
        "eta_range": prediction.get("eta_range"),
        "station_etas": prediction.get("station_etas", []),
        "updated_at": prediction.get("updated_at"),
        "data_source": prediction.get("data_source", "SIMULATED"),
    }


@router.get("/api/train/{train_id}/predictions")
async def get_train_predictions(train_id: str):
    """Get detailed prediction data including delay trajectory,
    weather, signal, congestion data, and ETA history."""
    from app.services.eta_service import eta_service

    if not eta_service.is_initialized:
        eta_service.initialize()

    prediction = eta_service.get_eta(train_id)
    if not prediction:
        raise HTTPException(status_code=404, detail=f"No prediction available for train {train_id}")

    history = eta_service.get_prediction_history(train_id)

    return {
        "train_id": train_id,
        "destination_eta": prediction.get("destination_eta"),
        "destination": prediction.get("destination"),
        "next_station": prediction.get("next_station"),
        "next_station_eta": prediction.get("next_station_eta"),
        "current_delay_minutes": prediction.get("current_delay_minutes", 0),
        "delay_trajectory": prediction.get("delay_trajectory", []),
        "station_etas": prediction.get("station_etas", []),
        "total_predicted_travel_time_min": prediction.get("total_predicted_travel_time_min"),
        "total_predicted_dwell_time_min": prediction.get("total_predicted_dwell_time_min"),
        "total_congestion_impact_min": prediction.get("total_congestion_impact_min"),
        "signal_state": prediction.get("signal_state"),
        "weather_data": prediction.get("weather_data"),
        "congestion_state": prediction.get("congestion_state"),
        "operational_state": prediction.get("operational_state"),
        "explanation_factors": prediction.get("explanation_factors", []),
        "eta_history": history,
        "confidence": prediction.get("confidence", 0),
        "eta_range": prediction.get("eta_range"),
        "updated_at": prediction.get("updated_at"),
        "data_source": prediction.get("data_source", "SIMULATED"),
    }

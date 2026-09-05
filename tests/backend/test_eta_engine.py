"""RailPulse — ETA Engine & Delay Propagation Tests."""

import pytest
from app.prediction.eta_engine import ETAEngine
from app.prediction.delay_propagation import DelayPropagator
from app.prediction.travel_time import TravelTimePredictor
from app.prediction.dwell_time import DwellTimePredictor
from app.prediction.congestion import CongestionPredictor


def test_travel_time_predictor_baseline():
    """Test travel-time predictor fallback to baseline."""
    predictor = TravelTimePredictor()
    features = {
        "distance_km": 100.0,
        "historical_avg_travel_time_min": 75.0,
        "current_speed": 80.0,
        "current_delay_minutes": 10.0,
    }
    res = predictor.predict(features)
    assert "predicted_travel_time_min" in res
    assert res["predicted_travel_time_min"] > 0
    assert res["prediction_source"] == "baseline"


def test_dwell_time_predictor_baseline():
    """Test dwell-time predictor baseline."""
    predictor = DwellTimePredictor()
    features = {
        "scheduled_halt_minutes": 5.0,
        "current_delay_minutes": 0.0,
    }
    res = predictor.predict(features)
    assert "predicted_dwell_time_min" in res
    assert res["predicted_dwell_time_min"] >= 0.5


def test_congestion_predictor_baseline():
    """Test congestion predictor baseline."""
    predictor = CongestionPredictor()
    features = {
        "congestion_score": 0.8,
        "signal_waiting_minutes": 5.0,
        "crossing_wait_minutes": 2.0,
    }
    res = predictor.predict(features)
    assert "predicted_additional_delay_min" in res
    assert res["predicted_additional_delay_min"] >= 0


def test_delay_propagation():
    """Test delay evolution across multi-station route."""
    propagator = DelayPropagator()
    remaining_sections = [
        {"destination_station_code": "AGC", "destination_station_name": "Agra Cantt", "scheduled_travel_time_min": 60},
        {"destination_station_code": "GWL", "destination_station_name": "Gwalior", "scheduled_travel_time_min": 50},
    ]
    travel_predictions = [65.0, 50.0]  # Section 1 adds 5 min delay
    dwell_predictions = [5.0, 3.0]
    congestion_predictions = [2.0, 1.0]  # Section 1 adds 2 min, Section 2 adds 1 min
    scheduled_times = [
        {"scheduled_arrival": "08:00", "day": 1},
        {"scheduled_arrival": "09:00", "day": 1},
    ]

    propagated = propagator.propagate(
        current_delay_minutes=10.0,
        remaining_sections=remaining_sections,
        travel_time_predictions=travel_predictions,
        dwell_time_predictions=dwell_predictions,
        congestion_predictions=congestion_predictions,
        scheduled_times=scheduled_times,
    )

    assert len(propagated) == 2
    # Delay at station 1: 10 + (65-60) + 2 = 17 min
    assert propagated[0]["expected_delay_minutes"] == 17.0
    # Delay at station 2: 17 + (50-50) + 1 = 18 min
    assert propagated[1]["expected_delay_minutes"] == 18.0


def test_eta_engine_full_flow():
    """Test complete ETA engine prediction generation."""
    engine = ETAEngine()
    train_state = {
        "train_id": "12001",
        "current_speed": 90.0,
        "current_delay_minutes": 15.0,
        "current_station_index": 1,
        "data_source": "SIMULATED",
    }
    schedule = [
        {"station_code": "NDLS", "station_name": "New Delhi", "scheduled_arrival": "06:00", "halt_minutes": 0, "day": 1},
        {"station_code": "GZB", "station_name": "Ghaziabad", "scheduled_arrival": "06:20", "halt_minutes": 2, "day": 1},
        {"station_code": "AGC", "station_name": "Agra Cantt", "scheduled_arrival": "07:55", "halt_minutes": 5, "day": 1},
        {"station_code": "GWL", "station_name": "Gwalior", "scheduled_arrival": "09:00", "halt_minutes": 3, "day": 1},
    ]
    section_stats = [
        {"mean_travel_time_min": 20, "distance_km": 24, "avg_speed_kmph": 72, "scheduled_travel_time_min": 20},
        {"mean_travel_time_min": 95, "distance_km": 171, "avg_speed_kmph": 108, "scheduled_travel_time_min": 95},
        {"mean_travel_time_min": 65, "distance_km": 117, "avg_speed_kmph": 108, "scheduled_travel_time_min": 65},
    ]

    prediction = engine.generate_prediction(
        train_state=train_state,
        schedule=schedule,
        section_stats=section_stats,
        signal_state={"aspect": "GREEN", "speed_factor": 1.0, "waiting_time_minutes": 0},
        operational_state={"speed_restriction_active": False},
        congestion_state={"congestion_score": 0.2, "trains_ahead": 0},
        weather_data={"temperature_c": 28, "rainfall_mm": 0, "visibility_km": 10, "is_extreme_weather": False},
    )

    assert prediction["train_id"] == "12001"
    assert prediction["next_station"] == "Agra Cantt"
    assert prediction["destination"] == "Gwalior"
    assert "destination_eta" in prediction
    assert prediction["confidence"] > 0
    assert len(prediction["station_etas"]) == 4  # 2 completed/current + 2 upcoming

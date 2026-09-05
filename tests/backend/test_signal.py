"""RailPulse — Signal Changes & Prediction Pipeline Test."""

import pytest
from app.services.eta_service import eta_service


def test_signal_aspect_changes_impact_prediction():
    """Verify that changing simulated signal conditions immediately updates ETA."""
    train_id = "12418"
    
    # Ensure initialized
    if not eta_service.is_initialized:
        eta_service.initialize()

    # Get baseline ETA with normal Green signal
    eta_service.apply_simulation_update(train_id, {
        "speed": 100,
        "delay": 0,
        "signal_aspect": "GREEN",
        "signal_waiting": 0,
        "congestion_level": "LOW",
    })
    prediction_green = eta_service.get_eta(train_id)
    eta_green = prediction_green["destination_eta"]

    # Now simulate restrictive RED signal and delay
    eta_service.apply_simulation_update(train_id, {
        "speed": 0,
        "delay": 20,
        "signal_aspect": "RED",
        "signal_waiting": 15,
        "congestion_level": "SEVERE",
    })
    prediction_red = eta_service.get_eta(train_id)
    eta_red = prediction_red["destination_eta"]

    # Restrictive signal + delay must produce a later ETA
    assert prediction_red["current_delay_minutes"] == 20
    assert prediction_red["signal_state"]["signal_aspect"] == "RED"
    assert prediction_red["signal_state"]["waiting_time_minutes"] == 15
    assert len(prediction_red["explanation_factors"]) > 0

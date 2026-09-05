"""RailPulse — End-to-End Central Platform Synchronization Test.

Requirement #58:
When current conditions change and platform recalculates ETA:
- Central Platform State updates
- API delivers updated ETA
- Web Client / Control Room / Station Display / Mobile clients all read the exact same state.
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.eta_service import eta_service

client = TestClient(app)


def test_central_platform_synchronization():
    """Verify all interfaces and endpoints receive identical synchronized ETA."""
    train_id = "12301"

    # Step 1: Initial State check
    res_initial = client.get(f"/api/train/{train_id}/eta")
    assert res_initial.status_code == 200
    initial_eta = res_initial.json()["destination_eta"]

    # Step 2: Trigger condition change via Simulation Update (Authenticated)
    login_res = client.post("/api/auth/login", json={"username": "admin", "password": "Demo@123"})
    assert login_res.status_code == 200
    token = login_res.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    update_payload = {
        "speed": 45,
        "delay": 25,
        "signal_aspect": "YELLOW",
        "signal_waiting": 5,
        "congestion_level": "HIGH",
        "trains_ahead": 3,
    }
    update_res = client.post(f"/api/simulation/update/{train_id}", json=update_payload, headers=headers)
    assert update_res.status_code == 200
    updated_body = update_res.json()
    new_dest_eta = updated_body["new_destination_eta"]

    # Step 3: Verify Central Service State
    central_eta_state = eta_service.get_eta(train_id)
    assert central_eta_state["destination_eta"] == new_dest_eta

    # Step 4: Verify Train Details endpoint (used by Web TrainDetails page & Mobile App)
    train_detail_res = client.get(f"/api/train/{train_id}")
    assert train_detail_res.status_code == 200
    assert train_detail_res.json()["eta"]["destination_eta"] == new_dest_eta

    # Step 5: Verify Train List endpoint (used by Web Overview, Control Room, Station Display & Mobile Home)
    trains_list_res = client.get("/api/trains")
    assert trains_list_res.status_code == 200
    matched_train = next(t for t in trains_list_res.json()["trains"] if t["train_id"] == train_id)
    assert matched_train["destination_eta"] == new_dest_eta

    # Step 6: Verify Predictions Detail endpoint (used by Web Prediction View)
    prediction_res = client.get(f"/api/train/{train_id}/predictions")
    assert prediction_res.status_code == 200
    assert prediction_res.json()["destination_eta"] == new_dest_eta
    assert prediction_res.json()["congestion_state"]["congestion_level"] == "HIGH"

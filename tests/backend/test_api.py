"""RailPulse — Backend API Unit & Integration Tests."""

import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    """Test health endpoint."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "NAVRA"
    assert "Navigation, Analysis, Visibility" in data["subtitle"]


def test_trains_list():
    """Test train listing endpoint."""
    response = client.get("/api/trains")
    assert response.status_code == 200
    data = response.json()
    assert "trains" in data
    assert len(data["trains"]) > 0
    first_train = data["trains"][0]
    assert "train_id" in first_train
    assert "train_name" in first_train
    assert "destination_eta" in first_train


def test_trains_search():
    """Test train search functionality."""
    response = client.get("/api/trains?query=Rajdhani")
    assert response.status_code == 200
    data = response.json()
    assert "trains" in data
    assert len(data["trains"]) > 0
    for train in data["trains"]:
        assert "rajdhani" in train["train_name"].lower() or "rajdhani" in train["train_id"].lower()


def test_train_overview_stats():
    """Test overview statistics endpoint."""
    response = client.get("/api/trains/overview")
    assert response.status_code == 200
    data = response.json()
    assert "total_active_trains" in data
    assert data["total_active_trains"] > 0
    assert "on_time_trains" in data
    assert "simulation_mode" in data


def test_train_detail():
    """Test train detail endpoint."""
    response = client.get("/api/train/12301")
    assert response.status_code == 200
    data = response.json()
    assert data["info"]["train_id"] == "12301"
    assert "schedule" in data
    assert "eta" in data
    assert len(data["schedule"]) > 0


def test_train_not_found():
    """Test 404 behavior for invalid train ID."""
    response = client.get("/api/train/99999999")
    assert response.status_code == 404


def test_train_eta_prediction():
    """Test ETA endpoint."""
    response = client.get("/api/train/12301/eta")
    assert response.status_code == 200
    data = response.json()
    assert data["train_id"] == "12301"
    assert "destination_eta" in data
    assert "confidence" in data
    assert 0.0 <= data["confidence"] <= 1.0
    assert "station_etas" in data


def test_train_predictions_detail():
    """Test detailed prediction endpoint."""
    response = client.get("/api/train/12301/predictions")
    assert response.status_code == 200
    data = response.json()
    assert "delay_trajectory" in data
    assert "explanation_factors" in data
    assert "signal_state" in data
    assert "weather_data" in data


def test_weather_status():
    """Test weather status endpoint."""
    response = client.get("/api/weather/status")
    assert response.status_code == 200
    data = response.json()
    assert "service" in data
    assert "available" in data


def test_model_metrics():
    """Test model metrics endpoint."""
    response = client.get("/api/model/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "models" in data


def test_corridors_list():
    """Test HDN corridors monitoring endpoint."""
    response = client.get("/api/corridors")
    assert response.status_code == 200
    data = response.json()
    assert "corridors" in data
    corridor_ids = [c["corridor_id"] for c in data["corridors"]]
    assert any("HDN" in cid or "COR" in cid for cid in corridor_ids)


def test_station_timetable():
    """Test station master timetable board endpoint."""
    response = client.get("/api/station/NDLS/timetable")
    assert response.status_code == 200
    data = response.json()
    assert data["station_code"] == "NDLS"
    assert "arrivals" in data
    assert "departures" in data


def test_what_if_prediction():
    """Test interactive What-If corridor simulation endpoint."""
    payload = {
        "train_id": "12301",
        "added_dwell_minutes": 5.0,
        "speed_restriction_kmph": 40.0,
        "restriction_length_km": 15.0,
        "weather_severity": "FOG",
    }
    response = client.post("/api/prediction/what-if", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["train_id"] == "12301"
    assert "total_delay_increase_minutes" in data
    assert data["total_delay_increase_minutes"] > 0
    assert "station_impacts" in data

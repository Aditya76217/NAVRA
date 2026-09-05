"""Test suite for Authentication and Operational Incidents APIs."""

import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_demo_users_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/auth/demo-users")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 6
        roles = [u["role"] for u in data]
        assert "PASSENGER" in roles
        assert "STATION_MASTER" in roles
        assert "DIVISION_STATION_MASTER" in roles
        assert "SECTION_CONTROLLER" in roles
        assert "ROUTE_SECTION_OPERATOR" in roles
        assert "ADMIN" in roles


@pytest.mark.asyncio
async def test_login_demo_user():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Invalid password must fail (401 Unauthorized)
        bad_login = await client.post(
            "/api/auth/login",
            json={"email": "passenger@railpulse.in", "password": "WrongPassword123"}
        )
        assert bad_login.status_code == 401

        # Valid password succeeds
        response = await client.post(
            "/api/auth/login",
            json={"email": "passenger@railpulse.in", "password": "Demo@123"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["user"]["role"] == "PASSENGER"

        # Test Division Station Master login
        div_sm_res = await client.post(
            "/api/auth/login",
            json={"email": "division_sm.hwh@railpulse.in", "password": "Demo@123"}
        )
        assert div_sm_res.status_code == 200
        assert div_sm_res.json()["user"]["role"] == "DIVISION_STATION_MASTER"

        # Test Route Section Operator login
        rso_res = await client.post(
            "/api/auth/login",
            json={"email": "operator.hdn2@railpulse.in", "password": "Demo@123"}
        )
        assert rso_res.status_code == 200
        assert rso_res.json()["user"]["role"] == "ROUTE_SECTION_OPERATOR"


@pytest.mark.asyncio
async def test_watchlist_toggle():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/auth/watchlist/toggle",
            json={"train_id": "12951"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["train_id"] == "12951"


@pytest.mark.asyncio
async def test_incidents_api():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Public list should be accessible without auth
        response = await client.get("/api/incidents")
        assert response.status_code == 200
        data = response.json()
        assert "incidents" in data
        assert len(data["incidents"]) > 0

        # 2. Anonymous creation must be rejected (401 Unauthorized)
        anon_create = await client.post(
            "/api/incidents",
            json={
                "type": "SIGNAL_HOLD",
                "severity": "HIGH",
                "corridor_id": "HDN-1",
                "station_code": "TDL",
                "section": "Tundla - Firozabad Section",
                "title": "Signal S-22 held for crossing",
                "description": "Freight bypass clear test",
                "affected_trains": ["12002"],
                "impact_eta_min": 10
            }
        )
        assert anon_create.status_code == 401

        # 3. Authenticate as Section Controller
        login_res = await client.post(
            "/api/auth/login",
            json={"username": "section_controller", "password": "Demo@123"}
        )
        assert login_res.status_code == 200
        token = login_res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 4. Authenticated incident creation
        create_res = await client.post(
            "/api/incidents",
            headers=headers,
            json={
                "type": "SIGNAL_HOLD",
                "severity": "HIGH",
                "corridor_id": "HDN-1",
                "station_code": "TDL",
                "section": "Tundla - Firozabad Section",
                "title": "Signal S-22 held for crossing",
                "description": "Freight bypass clear test",
                "affected_trains": ["12002"],
                "impact_eta_min": 10
            }
        )
        assert create_res.status_code == 200
        created = create_res.json()
        assert created["success"] is True
        incident_id = created["incident"]["id"]

        # 5. Resolve incident with operational token
        resolve_res = await client.post(
            f"/api/incidents/{incident_id}/resolve",
            headers=headers
        )
        assert resolve_res.status_code == 200
        assert resolve_res.json()["incident"]["status"] == "RESOLVED"

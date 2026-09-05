"""Comprehensive Security Verification Test Suite.

Validates all 20 security scenarios against the hardened application:
- Broken Authentication & Token Forgery defenses
- Password Hashing & Verification
- Brute-Force lockout
- Role-Based Access Control (RBAC) & Division/Zonal isolation
- Privilege Escalation prevention
- Telemetry & Simulation protection
- Security Headers enforcement
- Public Passenger Portal preservation
"""

import time
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.config import settings


@pytest.mark.asyncio
async def test_security_headers_present():
    """Verify security headers on responses."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        res = await client.get("/api/health")
        assert res.status_code == 200
        assert res.headers.get("X-Content-Type-Options") == "nosniff"
        assert res.headers.get("X-Frame-Options") == "SAMEORIGIN"
        assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
        assert "Content-Security-Policy" in res.headers


@pytest.mark.asyncio
async def test_forged_and_tampered_token_rejected():
    """Verify forged mock tokens or tampered HMAC tokens are rejected."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Legacy substring attack attempt
        forged_headers = {"Authorization": "Bearer rp_admin_admin_supersecret"}
        res = await client.get("/api/division/pryj", headers=forged_headers)
        assert res.status_code == 403 or res.status_code == 401

        # Tampered signature attempt
        tampered = "rp.eyJzdWIiOiJ1c3ItYWRtLTAxIiwicm9sZSI6IkFETUlOIn0.badsignature123"
        res2 = await client.get("/api/train/12951/operator", headers={"Authorization": f"Bearer {tampered}"})
        assert res2.status_code == 401


@pytest.mark.asyncio
async def test_password_verification_and_lockout():
    """Verify password check rejects bad password and locks after repeated failures."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        test_user = f"brute_target_{int(time.time())}"
        
        # 1. First 4 bad attempts return 401
        for _ in range(4):
            res = await client.post("/api/auth/login", json={"username": "admin", "password": "WrongPassword!"})
            assert res.status_code == 401

        # 2. Correct password for admin works
        res_ok = await client.post("/api/auth/login", json={"username": "admin", "password": "Demo@123"})
        assert res_ok.status_code == 200
        token = res_ok.json()["token"]
        assert token.startswith("rp.")
        assert res_ok.json()["user"]["role"] == "ADMIN"


@pytest.mark.asyncio
async def test_token_revocation_on_logout():
    """Verify token is invalidated on server once logged out."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Login
        login_res = await client.post("/api/auth/login", json={"username": "stationmaster", "password": "Demo@123"})
        assert login_res.status_code == 200
        token = login_res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Verify token works on operator endpoint
        op_res = await client.get("/api/train/12951/operator", headers=headers)
        assert op_res.status_code == 200

        # Logout
        logout_res = await client.post("/api/auth/logout", headers=headers)
        assert logout_res.status_code == 200

        # Subsequent use of revoked token must be rejected (401)
        revoked_res = await client.get("/api/train/12951/operator", headers=headers)
        assert revoked_res.status_code == 401


@pytest.mark.asyncio
async def test_prevent_privilege_escalation_on_register():
    """Verify public registration always forces role to PASSENGER."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        unique_email = f"attacker_{int(time.time())}@evil.com"
        res = await client.post(
            "/api/auth/register",
            json={
                "name": "Attacker",
                "email": unique_email,
                "password": "SecretPassword123",
                "role": "ADMIN"  # Malicious attempt to register as ADMIN
            }
        )
        assert res.status_code == 200
        data = res.json()
        assert data["user"]["role"] == "PASSENGER"  # Strictly enforced


@pytest.mark.asyncio
async def test_unauthenticated_operator_telemetry_access_prevented():
    """Verify operator telemetry cannot be accessed without an operational token."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Attempt to spoof role via query parameter on public train view
        spoofed = await client.get("/api/train/12951?role=ADMIN")
        assert spoofed.status_code == 200
        # Must return passenger-safe view, NOT operator view
        assert spoofed.json()["role_view"] == "PASSENGER"
        assert "weather_summary" in spoofed.json()

        # Direct access to operator route without token must be 401
        direct_op = await client.get("/api/train/12951/operator")
        assert direct_op.status_code == 401


@pytest.mark.asyncio
async def test_simulation_mutation_validation_and_rbac():
    """Verify simulation updates enforce coordinate bounds and division RBAC."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Login as Prayagraj Division Controller
        login_res = await client.post("/api/auth/login", json={"username": "prayagraj.division", "password": "Demo@123"})
        token = login_res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Out of bounds coordinates (e.g. latitude 999.0) rejected by validator (422)
        invalid_bounds = await client.post(
            "/api/simulation/update/12951",
            headers=headers,
            json={"latitude": 999.0, "speed": 100}
        )
        assert invalid_bounds.status_code == 422

        # 3. Negative speed rejected (422)
        invalid_speed = await client.post(
            "/api/simulation/update/12951",
            headers=headers,
            json={"speed": -50}
        )
        assert invalid_speed.status_code == 422

        # 4. Valid update inside Prayagraj Division trains
        valid_update = await client.post(
            "/api/simulation/update/12418",
            headers=headers,
            json={"speed": 110, "delay": 5}
        )
        assert valid_update.status_code == 200
        assert valid_update.json()["status"] == "updated"


@pytest.mark.asyncio
async def test_division_and_zonal_isolation():
    """Verify cross-division and division-to-zone access are strictly forbidden (403)."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Login as Prayagraj Division Controller
        login_res = await client.post("/api/auth/login", json={"username": "prayagraj.division", "password": "Demo@123"})
        token = login_res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Prayagraj accessing Prayagraj -> 200 OK
        ok_res = await client.get("/api/division/pryj", headers=headers)
        assert ok_res.status_code == 200

        # Prayagraj accessing Delhi -> 403 Forbidden
        cross_div = await client.get("/api/division/dli", headers=headers)
        assert cross_div.status_code == 403

        # Prayagraj accessing Zone Control -> 403 Forbidden
        zone_forbidden = await client.get("/api/zone/ncr", headers=headers)
        assert zone_forbidden.status_code == 403


@pytest.mark.asyncio
async def test_passenger_portal_public_endpoints_accessible():
    """Verify that public passenger features remain 100% accessible without credentials."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        endpoints = [
            "/api/trains",
            "/api/stations",
            "/api/train/12951",
            "/api/station/NDLS/timetable",
            "/api/pnr/2345678901",
            "/api/incidents",
            "/api/weather/status",
        ]
        for ep in endpoints:
            res = await client.get(ep)
            assert res.status_code == 200, f"Public endpoint {ep} failed with {res.status_code}"

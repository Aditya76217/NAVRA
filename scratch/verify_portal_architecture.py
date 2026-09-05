import urllib.request
import json
import sys

def test_frontend_routes():
    print("=" * 60)
    print("TESTING FRONTEND ROUTES (http://localhost:5173)")
    print("=" * 60)
    
    routes = [
        ("/", 200, "Passenger Portal Root"),
        ("/pnr", 200, "Passenger PNR Enquiry"),
        ("/stations", 200, "Passenger Timetable"),
        ("/alerts", 200, "Passenger Alerts"),
        ("/portal", 200, "Landing Portal Selector"),
        ("/operations/login", 200, "Operations Login"),
        ("/operations/dashboard", 200, "Operations Dashboard (SPA route)"),
    ]
    
    for route, expected_status, desc in routes:
        url = f"http://localhost:5173{route}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=5) as response:
                status = response.status
                html = response.read().decode("utf-8")
                assert status == expected_status
                assert "RailPulse" in html or "<div id=\"root\">" in html
                print(f"[PASS] {desc:30} {url} -> {status} OK")
        except Exception as e:
            print(f"[FAIL] {desc:30} {url} -> {e}")
            raise

def test_backend_api():
    print("\n" + "=" * 60)
    print("TESTING BACKEND API CONTRACTS (http://127.0.0.1:8000)")
    print("=" * 60)
    
    # 1. Public passenger endpoints (no auth needed)
    public_endpoints = [
        ("/api/trains", "Trains list"),
        ("/api/stations", "Stations list"),
        ("/api/pnr/2418901234", "PNR enquiry"),
        ("/api/train/12951", "Passenger train details"),
        ("/api/station/NDLS/timetable", "Station timetable"),
        ("/api/incidents", "Public incidents list"),
        ("/api/weather/status", "Weather status"),
    ]
    
    for path, desc in public_endpoints:
        url = f"http://127.0.0.1:8000{path}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=5) as response:
                status = response.status
                data = json.loads(response.read().decode("utf-8"))
                assert status == 200
                print(f"[PASS] PUBLIC: {desc:30} {path} -> 200 OK (data keys: {list(data.keys())[:3]})")
        except Exception as e:
            print(f"[FAIL] PUBLIC: {desc:30} {path} -> {e}")
            raise

    # 2. Operational endpoints requiring auth / RBAC
    # 2.1 Anonymously calling division -> must be 403 Forbidden
    url = "http://127.0.0.1:8000/api/division/pryj"
    try:
        urllib.request.urlopen(url, timeout=5)
        print(f"[FAIL] Anon division should fail with 403!")
        sys.exit(1)
    except urllib.error.HTTPError as e:
        assert e.code == 403
        print(f"[PASS] OPERATIONAL: Anonymous accessing /api/division/pryj -> 403 Forbidden (Protected!)")

    # 2.2 Anonymously calling simulation update -> must fail (401 or 403)
    url = "http://127.0.0.1:8000/api/simulation/update/12951"
    try:
        req = urllib.request.Request(url, data=json.dumps({"speed": 100}).encode(), headers={"Content-Type": "application/json"})
        urllib.request.urlopen(req, timeout=5)
        print(f"[FAIL] Anon simulation update should fail!")
        sys.exit(1)
    except urllib.error.HTTPError as e:
        assert e.code in (401, 403)
        print(f"[PASS] OPERATIONAL: Anonymous calling simulation update -> {e.code} (Protected!)")

    # 2.3 Operations login as Prayagraj Division Controller
    login_url = "http://127.0.0.1:8000/api/auth/login"
    login_req = urllib.request.Request(
        login_url,
        data=json.dumps({"username": "prayagraj.division", "password": "Demo@123"}).encode(),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(login_req, timeout=5) as resp:
        login_data = json.loads(resp.read().decode())
        token = login_data["token"]
        user = login_data["user"]
        print(f"[PASS] LOGIN: Authenticated {user['name']} ({user['role']})")

    # 2.4 Prayagraj Controller accessing Prayagraj division -> 200 OK
    pryj_url = "http://127.0.0.1:8000/api/division/pryj"
    req = urllib.request.Request(pryj_url, headers={"Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req, timeout=5) as resp:
        div_data = json.loads(resp.read().decode())
        print(f"[PASS] RBAC: Prayagraj Controller accessing own division -> 200 OK ({len(div_data['trains'])} active trains)")

    # 2.5 Prayagraj Controller accessing Delhi division -> 403 Forbidden!
    dli_url = "http://127.0.0.1:8000/api/division/dli"
    req = urllib.request.Request(dli_url, headers={"Authorization": f"Bearer {token}"})
    try:
        urllib.request.urlopen(req, timeout=5)
        print(f"[FAIL] Prayagraj should NOT be able to access Delhi division!")
        sys.exit(1)
    except urllib.error.HTTPError as e:
        assert e.code == 403
        print(f"[PASS] RBAC: Prayagraj Controller accessing Delhi division -> 403 Forbidden (Division Isolation Verified!)")

    # 2.6 Prayagraj Controller accessing Zone Control -> 403 Forbidden!
    zone_url = "http://127.0.0.1:8000/api/zone/ncr"
    req = urllib.request.Request(zone_url, headers={"Authorization": f"Bearer {token}"})
    try:
        urllib.request.urlopen(req, timeout=5)
        print(f"[FAIL] Division Controller should NOT be able to access Zone Control!")
        sys.exit(1)
    except urllib.error.HTTPError as e:
        assert e.code == 403
        print(f"[PASS] RBAC: Division Controller accessing Zone Control -> 403 Forbidden (Hierarchy Enforced!)")

    # 2.7 Login as NCR Zone Controller
    zone_login_req = urllib.request.Request(
        login_url,
        data=json.dumps({"username": "ncr.zone", "password": "Zone@123"}).encode(),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(zone_login_req, timeout=5) as resp:
        zone_login_data = json.loads(resp.read().decode())
        zone_token = zone_login_data["token"]
        print(f"[PASS] LOGIN: Authenticated NCR Zone Controller")

    # 2.8 NCR Zone Controller accessing NCR zone -> 200 OK
    req = urllib.request.Request(zone_url, headers={"Authorization": f"Bearer {zone_token}"})
    with urllib.request.urlopen(req, timeout=5) as resp:
        zone_data = json.loads(resp.read().decode())
        print(f"[PASS] RBAC: NCR Zone Controller accessing NCR Zone -> 200 OK ({zone_data['active_trains_count']} trains)")

    # 2.9 NCR Zone Controller accessing Prayagraj division (subordinate) -> 200 OK
    req = urllib.request.Request(pryj_url, headers={"Authorization": f"Bearer {zone_token}"})
    with urllib.request.urlopen(req, timeout=5) as resp:
        assert resp.status == 200
        print(f"[PASS] RBAC: NCR Zone Controller accessing Prayagraj division -> 200 OK")

    # 2.10 NCR Zone Controller accessing Delhi division (Northern Railway) -> 403 Forbidden!
    req = urllib.request.Request(dli_url, headers={"Authorization": f"Bearer {zone_token}"})
    try:
        urllib.request.urlopen(req, timeout=5)
        print(f"[FAIL] NCR Zone Controller should NOT be able to access Northern Railway Delhi division!")
        sys.exit(1)
    except urllib.error.HTTPError as e:
        assert e.code == 403
        print(f"[PASS] RBAC: NCR Zone Controller accessing NR Delhi division -> 403 Forbidden (Zonal Isolation Verified!)")

    print("\n" + "=" * 60)
    print("ALL TWO-PORTAL ARCHITECTURE TESTS PASSED SUCCESSFULLY!")
    print("=" * 60)

if __name__ == "__main__":
    test_frontend_routes()
    test_backend_api()

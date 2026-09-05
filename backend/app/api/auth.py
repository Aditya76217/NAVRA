"""RailPulse — Authentication & User Management API.

Hardened Enterprise Authentication System:
- Cryptographically signed HMAC-SHA256 tokens with expiration and nonce
- Salted PBKDF2-HMAC-SHA256 password hashing
- Account lockout / brute-force cooldown
- Server-side token revocation on logout
- Strict Role-Based Access Control (RBAC) with zero client-side trust
- Prevents privilege escalation and credential spoofing
"""

import time
import json
import base64
import hmac
import hashlib
import secrets
from typing import List, Optional, Dict, Any, Set
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException, Depends, Header, status

from app.config import settings
from app.middleware.security import log_security_event

router = APIRouter(prefix="/api/auth", tags=["Authentication & Profiles"])

# ── Token Revocation Store ──────────────────────────────────────────────────
REVOKED_TOKENS: Set[str] = set()

# ── Failed Login Attempt Tracking (Brute-Force Defense) ──────────────────────
# Structure: { username: {"attempts": int, "locked_until": float} }
LOGIN_ATTEMPTS: Dict[str, Dict[str, Any]] = {}
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_DURATION_SECONDS = 300  # 5 minutes


# ── Password Hashing Utilities (PBKDF2-HMAC-SHA256) ─────────────────────────

def hash_password(password: str) -> str:
    """Hash password using PBKDF2-HMAC-SHA256 with cryptographically random salt."""
    salt = secrets.token_hex(16)
    iterations = 100000
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        iterations
    ).hex()
    return f"pbkdf2:sha256:{iterations}${salt}${derived}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against stored PBKDF2-HMAC-SHA256 hash in constant time."""
    if not hashed_password or not plain_password:
        return False
    try:
        parts = hashed_password.split("$")
        if len(parts) != 3:
            # Fallback for plain demo comparison if unmigrated
            return hmac.compare_digest(plain_password, hashed_password)
        header, salt, expected_hash = parts
        _, algo, iterations_str = header.split(":")
        iterations = int(iterations_str)
        derived = hashlib.pbkdf2_hmac(
            "sha256",
            plain_password.encode("utf-8"),
            salt.encode("utf-8"),
            iterations
        ).hex()
        return hmac.compare_digest(derived, expected_hash)
    except Exception:
        return False


# ── Secure Token Utilities (HMAC-SHA256 Signed Tokens) ─────────────────────

def generate_signed_token(user: Dict[str, Any]) -> str:
    """Generate a tamper-proof cryptographically signed session token."""
    now = int(time.time())
    exp = now + (settings.token_expire_hours * 3600)
    jti = secrets.token_hex(8)

    payload = {
        "sub": user["id"],
        "username": user.get("username", user.get("email")),
        "role": user["role"],
        "zone_id": user.get("zone_id"),
        "zone_name": user.get("zone_name"),
        "division_id": user.get("division_id"),
        "division_name": user.get("division_name"),
        "authorized_divisions": user.get("authorized_divisions", []),
        "station_code": user.get("station_code"),
        "section": user.get("section"),
        "iat": now,
        "exp": exp,
        "jti": jti,
    }

    # Compact JSON encoding
    payload_json = json.dumps(payload, separators=(",", ":"))
    payload_b64 = base64.urlsafe_b64encode(payload_json.encode("utf-8")).decode("utf-8").rstrip("=")

    # HMAC signature using server secret key
    sig = hmac.new(
        settings.secret_key.encode("utf-8"),
        payload_b64.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    return f"rp.{payload_b64}.{sig}"


def verify_signed_token(token: str) -> Optional[Dict[str, Any]]:
    """Validate signature, expiration, and revocation status of token."""
    if not token or not token.startswith("rp."):
        return None

    # Check revocation blacklist
    if token in REVOKED_TOKENS:
        return None

    parts = token.split(".")
    if len(parts) != 3:
        return None

    prefix, payload_b64, signature = parts

    # Verify signature in constant time
    expected_sig = hmac.new(
        settings.secret_key.encode("utf-8"),
        payload_b64.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(signature, expected_sig):
        return None

    # Decode payload
    try:
        # Re-add base64 padding if needed
        padding = 4 - (len(payload_b64) % 4)
        if padding != 4:
            payload_b64_padded = payload_b64 + ("=" * padding)
        else:
            payload_b64_padded = payload_b64

        raw_json = base64.urlsafe_b64decode(payload_b64_padded.encode("utf-8")).decode("utf-8")
        payload = json.loads(raw_json)
    except Exception:
        return None

    # Check expiration
    if payload.get("exp", 0) < int(time.time()):
        return None

    # Check jti revocation
    if payload.get("jti") and payload["jti"] in REVOKED_TOKENS:
        return None

    return payload


# ── Predefined Demo Operational Profiles (Pre-Hashed) ──────────────────────

DEMO_USERS = {
    "prayagraj.division": {
        "id": "usr-div-pryj",
        "username": "prayagraj.division",
        "name": "Prayagraj Division Controller",
        "email": "prayagraj.division@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "DIVISION_CONTROLLER",
        "zone_id": "ncr",
        "zone_name": "North Central Railway",
        "division_id": "pryj",
        "division_name": "Prayagraj Division",
        "authorized_divisions": ["pryj"],
        "station_code": "PRYJ",
        "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12418", "22436", "12301"],
        "phone": "+91 94123 11001",
        "preferences": {"platform_sync_interval": 30, "audio_announcements": True}
    },
    "delhi.division": {
        "id": "usr-div-dli",
        "username": "delhi.division",
        "name": "Delhi Division Controller",
        "email": "delhi.division@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "DIVISION_CONTROLLER",
        "zone_id": "nr",
        "zone_name": "Northern Railway",
        "division_id": "dli",
        "division_name": "Delhi Division",
        "authorized_divisions": ["dli"],
        "station_code": "NDLS",
        "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12002", "12004", "12424"],
        "phone": "+91 94123 22002",
        "preferences": {"platform_sync_interval": 30, "audio_announcements": True}
    },
    "ncr.zone": {
        "id": "usr-zone-ncr",
        "username": "ncr.zone",
        "name": "NCR Zone Controller",
        "email": "ncr.zone@railpulse.in",
        "password_hash": hash_password("Zone@123"),
        "role": "ZONE_CONTROLLER",
        "zone_id": "ncr",
        "zone_name": "North Central Railway",
        "division_id": None,
        "division_name": "All NCR Divisions (Prayagraj, Agra, Jhansi)",
        "authorized_divisions": ["pryj", "agc", "jhs"],
        "station_code": "HQ-PRYJ",
        "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12418", "22436", "12301", "12050", "12628"],
        "phone": "+91 94123 33003",
        "preferences": {"zone_overview_sync": 15, "psr_signal_sync": True}
    },
    "nr.zone": {
        "id": "usr-zone-nr",
        "username": "nr.zone",
        "name": "NR Zone Controller",
        "email": "nr.zone@railpulse.in",
        "password_hash": hash_password("Zone@123"),
        "role": "ZONE_CONTROLLER",
        "zone_id": "nr",
        "zone_name": "Northern Railway",
        "division_id": None,
        "division_name": "Northern Railway Divisions (Delhi, Lucknow, Ambala)",
        "authorized_divisions": ["dli", "lko", "umb"],
        "station_code": "HQ-NDLS",
        "avatar": "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12002", "12004", "12424", "12011", "12433"],
        "phone": "+91 94123 44004",
        "preferences": {"zone_overview_sync": 15, "psr_signal_sync": True}
    },
    "admin": {
        "id": "usr-adm-01",
        "username": "admin",
        "name": "Indian Railways Central Admin",
        "email": "admin@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "ADMIN",
        "zone_id": None,
        "zone_name": "All Indian Railway Zones",
        "division_id": None,
        "division_name": "All Divisions",
        "authorized_divisions": ["pryj", "dli", "agc", "jhs", "dnr", "bb", "bct"],
        "station_code": "CRIS-HQ",
        "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12418", "12002", "12301", "12424"],
        "phone": "+91 99999 88888",
        "preferences": {"system_audit_logging": True}
    },
    "stationmaster": {
        "id": "usr-sm-ndls",
        "username": "stationmaster",
        "name": "Rajesh Kumar (Station Master NDLS)",
        "email": "stationmaster.ndls@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "STATION_MASTER",
        "zone_id": "nr",
        "zone_name": "Northern Railway",
        "division_id": "dli",
        "division_name": "Delhi Division",
        "authorized_divisions": ["dli"],
        "station_code": "NDLS",
        "section": "NDLS Yard",
        "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12002", "12004"],
        "phone": "+91 94123 55005",
        "preferences": {"platform_sync_interval": 30}
    },
    "division_sm": {
        "id": "usr-dsm-hwh",
        "username": "division_sm",
        "name": "Howrah Terminal Division SM",
        "email": "division_sm.hwh@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "DIVISION_STATION_MASTER",
        "zone_id": "er",
        "zone_name": "Eastern Railway",
        "division_id": "hwh",
        "division_name": "Howrah Division",
        "authorized_divisions": ["hwh"],
        "station_code": "HWH",
        "section": "Howrah Passenger Yard",
        "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12301"],
        "phone": "+91 94123 66006",
        "preferences": {"platform_sync_interval": 30}
    },
    "operator.hdn2": {
        "id": "usr-rso-hdn2",
        "username": "operator.hdn2",
        "name": "Route Section Operator (HDN-2)",
        "email": "operator.hdn2@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "ROUTE_SECTION_OPERATOR",
        "zone_id": "ecr",
        "zone_name": "East Central Railway",
        "division_id": "dnr",
        "division_name": "Danapur Division",
        "authorized_divisions": ["dnr"],
        "station_code": "DNR",
        "section": "DDU - Patna HDN-2",
        "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12301", "22436"],
        "phone": "+91 94123 77007",
        "preferences": {"block_section_sync": 10}
    },
    "section_controller": {
        "id": "usr-sec-hdn1",
        "username": "section_controller",
        "name": "Section Controller (HDN-1)",
        "email": "controller.hdn1@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "SECTION_CONTROLLER",
        "zone_id": "ncr",
        "zone_name": "North Central Railway",
        "division_id": "pryj",
        "division_name": "Prayagraj Division",
        "authorized_divisions": ["pryj"],
        "station_code": "PRYJ",
        "section": "Ghaziabad - Kanpur Central",
        "avatar": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12418", "12002"],
        "phone": "+91 94123 88008",
        "preferences": {"headway_monitor": True}
    },
    "passenger": {
        "id": "usr-pass-01",
        "username": "passenger",
        "name": "Aarav Sharma (Passenger)",
        "email": "passenger@railpulse.in",
        "password_hash": hash_password("Demo@123"),
        "role": "PASSENGER",
        "zone_id": None,
        "zone_name": None,
        "division_id": None,
        "division_name": None,
        "authorized_divisions": [],
        "station_code": None,
        "section": None,
        "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
        "watchlist": ["12418", "12002", "22436"],
        "phone": "+91 98765 43210",
        "preferences": {"sms_alerts": True, "audio_announcements": True}
    },
}

# Alias emails to accounts in DEMO_USERS (both @navra.in and legacy @railpulse.in)
for k, u in list(DEMO_USERS.items()):
    DEMO_USERS[u["email"]] = u
    if "@railpulse.in" in u.get("email", ""):
        navra_email = u["email"].replace("@railpulse.in", "@navra.in")
        DEMO_USERS[navra_email] = u

# Dynamic user database
USERS_DB: Dict[str, Dict[str, Any]] = dict(DEMO_USERS)


# ── Pydantic Request Models ────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: Optional[str] = Field(None, max_length=120)
    email: Optional[str] = Field(None, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)
    role_override: Optional[str] = None


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    station_code: Optional[str] = Field(None, max_length=10)
    section: Optional[str] = Field(None, max_length=80)


class WatchlistRequest(BaseModel):
    train_id: str = Field(..., min_length=1, max_length=10)


class AuthResponse(BaseModel):
    token: str
    user: Dict[str, Any]
    expires_in: int = 86400


# ── Dependency: RBAC Token Verification ────────────────────────────────────

def get_current_user_scope(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """Extract and cryptographically verify user and scope from Bearer token."""
    if not authorization or not authorization.startswith("Bearer "):
        return {
            "role": "PASSENGER",
            "zone_id": None,
            "division_id": None,
            "authorized_divisions": [],
        }

    raw_token = authorization.replace("Bearer ", "").strip()
    payload = verify_signed_token(raw_token)
    if not payload:
        return {
            "role": "PASSENGER",
            "zone_id": None,
            "division_id": None,
            "authorized_divisions": [],
        }

    return {
        "user_id": payload.get("sub"),
        "username": payload.get("username"),
        "role": payload.get("role", "PASSENGER"),
        "zone_id": payload.get("zone_id"),
        "zone_name": payload.get("zone_name"),
        "division_id": payload.get("division_id"),
        "division_name": payload.get("division_name"),
        "authorized_divisions": payload.get("authorized_divisions", []),
        "station_code": payload.get("station_code"),
        "section": payload.get("section"),
    }


def require_operational_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """Require an authenticated operational user (non-passenger)."""
    scope = get_current_user_scope(authorization)
    role = scope.get("role", "PASSENGER")
    if role == "PASSENGER" or not scope.get("user_id"):
        log_security_event(
            event_type="UNAUTHORIZED_ACCESS_ATTEMPT",
            actor=scope.get("username") or "anonymous",
            resource="OPERATIONAL_ENDPOINT",
            action="EXECUTE",
            result="DENIED",
            details={"required_role": "OPERATIONAL_USER", "actual_role": role}
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required: Valid railway operational credentials required."
        )
    return scope


def sanitize_user_dict(u: Dict[str, Any]) -> Dict[str, Any]:
    """Return user dict without password hash."""
    clean = dict(u)
    clean.pop("password_hash", None)
    clean.pop("password", None)
    return clean


# ── Endpoints ──────────────────────────────────────────────────────────────

@router.get("/demo-users")
async def get_demo_users():
    """List predefined role profiles for 1-click login and testing."""
    seen = set()
    result = []
    for u in DEMO_USERS.values():
        if u["id"] in seen:
            continue
        seen.add(u["id"])
        result.append({
            "email": u["email"],
            "username": u.get("username", u["email"]),
            "name": u["name"],
            "role": u["role"],
            "section": u.get("section"),
            "station_code": u.get("station_code"),
            "avatar": u.get("avatar"),
            "description": (
                "View real-time train ETA, station timelines, set arrival alerts & audio announcements"
                if u["role"] == "PASSENGER"
                else "Station Master: manage platform allocations (30s sync), audio broadcasting & timetable dwell overrides"
                if u["role"] == "STATION_MASTER"
                else "Division Station Master: multi-terminal yard interlocking, platform routing & division-wide dwell overrides"
                if u["role"] == "DIVISION_STATION_MASTER"
                else "Operations Dispatcher: HDN corridor headway management, PSR restrictions, What-If simulation engine"
                if u["role"] == "SECTION_CONTROLLER"
                else "Route Section Operator: block section signal status, line clearance telemetry & localized speed restrictions"
                if u["role"] == "ROUTE_SECTION_OPERATOR"
                else "System Administrator: full platform control, ML retrain triggers, system audit logs"
            )
        })
    return result


@router.post("/login", response_model=AuthResponse)
async def login(req: LoginRequest):
    """Authenticate a user via credentials with brute-force protection."""
    identifier = (req.username or req.email or "").strip().lower()
    now = time.time()

    # 1. Check brute-force lockout
    attempt_info = LOGIN_ATTEMPTS.get(identifier, {"attempts": 0, "locked_until": 0.0})
    if attempt_info["locked_until"] > now:
        remaining = int(attempt_info["locked_until"] - now)
        log_security_event(
            event_type="ACCOUNT_LOCKED_ATTEMPT",
            actor=identifier,
            resource="/api/auth/login",
            action="LOGIN",
            result="DENIED",
            details={"remaining_lockout_seconds": remaining}
        )
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Account temporarily locked due to excessive failed attempts. Try again in {remaining} seconds."
        )

    # 2. Look up user account
    user = USERS_DB.get(identifier)
    if not user:
        for u in DEMO_USERS.values():
            if identifier in (u.get("username", "").lower(), u.get("email", "").lower()):
                user = u
                break

    # 3. Verify password
    is_valid = False
    if user:
        stored_hash = user.get("password_hash")
        if stored_hash:
            is_valid = verify_password(req.password, stored_hash)
        elif user.get("password"):
            # Fallback
            is_valid = hmac.compare_digest(req.password, user["password"])

    if not user or not is_valid:
        # Increment failed attempts
        attempt_info["attempts"] += 1
        if attempt_info["attempts"] >= MAX_FAILED_ATTEMPTS:
            attempt_info["locked_until"] = now + LOCKOUT_DURATION_SECONDS
            attempt_info["attempts"] = 0
            log_security_event(
                event_type="ACCOUNT_LOCKED",
                actor=identifier,
                resource="/api/auth/login",
                action="LOCK",
                result="SUCCESS",
                details={"reason": "MAX_FAILED_ATTEMPTS_EXCEEDED"}
            )
        LOGIN_ATTEMPTS[identifier] = attempt_info

        log_security_event(
            event_type="AUTH_LOGIN_FAILED",
            actor=identifier,
            resource="/api/auth/login",
            action="LOGIN",
            result="FAILED",
            details={"attempt_count": attempt_info["attempts"]}
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Please verify your username and password."
        )

    # Successful login: reset attempts
    if identifier in LOGIN_ATTEMPTS:
        del LOGIN_ATTEMPTS[identifier]

    token = generate_signed_token(user)
    log_security_event(
        event_type="AUTH_LOGIN_SUCCESS",
        actor=user.get("username", user["email"]),
        resource="/api/auth/login",
        action="LOGIN",
        result="SUCCESS",
        details={"role": user["role"], "zone_id": user.get("zone_id"), "division_id": user.get("division_id")}
    )

    return AuthResponse(
        token=token,
        user=sanitize_user_dict(user),
        expires_in=settings.token_expire_hours * 3600
    )


@router.post("/logout")
async def logout(authorization: Optional[str] = Header(None)):
    """Revoke session token on the server."""
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "").strip()
        REVOKED_TOKENS.add(token)
        payload = verify_signed_token(token)
        actor = payload.get("username") if payload else "unknown"
        if payload and payload.get("jti"):
            REVOKED_TOKENS.add(payload["jti"])
        log_security_event(
            event_type="AUTH_LOGOUT",
            actor=actor,
            resource="/api/auth/logout",
            action="LOGOUT",
            result="SUCCESS"
        )
    return {"success": True, "message": "Session invalidated successfully"}


@router.post("/register", response_model=AuthResponse)
async def register(req: RegisterRequest):
    """Register a new user account.
    
    Security rule: Public self-registration is strictly restricted to PASSENGER role.
    Operational roles cannot be self-assigned.
    """
    email_clean = req.email.strip().lower()
    if email_clean in USERS_DB:
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    new_user = {
        "id": f"usr-{secrets.token_hex(6)}",
        "name": req.name.strip(),
        "email": email_clean,
        "username": email_clean.split("@")[0],
        "password_hash": hash_password(req.password),
        "role": "PASSENGER",  # Strict enforcement — no self-assigned operational roles
        "station_code": None,
        "section": None,
        "avatar": f"https://api.dicebear.com/7.x/bottts/svg?seed={email_clean}",
        "watchlist": ["12951", "12002"],
        "phone": "+91 98000 00000",
        "preferences": {"sms_alerts": True, "audio_announcements": True}
    }
    USERS_DB[email_clean] = new_user
    USERS_DB[new_user["username"]] = new_user

    token = generate_signed_token(new_user)
    log_security_event(
        event_type="AUTH_REGISTER_SUCCESS",
        actor=new_user["email"],
        resource="/api/auth/register",
        action="REGISTER",
        result="SUCCESS"
    )

    return AuthResponse(
        token=token,
        user=sanitize_user_dict(new_user),
        expires_in=settings.token_expire_hours * 3600
    )


@router.get("/me")
async def get_current_user(authorization: Optional[str] = Header(None)):
    """Retrieve current logged in user profile using verified token."""
    if not authorization or not authorization.startswith("Bearer "):
        return sanitize_user_dict(DEMO_USERS["passenger@railpulse.in"])

    token = authorization.replace("Bearer ", "").strip()
    payload = verify_signed_token(token)
    if not payload:
        return sanitize_user_dict(DEMO_USERS["passenger@railpulse.in"])

    user_id = payload.get("sub")
    for u in USERS_DB.values():
        if u.get("id") == user_id:
            return sanitize_user_dict(u)

    # Return sanitized profile from verified token payload
    return {
        "id": payload.get("sub"),
        "username": payload.get("username"),
        "name": payload.get("username", "").replace(".", " ").title(),
        "role": payload.get("role"),
        "zone_id": payload.get("zone_id"),
        "zone_name": payload.get("zone_name"),
        "division_id": payload.get("division_id"),
        "division_name": payload.get("division_name"),
        "authorized_divisions": payload.get("authorized_divisions", []),
        "station_code": payload.get("station_code"),
        "section": payload.get("section"),
    }


@router.post("/watchlist/toggle")
async def toggle_watchlist(
    req: WatchlistRequest,
    authorization: Optional[str] = Header(None)
):
    """Toggle a train in current user's watchlist."""
    user = DEMO_USERS["passenger@railpulse.in"]
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "").strip()
        payload = verify_signed_token(token)
        if payload and payload.get("sub"):
            for u in USERS_DB.values():
                if u.get("id") == payload["sub"]:
                    user = u
                    break

    train_id = req.train_id.strip()
    watchlist = user.setdefault("watchlist", [])
    if train_id in watchlist:
        watchlist.remove(train_id)
        is_pinned = False
    else:
        watchlist.append(train_id)
        is_pinned = True

    return {
        "success": True,
        "train_id": train_id,
        "is_pinned": is_pinned,
        "watchlist": watchlist
    }

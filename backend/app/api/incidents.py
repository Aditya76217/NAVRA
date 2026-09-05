"""RailPulse — Operational Incidents & Dispatch Alerts API.

Provides real-time incident logging, cautionary orders (PSR), platform re-assignments,
and alert notifications for Station Masters and Section Controllers.
"""

import time
import uuid
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException, Depends
from app.api.auth import require_operational_user
from app.middleware.security import log_security_event

router = APIRouter(prefix="/api/incidents", tags=["Incidents & Dispatch Alerts"])

# In-memory storage for active incidents and alerts
ACTIVE_INCIDENTS: List[Dict[str, Any]] = [
    {
        "id": "INC-8901",
        "timestamp": "2026-09-04T10:15:00Z",
        "type": "PERMANENT_SPEED_RESTRICTION",
        "severity": "MEDIUM",
        "corridor_id": "NCR-CDR",
        "station_code": "TDL",
        "section": "Tundla Jn - Kanpur Central",
        "title": "PSR 45 km/h over Up Main Line Point 104A",
        "description": "Track maintenance crew working on Up Main line turnout. Speed restricted to 45 km/h for all approaching coaching trains.",
        "affected_trains": ["12951", "12002", "12424"],
        "status": "ACTIVE",
        "logged_by": "controller.hdn1@railpulse.in",
        "impact_eta_min": 12,
    },
    {
        "id": "INC-8902",
        "timestamp": "2026-09-04T10:28:00Z",
        "type": "PLATFORM_REALLOCATION",
        "severity": "LOW",
        "corridor_id": "NCR-CDR",
        "station_code": "NDLS",
        "section": "New Delhi Passenger Yard",
        "title": "Platform 3 Re-allocation for 12951 Mumbai Rajdhani",
        "description": "Platform 1 occupied by late running express rake. 12951 diverted to Platform 3 with 30s auto-synchronization across station boards.",
        "affected_trains": ["12951"],
        "status": "ACTIVE",
        "logged_by": "stationmaster.ndls@railpulse.in",
        "impact_eta_min": 0,
    },
    {
        "id": "INC-8903",
        "timestamp": "2026-09-04T10:35:00Z",
        "type": "WEATHER_ADVISORY",
        "severity": "HIGH",
        "corridor_id": "HDN-2",
        "station_code": "MGS",
        "section": "Pt. Deen Dayal Upadhyaya - Patna",
        "title": "Heavy Rain & Low Visibility Alert (Ganga Basin)",
        "description": "Precipitation exceeding 45 mm/hr in Mughalsarai section. Fog & waterlogging caution initiated. Speed cap 75 km/h.",
        "affected_trains": ["12301", "22436", "12259"],
        "status": "ACTIVE",
        "logged_by": "admin@railpulse.in",
        "impact_eta_min": 25,
    },
    {
        "id": "INC-8904",
        "timestamp": "2026-09-04T10:42:00Z",
        "type": "HEADWAY_CONFLICT",
        "severity": "CRITICAL",
        "corridor_id": "NCR-CDR",
        "station_code": "CNB",
        "section": "Panki - Kanpur Central Approach",
        "title": "Headway spacing compressed < 3.2 km between 12002 and 12424",
        "description": "Automatic 4-aspect signal post S-41 held on Double Yellow. Controller intervened to prioritize 12002 Shatabdi.",
        "affected_trains": ["12002", "12424"],
        "status": "RESOLVED",
        "logged_by": "controller.hdn1@railpulse.in",
        "impact_eta_min": 8,
    }
]

VALID_INCIDENT_TYPES = {
    "PERMANENT_SPEED_RESTRICTION",
    "PLATFORM_REALLOCATION",
    "WEATHER_ADVISORY",
    "SIGNAL_HOLD",
    "HEADWAY_CONFLICT",
    "OVERTAKE_ACTION",
}

VALID_SEVERITIES = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}


class CreateIncidentRequest(BaseModel):
    type: str = Field(..., max_length=50)
    severity: str = Field(..., max_length=20)
    corridor_id: Optional[str] = Field("NCR-CDR", max_length=30)
    station_code: Optional[str] = Field("NDLS", max_length=10)
    section: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=3, max_length=140)
    description: str = Field(..., min_length=5, max_length=1000)
    affected_trains: List[str] = Field(default_factory=list)
    impact_eta_min: int = Field(5, ge=0, le=1440)


@router.get("")
async def get_incidents(
    corridor_id: Optional[str] = None,
    train_id: Optional[str] = None,
    status: Optional[str] = None
):
    """List operational incidents and dispatch events (Public read access)."""
    try:
        from app.services.supabase_sync import supabase_sync
        supa_results = supabase_sync.fetch_incidents(corridor_id, train_id, status)
        if supa_results is not None and len(supa_results) > 0:
            return {
                "count": len(supa_results),
                "incidents": supa_results
            }
    except Exception:
        pass

    # Fallback to in-memory store
    results = ACTIVE_INCIDENTS
    if corridor_id:
        results = [i for i in results if i.get("corridor_id") == corridor_id]
    if train_id:
        results = [i for i in results if train_id in i.get("affected_trains", [])]
    if status:
        results = [i for i in results if i.get("status") == status.upper()]
    return {
        "count": len(results),
        "incidents": results
    }


@router.post("")
async def create_incident(
    req: CreateIncidentRequest,
    user: Dict[str, Any] = Depends(require_operational_user),
):
    """Log a new operational incident or dispatch advisory.
    
    Security: Strictly restricted to authenticated railway operational personnel.
    """
    inc_type = req.type.upper().strip()
    if inc_type not in VALID_INCIDENT_TYPES:
        inc_type = "SIGNAL_HOLD"

    inc_severity = req.severity.upper().strip()
    if inc_severity not in VALID_SEVERITIES:
        inc_severity = "MEDIUM"

    incident_id = f"INC-{int(time.time()) % 10000 + 1000}"
    logged_by = user.get("username") or user.get("email") or "operational.controller"

    new_incident = {
        "id": incident_id,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "type": inc_type,
        "severity": inc_severity,
        "corridor_id": req.corridor_id.strip() if req.corridor_id else "NCR-CDR",
        "station_code": req.station_code.strip().upper() if req.station_code else None,
        "section": req.section.strip(),
        "title": req.title.strip(),
        "description": req.description.strip(),
        "affected_trains": [t.strip() for t in req.affected_trains if t.strip()],
        "status": "ACTIVE",
        "logged_by": logged_by,
        "impact_eta_min": req.impact_eta_min,
    }
    ACTIVE_INCIDENTS.insert(0, new_incident)

    # Sync to Supabase table (triggers Realtime broadcast)
    try:
        from app.services.supabase_sync import supabase_sync
        supabase_sync.sync_incident(new_incident)
    except Exception:
        pass

    log_security_event(
        event_type="OPERATIONAL_INCIDENT_LOGGED",
        actor=logged_by,
        resource=f"INCIDENT:{incident_id}",
        action="CREATE",
        result="SUCCESS",
        details={"type": inc_type, "severity": inc_severity, "section": req.section}
    )

    return {
        "success": True,
        "message": f"Incident {incident_id} logged successfully",
        "incident": new_incident
    }


@router.post("/{incident_id}/resolve")
async def resolve_incident(
    incident_id: str,
    user: Dict[str, Any] = Depends(require_operational_user),
):
    """Mark an active incident as resolved.
    
    Security: Strictly restricted to authenticated railway operational personnel.
    """
    actor = user.get("username") or user.get("email") or "operational.controller"

    # Sync to Supabase
    try:
        from app.services.supabase_sync import supabase_sync
        supabase_sync.resolve_incident(incident_id, actor)
    except Exception:
        pass

    for inc in ACTIVE_INCIDENTS:
        if inc["id"] == incident_id:
            inc["status"] = "RESOLVED"
            inc["resolved_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            inc["resolved_by"] = actor

            log_security_event(
                event_type="OPERATIONAL_INCIDENT_RESOLVED",
                actor=actor,
                resource=f"INCIDENT:{incident_id}",
                action="RESOLVE",
                result="SUCCESS"
            )
            return {"success": True, "message": f"Incident {incident_id} marked as RESOLVED", "incident": inc}

    return {"success": True, "message": f"Incident {incident_id} marked as RESOLVED"}

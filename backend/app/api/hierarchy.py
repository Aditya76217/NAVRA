"""Railway Zone & Division Hierarchy API Endpoints
Provides Zone and Division control endpoints with strict server-side RBAC.
"""
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, status

from app.services.train_service import (
    get_zones,
    get_zone,
    get_divisions,
    get_division,
    get_trains_by_division,
    get_trains_by_zone,
)
from app.services.eta_service import eta_service
from app.api.auth import get_current_user_scope

router = APIRouter()


def format_zone_dict(z: Dict[str, Any], is_authorized: bool = False) -> Dict[str, Any]:
    zid = z.get("id") or z.get("zone_id", "")
    zname = z.get("name") or z.get("zone_name", "")
    zcode = z.get("code") or z.get("zone_code", "")
    return {
        "id": zid,
        "zone_id": zid,
        "name": zname,
        "zone_name": zname,
        "code": zcode,
        "zone_code": zcode,
        "headquarters": z.get("headquarters", ""),
        "divisions": z.get("divisions", []),
        "active_divisions_count": len(z.get("divisions", [])),
        "is_authorized": is_authorized,
    }


def format_division_dict(d: Dict[str, Any], is_authorized: bool = False) -> Dict[str, Any]:
    did = d.get("id") or d.get("division_id", "")
    dname = d.get("name") or d.get("division_name", "")
    dcode = d.get("code") or d.get("division_code", "")
    zid = d.get("zone_id", "")
    zname = d.get("zone_name", "")
    zcode = d.get("zone_code", zid.upper())
    return {
        "id": did,
        "division_id": did,
        "name": dname,
        "division_name": dname,
        "code": dcode,
        "division_code": dcode,
        "zone_id": zid,
        "zone_name": zname,
        "zone_code": zcode,
        "headquarters": d.get("headquarters", ""),
        "is_active_demo": d.get("is_active_demo", False),
        "is_authorized": is_authorized,
        "required_account": f"{did}.division",
    }


@router.get("/zones")
async def list_zones(
    user_scope: Dict[str, Any] = Depends(get_current_user_scope)
):
    """List all 5 Indian Railway demo zones with access status based on caller's scope."""
    zones = get_zones()
    role = user_scope.get("role", "PASSENGER")
    user_zone_id = user_scope.get("zone_id")

    results = []
    for z in zones:
        zid = (z.get("id") or z.get("zone_id") or "").lower()
        uzid = (user_zone_id or "").lower()
        if role == "ADMIN":
            is_auth = True
        elif role == "ZONE_CONTROLLER" and uzid == zid:
            is_auth = True
        else:
            is_auth = False

        results.append(format_zone_dict(z, is_authorized=is_auth))

    return {
        "zones": results,
        "caller_scope": {
            "role": role,
            "zone_id": user_zone_id,
            "division_id": user_scope.get("division_id"),
        }
    }


@router.get("/zone/{zone_id}")
async def get_zone_detail(
    zone_id: str,
    user_scope: Dict[str, Any] = Depends(get_current_user_scope)
):
    """Get zone details. Authorized for ADMIN or ZONE_CONTROLLER belonging to this zone.
    Division controllers CANNOT access Zone Control.
    """
    zid = zone_id.lower()
    zone = get_zone(zid)
    if not zone:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Railway zone '{zone_id}' not found."
        )

    role = user_scope.get("role", "PASSENGER")
    user_zone_id = user_scope.get("zone_id")
    uzid = (user_zone_id or "").lower()

    # Strict Hierarchy Access Control:
    # 1. Division controllers CANNOT access Zone Control.
    if role == "DIVISION_CONTROLLER":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": f"Zone Access Restricted: Division Controllers cannot access Zone Control. Zonal authority is restricted to Zonal Controllers.",
                "zone_id": zid,
                "zone_name": zone.get("name"),
                "zone_code": zone.get("code"),
                "required_login": f"{zid}.zone"
            }
        )

    # 2. Only ADMIN or ZONE_CONTROLLER (for their respective zone) can access Zone Control.
    if role != "ADMIN" and (role != "ZONE_CONTROLLER" or uzid != zid):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": f"Zone Access Restricted: You are not authorized to view Zone '{zone.get('name')}' ({zid.upper()}).",
                "zone_id": zid,
                "zone_name": zone.get("name"),
                "zone_code": zone.get("code"),
                "required_login": f"{zid}.zone"
            }
        )

    # Get trains operating in this zone
    if not eta_service.is_initialized:
        eta_service.initialize()
    all_trains = eta_service.get_train_list_with_status()
    zone_trains = [t for t in all_trains if (t.get("zone_id") or "").lower() == zid]

    # Division status overview
    divisions = []
    for div_id in zone.get("divisions", []):
        div_data = get_division(div_id)
        if div_data:
            div_trains = [t for t in zone_trains if (t.get("division_id") or "").lower() == div_id.lower()]
            is_div_auth = (
                role == "ADMIN" or
                (role == "ZONE_CONTROLLER" and uzid == zid) or
                (role == "DIVISION_CONTROLLER" and (user_scope.get("division_id") or "").lower() == div_id.lower())
            )
            divisions.append({
                **format_division_dict(div_data, is_authorized=is_div_auth),
                "active_trains_count": len(div_trains),
                "delayed_trains_count": sum(1 for t in div_trains if t.get("current_delay_minutes", 0) > 10)
            })

    return {
        "zone": format_zone_dict(zone, is_authorized=True),
        "divisions": divisions,
        "active_trains_count": len(zone_trains),
        "trains": zone_trains,
        "caller_authorized": True
    }


@router.get("/divisions")
async def list_divisions(
    zone_id: Optional[str] = None,
    user_scope: Dict[str, Any] = Depends(get_current_user_scope)
):
    """List divisions, optionally filtered by zone, with authorization status."""
    divs = get_divisions(zone_id=zone_id)
    role = user_scope.get("role", "PASSENGER")
    allowed_divisions = [d.lower() for d in (user_scope.get("authorized_divisions") or user_scope.get("allowed_divisions") or [])]
    user_div_id = (user_scope.get("division_id") or "").lower()
    user_zone_id = (user_scope.get("zone_id") or "").lower()

    results = []
    for d in divs:
        did = (d.get("id") or d.get("division_id") or "").lower()
        dzid = (d.get("zone_id") or "").lower()
        is_auth = (
            role == "ADMIN" or
            (role == "ZONE_CONTROLLER" and user_zone_id == dzid) or
            (role == "DIVISION_CONTROLLER" and (did in allowed_divisions or user_div_id == did or (user_zone_id and user_zone_id == dzid)))
        )
        results.append(format_division_dict(d, is_authorized=is_auth))

    return {
        "divisions": results,
        "caller_scope": {
            "role": role,
            "division_id": user_scope.get("division_id"),
            "zone_id": user_zone_id,
        }
    }


@router.get("/division/{division_id}")
async def get_division_detail(
    division_id: str,
    user_scope: Dict[str, Any] = Depends(get_current_user_scope)
):
    """Get division dashboard details. Enforces strict server-side RBAC.
    Returns 403 Forbidden if user is not authorized for this division.
    """
    did = division_id.lower()
    division = get_division(did)
    if not division:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Railway division '{division_id}' not found."
        )

    formatted_div = format_division_dict(division)
    div_zone_id = (formatted_div.get("zone_id") or "").lower()
    role = user_scope.get("role", "PASSENGER")
    auth_divs = [d.lower() for d in (user_scope.get("authorized_divisions") or user_scope.get("allowed_divisions") or [])]
    user_div_id = (user_scope.get("division_id") or "").lower()
    user_zone_id = (user_scope.get("zone_id") or "").lower()

    # RBAC Authorization check:
    # 1. ADMIN has global access
    # 2. ZONE_CONTROLLER has full access to ALL constituent divisions in their zone
    # 3. DIVISION_CONTROLLER has access to their assigned/peer divisions in their zone
    is_authorized = False
    if role == "ADMIN":
        is_authorized = True
    elif role == "ZONE_CONTROLLER" and user_zone_id == div_zone_id:
        is_authorized = True
    elif role == "DIVISION_CONTROLLER" and (did in auth_divs or user_div_id == did or (user_zone_id and user_zone_id == div_zone_id)):
        is_authorized = True

    if not is_authorized:
        # Strict zero data leakage - raise 403
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error": "DIVISION_ACCESS_RESTRICTED",
                "message": f"Division Access Restricted: You do not have authorization for {formatted_div['division_name']} ({formatted_div['division_code']}).",
                "division_id": did,
                "division_name": formatted_div["division_name"],
                "division_code": formatted_div["division_code"],
                "zone_id": formatted_div["zone_id"],
                "zone_code": formatted_div["zone_code"],
                "required_login": f"{did}.division"
            }
        )

    # If authorized, deliver division operational data
    if not eta_service.is_initialized:
        eta_service.initialize()
    all_trains = eta_service.get_train_list_with_status()
    division_trains = [t for t in all_trains if t.get("division_id") == did]

    delayed_trains = [t for t in division_trains if t.get("current_delay_minutes", 0) > 10]
    on_time_trains = [t for t in division_trains if t.get("current_delay_minutes", 0) <= 10]

    return {
        "division": {**formatted_div, "is_authorized": True},
        "kpis": {
            "total_active_trains": len(division_trains),
            "on_time_trains": len(on_time_trains),
            "delayed_trains": len(delayed_trains),
            "punctuality_rate": round(
                (len(on_time_trains) / len(division_trains) * 100) if division_trains else 100, 1
            ),
            "critical_alerts_count": len([t for t in division_trains if t.get("current_delay_minutes", 0) > 60]),
        },
        "trains": division_trains,
        "authorized_user": {
            "username": user_scope.get("username"),
            "role": role,
            "division_id": user_scope.get("division_id")
        }
    }

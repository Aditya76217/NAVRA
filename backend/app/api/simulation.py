"""RailPulse — Simulation control endpoints.

Allows changing train conditions in the demo to demonstrate
dynamic ETA updating. All changes flow through the prediction pipeline.

DEMO / SIMULATED DATA
"""

from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from app.api.auth import require_operational_user
from app.middleware.security import log_security_event

router = APIRouter()


class SimulationUpdate(BaseModel):
    """Simulation parameter update request with strict input bounds."""
    speed: Optional[float] = Field(None, ge=0.0, le=220.0, description="Train speed km/h (0 to 220)")
    delay: Optional[float] = Field(None, ge=0.0, le=1440.0, description="Delay minutes (0 to 24h)")
    signal_aspect: Optional[str] = Field(None, max_length=20)  # GREEN, DOUBLE_YELLOW, YELLOW, RED
    signal_waiting: Optional[float] = Field(None, ge=0.0, le=180.0)
    congestion_level: Optional[str] = Field(None, max_length=20)  # LOW, MODERATE, HIGH, SEVERE
    trains_ahead: Optional[int] = Field(None, ge=0, le=20)
    speed_restriction: Optional[bool] = None
    speed_restriction_kmph: Optional[float] = Field(None, ge=10.0, le=160.0)
    latitude: Optional[float] = Field(None, ge=8.0, le=38.0, description="Indian subcontinent latitude (8°N to 38°N)")
    longitude: Optional[float] = Field(None, ge=68.0, le=98.0, description="Indian subcontinent longitude (68°E to 98°E)")


@router.post("/api/simulation/update/{train_id}")
async def simulation_update(
    train_id: str,
    update: SimulationUpdate,
    user: Dict[str, Any] = Depends(require_operational_user)
):
    """Apply simulation changes and regenerate prediction.
    
    Security: Strictly verifies operational role and division/zonal authorization.
    """
    from app.services.eta_service import eta_service

    train = eta_service.train_service.get_train(train_id)
    if not train:
        raise HTTPException(status_code=404, detail=f"Train {train_id} not found")

    role = user.get("role", "PASSENGER")
    user_div = user.get("division_id")
    user_zone = (user.get("zone_id") or "").lower()
    auth_divs = [d.lower() for d in user.get("authorized_divisions", [])]
    user_div = (user.get("division_id") or "").lower()
    train_div = (train.get("division_id") or "").lower()
    train_zone = (train.get("zone_id") or "").lower()

    # Division / Zonal RBAC boundary check
    if role != "ADMIN":
        if role == "ZONE_CONTROLLER" and user_zone and train_zone and user_zone != train_zone:
            log_security_event(
                event_type="CROSS_ZONE_MUTATION_DENIED",
                actor=user.get("username", "unknown"),
                resource=f"TRAIN:{train_id}",
                action="SIMULATION_UPDATE",
                result="DENIED",
                details={"user_zone": user_zone, "train_zone": train_zone}
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Zonal Access Denied: You cannot modify train {train_id} belonging to another zone."
            )
        elif role in ("DIVISION_CONTROLLER", "STATION_MASTER", "DIVISION_STATION_MASTER"):
            if train_div and (train_div not in auth_divs and user_div != train_div and user_zone != train_zone):
                log_security_event(
                    event_type="CROSS_DIVISION_MUTATION_DENIED",
                    actor=user.get("username", "unknown"),
                    resource=f"TRAIN:{train_id}",
                    action="SIMULATION_UPDATE",
                    result="DENIED",
                    details={"user_division": user_div, "train_division": train_div}
                )
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Division Access Denied: You cannot modify train {train_id} outside your division scope."
                )

    # Get old prediction for comparison
    old_eta = eta_service.get_eta(train_id)
    old_dest_eta = old_eta.get("destination_eta", "") if old_eta else ""

    # Apply updates and regenerate
    updates = update.model_dump(exclude_none=True)
    new_prediction = eta_service.apply_simulation_update(train_id, updates)

    if not new_prediction:
        raise HTTPException(status_code=500, detail="Failed to generate updated prediction")

    new_dest_eta = new_prediction.get("destination_eta", "")

    log_security_event(
        event_type="SIMULATION_MUTATION",
        actor=user.get("username", "unknown"),
        resource=f"TRAIN:{train_id}",
        action="UPDATE",
        result="SUCCESS",
        details={"updated_fields": list(updates.keys())}
    )

    return {
        "status": "updated",
        "train_id": train_id,
        "applied_changes": list(updates.keys()),
        "previous_destination_eta": old_dest_eta,
        "new_destination_eta": new_dest_eta,
        "eta_changed": old_dest_eta != new_dest_eta,
        "prediction": new_prediction,
        "note": "DEMO / SIMULATED DATA — This simulation demonstrates the dynamic ETA update cycle",
    }


@router.post("/api/simulation/tick")
async def simulation_tick(
    train_id: Optional[str] = None,
    user: Dict[str, Any] = Depends(require_operational_user),
):
    """Advance simulation by one time step. Requires operational credentials."""
    from app.services.eta_service import eta_service

    if train_id:
        eta_service.train_provider.tick(train_id)
        prediction = eta_service.update_prediction(train_id)
        return {"status": "ticked", "trains_updated": 1, "prediction": prediction}
    else:
        eta_service.train_provider.tick()
        # Update predictions
        trains = eta_service.train_service.get_all_trains()
        for t in trains[:5]:
            eta_service.update_prediction(t["train_id"])
        return {"status": "ticked", "trains_updated": min(5, len(trains))}


@router.get("/api/simulation/status")
async def simulation_status():
    """Get current simulation status."""
    from app.services.eta_service import eta_service
    return {
        "simulation_mode": True,
        "active_trains": len(eta_service.get_all_etas()),
        "data_source": "SIMULATED",
        "note": "DEMO / SIMULATED DATA — In production, real railway data feeds replace the simulator",
    }

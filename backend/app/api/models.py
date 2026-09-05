"""RailPulse — Model metrics endpoint."""

from fastapi import APIRouter

router = APIRouter()


@router.get("/api/model/metrics")
async def get_model_metrics():
    """Get ML model performance metrics.
    
    Displays actual computed results from model evaluation.
    """
    from app.services.eta_service import eta_service
    metrics = eta_service.get_model_metrics()
    if not metrics:
        return {
            "models": [],
            "selected_model": None,
            "selection_reason": "No model metrics available. Train models first.",
        }
    return metrics

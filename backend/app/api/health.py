"""RailPulse — Health endpoint."""

from fastapi import APIRouter

router = APIRouter()


@router.get("/api/health")
async def health_check():
    """System health check."""
    from app.services.eta_service import eta_service
    return {
        "status": "healthy",
        "service": "NAVRA",
        "full_name": "NAVRA — Navigation, Analysis, Visibility, Routing & Automation",
        "subtitle": "Navigation, Analysis, Visibility, Routing & Automation",
        "tagline": "Intelligent Navigation & Control System",
        "initialized": eta_service.is_initialized,
        "version": "1.0.0",
    }

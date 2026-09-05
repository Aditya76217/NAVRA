"""RailPulse — Weather status endpoint."""

from fastapi import APIRouter

router = APIRouter()


@router.get("/api/weather/status")
async def weather_status():
    """Get weather service status."""
    from app.services.weather_service import weather_service
    return weather_service.get_status()

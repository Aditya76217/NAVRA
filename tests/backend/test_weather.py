"""RailPulse — Weather Service Integration & Fallback Tests."""

import pytest
from app.services.weather_service import WeatherService


def test_weather_service_status_without_key():
    """Test weather service initialization without API key."""
    service = WeatherService()
    status = service.get_status()
    assert status["service"] == "OpenWeatherMap"
    assert "available" in status


def test_weather_service_fallback_weather():
    """Test fallback weather generator when API is unreachable or key not set."""
    service = WeatherService()
    fallback = service.get_fallback_weather()
    assert fallback["data_source"] == "FALLBACK"
    assert "temperature_c" in fallback
    assert "rainfall_mm" in fallback
    assert "visibility_km" in fallback
    assert "weather_condition" in fallback
    assert fallback["is_extreme_weather"] is False


@pytest.mark.asyncio
async def test_weather_service_graceful_missing_key():
    """Ensure weather fetch gracefully returns None without throwing when unconfigured."""
    service = WeatherService()
    service.api_key = None
    service._available = False
    result = await service.get_current_weather(28.6139, 77.2090)
    assert result is None

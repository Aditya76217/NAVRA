"""RailPulse — Weather service integration.

Fetches current weather conditions from OpenWeatherMap API
based on a train's current latitude/longitude.

Weather is one feature group for ML prediction.
The ML model learns the effect of weather from data —
no fixed rules like "rain = +10 minutes".
"""

import httpx
import logging
from typing import Optional, Dict
from app.config import settings

logger = logging.getLogger(__name__)


class WeatherService:
    """Weather API client for current conditions."""

    def __init__(self):
        self.api_key = settings.weather_api_key
        self.base_url = settings.weather_api_base_url
        self._available = bool(self.api_key)
        self._last_error: Optional[str] = None

    @property
    def is_available(self) -> bool:
        return self._available

    async def get_current_weather(self, lat: float, lon: float) -> Optional[Dict]:
        """Fetch current weather for a location.
        
        Returns weather features for ML prediction:
        - temperature_c
        - rainfall_mm
        - visibility_km
        - weather_condition
        - is_extreme_weather
        - humidity_pct
        - wind_speed_kmph
        """
        if not self._available:
            logger.warning("Weather API key not configured — weather features unavailable")
            self._last_error = "API key not configured"
            return None

        try:
            url = f"{self.base_url}/weather"
            params = {
                "lat": lat,
                "lon": lon,
                "appid": self.api_key,
                "units": "metric",
            }

            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(url, params=params)
                response.raise_for_status()
                data = response.json()

            # Extract weather features for ML
            main = data.get("main", {})
            weather = data.get("weather", [{}])[0]
            wind = data.get("wind", {})
            rain = data.get("rain", {})
            visibility = data.get("visibility", 10000)

            temp = main.get("temp", 25.0)
            rainfall = rain.get("1h", 0.0)
            vis_km = visibility / 1000.0
            condition = weather.get("main", "Clear")
            humidity = main.get("humidity", 50)
            wind_speed = wind.get("speed", 0) * 3.6  # m/s to km/h

            # Determine extreme weather
            is_extreme = (
                rainfall > 50 or  # Heavy rain
                vis_km < 0.5 or  # Very poor visibility
                wind_speed > 80 or  # Storm-force winds
                temp > 48 or  # Extreme heat
                condition in ("Thunderstorm", "Tornado", "Squall")
            )

            weather_features = {
                "temperature_c": round(temp, 1),
                "rainfall_mm": round(rainfall, 1),
                "visibility_km": round(vis_km, 1),
                "weather_condition": condition,
                "weather_description": weather.get("description", ""),
                "humidity_pct": humidity,
                "wind_speed_kmph": round(wind_speed, 1),
                "is_extreme_weather": is_extreme,
                "data_source": "OPENWEATHERMAP_API",
                "location": {"lat": lat, "lon": lon},
            }

            self._last_error = None
            return weather_features

        except httpx.HTTPStatusError as e:
            self._last_error = f"Weather API HTTP error: {e.response.status_code}"
            logger.error(self._last_error)
            return None
        except httpx.RequestError as e:
            self._last_error = f"Weather API request error: {str(e)}"
            logger.error(self._last_error)
            return None
        except Exception as e:
            self._last_error = f"Weather API unexpected error: {str(e)}"
            logger.error(self._last_error)
            return None

    def get_status(self) -> Dict:
        """Get weather service status."""
        return {
            "service": "OpenWeatherMap",
            "available": self._available,
            "api_key_configured": bool(self.api_key),
            "base_url": self.base_url,
            "last_error": self._last_error,
        }

    def get_fallback_weather(self) -> Dict:
        """Return default weather features when API is unavailable."""
        return {
            "temperature_c": 30.0,
            "rainfall_mm": 0.0,
            "visibility_km": 10.0,
            "weather_condition": "Unknown",
            "weather_description": "Weather data unavailable",
            "humidity_pct": 50,
            "wind_speed_kmph": 10.0,
            "is_extreme_weather": False,
            "data_source": "FALLBACK",
        }


# Singleton instance
weather_service = WeatherService()

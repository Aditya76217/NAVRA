"""RailPulse — Configuration module."""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # App
    app_name: str = "NAVRA"
    app_full_name: str = "NAVRA — Navigation, Analysis, Visibility, Routing & Automation"
    app_subtitle: str = "Navigation, Analysis, Visibility, Routing & Automation"
    app_tagline: str = "Intelligent Navigation & Control System"
    debug: bool = True
    simulation_mode: bool = True

    # API
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    api_base_url: str = "http://localhost:8000"

    # Database
    database_url: str = "postgresql://railpulse:railpulse@localhost:5432/railpulse"

    # Weather API
    weather_api_key: Optional[str] = None
    weather_api_base_url: str = "https://api.openweathermap.org/data/2.5"

    # Kaggle
    kaggle_username: Optional[str] = None
    kaggle_key: Optional[str] = None

    # ML Models
    models_dir: str = "models"
    data_dir: str = "data"

    # Prediction
    prediction_refresh_seconds: int = 30

    # Security
    secret_key: str = "rp-dev-sec-7f9a2e8c1b3d4f5a6b7c8d9e0f1a2b3c"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,https://navra-self.vercel.app"
    rate_limit_auth_per_minute: int = 15
    rate_limit_api_per_minute: int = 300
    token_expire_hours: int = 24

    # Supabase Integration
    supabase_url: Optional[str] = None
    supabase_anon_key: Optional[str] = None
    supabase_service_role_key: Optional[str] = None

    def get_cors_origins(self) -> list[str]:
        """Return list of allowed CORS origins."""
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    class Config:
        env_file = [".env", "backend/.env"]
        env_file_encoding = "utf-8"


settings = Settings()

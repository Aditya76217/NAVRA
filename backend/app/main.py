"""RailPulse — FastAPI Application Entry Point.

Dynamic ETA Forecasting Platform for Indian Railways Coaching Trains.

SIH 2026 | PS 26028 | Ministry of Railways
"""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from fastapi.responses import JSONResponse
from fastapi.requests import Request

from app.config import settings
from app.middleware import SecurityHeadersMiddleware, RateLimitMiddleware

# Configure logging
logging.basicConfig(
    level=logging.INFO if settings.debug else logging.WARNING,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    logger.info("=" * 60)
    logger.info("  NAVRA — Navigation, Analysis, Visibility, Routing & Automation")
    logger.info("  Intelligent Navigation & Control System")
    logger.info("  SIH 2026 | PS 26028 | Ministry of Railways")
    logger.info("=" * 60)

    # Initialize database tables
    try:
        from app.database import init_db
        init_db()
    except Exception as e:
        logger.warning(f"Database initialization deferred: {e}")

    # Initialize ETA service (loads data, initializes providers)
    from app.services.eta_service import eta_service
    eta_service.initialize()
    logger.info("NAVRA platform initialized successfully")

    # Ensure Supabase tables are seeded with railway core data
    try:
        from app.services.supabase_sync import supabase_sync
        supabase_sync.seed_database_if_empty()
    except Exception as e:
        logger.warning(f"Supabase background seeding deferred: {e}")

    yield

    logger.info("NAVRA platform shutting down")


app = FastAPI(
    title="NAVRA — Navigation, Analysis, Visibility, Routing & Automation",
    description=(
        "NAVRA — Intelligent Navigation & Control System for Indian Railways.\n\n"
        "• Navigation — Train movement and route management\n"
        "• Analysis — Operational and telemetry data analysis\n"
        "• Visibility — Real-time train status, location, and operational visibility\n"
        "• Routing — Source-to-destination routing and corridor management\n"
        "• Automation — Alerts, monitoring, automation, and operational assistance\n\n"
        "**Problem Statement:** SIH 2026 / PS 26028\n"
        "**Organization:** Ministry of Railways\n\n"
        "⚠️ **Note:** This prototype uses SIMULATED real-time data. "
        "In production, authorized railway data feeds would replace the simulator."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# 1. Defensive Security Headers Middleware
app.add_middleware(SecurityHeadersMiddleware)

# 2. Rate Limiting Middleware (abuse & brute-force defense)
app.add_middleware(RateLimitMiddleware)

# 3. CORS — Restricted to authorized frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept", "X-Requested-With"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all exception handler to prevent internal stack trace leakage."""
    # Don't intercept HTTPException (FastAPI handles those with appropriate status codes)
    from fastapi import HTTPException
    if isinstance(exc, HTTPException):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An internal railway platform error occurred. The incident has been logged.",
            "status": 500,
        }
    )

# Register API routers
from app.api.health import router as health_router
from app.api.trains import router as trains_router
from app.api.eta import router as eta_router
from app.api.weather import router as weather_router
from app.api.models import router as models_router
from app.api.simulation import router as simulation_router
from app.api.corridors import router as corridors_router
from app.api.auth import router as auth_router
from app.api.incidents import router as incidents_router
from app.api.hierarchy import router as hierarchy_router
from app.api.pnr import router as pnr_router

app.include_router(health_router, tags=["Health"])
app.include_router(auth_router, tags=["Authentication & Profiles"])
app.include_router(hierarchy_router, prefix="/api", tags=["Railway Hierarchy & RBAC"])
app.include_router(incidents_router, tags=["Incidents & Dispatch Alerts"])
app.include_router(trains_router, tags=["Trains"])
app.include_router(eta_router, tags=["ETA Predictions"])
app.include_router(weather_router, tags=["Weather"])
app.include_router(models_router, tags=["ML Models"])
app.include_router(simulation_router, tags=["Simulation"])
app.include_router(corridors_router, tags=["Corridors & Timetables"])
app.include_router(pnr_router, tags=["Passenger PNR Enquiry"])


@app.get("/", include_in_schema=False)
async def root():
    """Root endpoint — redirect to API docs."""
    return {
        "name": "NAVRA",
        "full_name": "NAVRA — Navigation, Analysis, Visibility, Routing & Automation",
        "tagline": "Intelligent Navigation & Control System",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/api/health",
    }

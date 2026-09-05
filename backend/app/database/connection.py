"""RailPulse — Database connection and session management."""

import logging
from sqlalchemy import create_engine, Column, String, Float, Integer, DateTime, Boolean, Text, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

from app.config import settings

logger = logging.getLogger(__name__)

engine_kwargs = {"pool_pre_ping": True, "pool_size": 10, "pool_recycle": 300}
if "supabase" in settings.database_url or "pooler" in settings.database_url:
    engine_kwargs["connect_args"] = {"sslmode": "require"}

# Safe engine creation (falls back gracefully if placeholder password is used during initial setup)
try:
    if "[YOUR-PASSWORD]" in settings.database_url:
        engine = create_engine("sqlite:///:memory:", echo=False)
    else:
        engine = create_engine(settings.database_url, **engine_kwargs)
except Exception as e:
    logger.warning(f"Could not initialize database engine: {e}")
    engine = create_engine("sqlite:///:memory:", echo=False)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ── ORM Models ──────────────────────────────────────────────────────────────

class DBTrain(Base):
    __tablename__ = "trains"
    train_id = Column(String, primary_key=True)
    train_name = Column(String, nullable=False)
    train_type = Column(String)
    source_station = Column(String)
    source_station_code = Column(String)
    destination_station = Column(String)
    destination_station_code = Column(String)
    total_distance_km = Column(Float)
    zone = Column(String)


class DBStation(Base):
    __tablename__ = "stations"
    station_code = Column(String, primary_key=True)
    station_name = Column(String, nullable=False)
    state = Column(String)
    zone = Column(String)
    latitude = Column(Float)
    longitude = Column(Float)


class DBSchedule(Base):
    __tablename__ = "schedules"
    id = Column(Integer, primary_key=True, autoincrement=True)
    train_id = Column(String, nullable=False, index=True)
    station_code = Column(String, nullable=False)
    station_name = Column(String)
    sequence_number = Column(Integer)
    scheduled_arrival = Column(String)
    scheduled_departure = Column(String)
    distance_from_source = Column(Float, default=0)
    day = Column(Integer, default=1)
    halt_minutes = Column(Float)


class DBTrainState(Base):
    __tablename__ = "train_states"
    train_id = Column(String, primary_key=True)
    latitude = Column(Float)
    longitude = Column(Float)
    current_speed = Column(Float, default=0)
    current_delay_minutes = Column(Float, default=0)
    current_station_code = Column(String)
    current_station_name = Column(String)
    next_station_code = Column(String)
    next_station_name = Column(String)
    current_section_progress = Column(Float, default=0)
    is_at_station = Column(Boolean, default=False)
    data_source = Column(String, default="SIMULATED")
    last_updated = Column(DateTime, default=datetime.utcnow)


class DBPrediction(Base):
    __tablename__ = "predictions"
    id = Column(Integer, primary_key=True, autoincrement=True)
    train_id = Column(String, nullable=False, index=True)
    prediction_data = Column(JSON)
    confidence = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)


class DBETAState(Base):
    __tablename__ = "eta_states"
    train_id = Column(String, primary_key=True)
    eta_data = Column(JSON)
    updated_at = Column(DateTime, default=datetime.utcnow)


class DBSectionStats(Base):
    __tablename__ = "section_stats"
    section_id = Column(String, primary_key=True)
    source_station_code = Column(String)
    destination_station_code = Column(String)
    distance_km = Column(Float)
    mean_travel_time_min = Column(Float)
    median_travel_time_min = Column(Float)
    travel_time_std = Column(Float)
    avg_speed_kmph = Column(Float)
    sample_count = Column(Integer, default=0)
    stats_data = Column(JSON)


class DBTrainLocation(Base):
    __tablename__ = "train_locations"
    id = Column(Integer, primary_key=True, autoincrement=True)
    train_id = Column(String, nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    speed = Column(Float, default=0.0)
    heading = Column(Float, default=0.0)  # Compass bearing in degrees 0-360
    nearest_section = Column(String)
    data_source = Column(String, default="SIMULATED")  # SIMULATED | RTIS_API | MOBILE_GPS
    is_anomaly = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class DBIncident(Base):
    __tablename__ = "incidents"
    id = Column(String, primary_key=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    type = Column(String, nullable=False)
    severity = Column(String, nullable=False)
    corridor_id = Column(String)
    station_code = Column(String)
    section = Column(String)
    title = Column(String, nullable=False)
    description = Column(Text)
    affected_trains = Column(JSON)
    status = Column(String, default="ACTIVE")
    logged_by = Column(String)
    impact_eta_min = Column(Integer, default=0)
    resolved_at = Column(DateTime, nullable=True)
    resolved_by = Column(String, nullable=True)


# ── DB Helpers ───────────────────────────────────────────────────────────────

def get_db():
    """Yield a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create all tables."""
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables created successfully")
    except Exception as e:
        logger.warning(f"Database initialization failed (may not be running): {e}")

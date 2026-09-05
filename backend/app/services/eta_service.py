"""RailPulse — Central ETA Service.

Maintains the latest prediction state for every active train.
This is the single source of truth for all ETA queries.

Architecture:
    Real-time Providers → Feature Engineering → ML Models → ETA Engine → Central State → API
"""

import logging
from typing import Optional, Dict, List
from datetime import datetime
from pathlib import Path

from app.prediction.eta_engine import ETAEngine
from app.services.train_service import TrainService
from app.services.weather_service import WeatherService, weather_service
from app.services.realtime.train_provider import SimulatedTrainProvider
from app.services.realtime.signal_provider import SimulatedSignalProvider
from app.services.realtime.operational_provider import SimulatedOperationalProvider
from app.services.realtime.congestion_provider import SimulatedCongestionProvider

logger = logging.getLogger(__name__)


class ETAService:
    """Central ETA service — single source of truth for all predictions.
    
    All interfaces (website, mobile, dashboard, station display)
    consume this service through the API. None calculate ETA independently.
    """

    def __init__(self):
        self.train_service = TrainService()
        self.weather_service = weather_service
        self.train_provider = SimulatedTrainProvider()
        self.signal_provider = SimulatedSignalProvider()
        self.operational_provider = SimulatedOperationalProvider()
        self.congestion_provider = SimulatedCongestionProvider()

        # Central ETA state — single source of truth
        self._eta_states: Dict[str, Dict] = {}
        self._prediction_history: Dict[str, List[Dict]] = {}
        self._model_metrics: Optional[Dict] = None

        # Initialize ETA engine (will use baseline if no models found)
        models_dir = Path("models")
        self.eta_engine = ETAEngine(
            travel_time_model_path=str(models_dir / "travel_time_model.joblib") if (models_dir / "travel_time_model.joblib").exists() else None,
            dwell_time_model_path=str(models_dir / "dwell_time_model.joblib") if (models_dir / "dwell_time_model.joblib").exists() else None,
            congestion_model_path=str(models_dir / "congestion_model.joblib") if (models_dir / "congestion_model.joblib").exists() else None,
        )

        self._initialized = False

    def initialize(self):
        """Initialize all services and providers."""
        # Load train data
        self.train_service.load_data()

        # Initialize simulated providers
        trains = self.train_service.get_all_trains()
        schedules = {t["train_id"]: self.train_service.get_schedule(t["train_id"]) for t in trains}

        self.train_provider.initialize_trains(trains, schedules)
        self.signal_provider.initialize_signals([t["train_id"] for t in trains])
        self.operational_provider.initialize([t["train_id"] for t in trains])
        self.congestion_provider.initialize([t["train_id"] for t in trains])

        # Generate initial predictions for all trains
        for train in trains:
            self.update_prediction(train["train_id"])

        # Load model metrics if available
        self._load_model_metrics()

        self._initialized = True
        logger.info(f"ETA Service initialized with {len(self._eta_states)} train predictions")

    @property
    def is_initialized(self) -> bool:
        return self._initialized

    def update_prediction(self, train_id: str) -> Optional[Dict]:
        """Run full prediction cycle for a train and update central state."""
        train_state = self.train_provider.get_train_state(train_id)
        if not train_state:
            return None

        schedule = self.train_service.get_schedule(train_id)
        section_stats = self.train_service.get_section_stats(train_id)
        signal_state = self.signal_provider.get_signal_state(train_id)
        operational_state = self.operational_provider.get_operational_state(train_id)
        congestion_state = self.congestion_provider.get_congestion_state(train_id)

        # Get weather for current location
        weather_data = None
        lat = train_state.get("latitude")
        lon = train_state.get("longitude")
        if lat and lon and self.weather_service.is_available:
            import asyncio
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    # We're inside an async context
                    import concurrent.futures
                    weather_data = None  # Will be handled async
                else:
                    weather_data = loop.run_until_complete(
                        self.weather_service.get_current_weather(lat, lon)
                    )
            except RuntimeError:
                weather_data = None

        if weather_data is None:
            weather_data = self.weather_service.get_fallback_weather()

        # Add train info
        train_info = self.train_service.get_train(train_id)
        train_state["train_type_encoded"] = {
            "Rajdhani": 3, "Shatabdi": 3, "Duronto": 3, "Gatimaan": 3,
            "Superfast": 2, "Express": 1, "Mail": 1, "Passenger": 0
        }.get(train_info.get("train_type", "Express") if train_info else "Express", 1)

        # Generate prediction
        prediction = self.eta_engine.generate_prediction(
            train_state=train_state,
            schedule=schedule,
            section_stats=section_stats,
            signal_state=signal_state,
            operational_state=operational_state,
            congestion_state=congestion_state,
            weather_data=weather_data,
        )

        # Enrich prediction
        if train_info:
            prediction["train_name"] = train_info.get("train_name", "")
            prediction["current_location"] = train_state.get("current_station_name", "")
            prediction["current_speed"] = train_state.get("current_speed")

        prediction["weather_data"] = weather_data
        prediction["signal_state"] = signal_state
        prediction["operational_state"] = operational_state
        prediction["congestion_state"] = congestion_state

        # Store previous ETA for change detection
        old_eta = self._eta_states.get(train_id, {}).get("destination_eta")

        # Update central state — THIS IS THE SINGLE SOURCE OF TRUTH
        self._eta_states[train_id] = prediction

        # Track history
        if train_id not in self._prediction_history:
            self._prediction_history[train_id] = []
        self._prediction_history[train_id].append({
            "destination_eta": prediction.get("destination_eta"),
            "confidence": prediction.get("confidence"),
            "delay": prediction.get("current_delay_minutes"),
            "timestamp": datetime.utcnow().isoformat(),
        })
        # Keep last 50 predictions
        self._prediction_history[train_id] = self._prediction_history[train_id][-50:]

        # Sync prediction to Supabase
        try:
            from app.services.supabase_sync import supabase_sync
            supabase_sync.sync_prediction(train_id, prediction, prediction.get("confidence", 0.95))
        except Exception:
            pass

        return prediction

    async def update_prediction_async(self, train_id: str) -> Optional[Dict]:
        """Async version of update_prediction (supports weather API calls)."""
        train_state = self.train_provider.get_train_state(train_id)
        if not train_state:
            return None

        schedule = self.train_service.get_schedule(train_id)
        section_stats = self.train_service.get_section_stats(train_id)
        signal_state = self.signal_provider.get_signal_state(train_id)
        operational_state = self.operational_provider.get_operational_state(train_id)
        congestion_state = self.congestion_provider.get_congestion_state(train_id)

        # Get weather asynchronously
        weather_data = None
        lat = train_state.get("latitude")
        lon = train_state.get("longitude")
        if lat and lon:
            weather_data = await self.weather_service.get_current_weather(lat, lon)
        if weather_data is None:
            weather_data = self.weather_service.get_fallback_weather()

        train_info = self.train_service.get_train(train_id)
        train_state["train_type_encoded"] = {
            "Rajdhani": 3, "Shatabdi": 3, "Duronto": 3, "Gatimaan": 3,
            "Superfast": 2, "Express": 1, "Mail": 1, "Passenger": 0
        }.get(train_info.get("train_type", "Express") if train_info else "Express", 1)

        prediction = self.eta_engine.generate_prediction(
            train_state=train_state,
            schedule=schedule,
            section_stats=section_stats,
            signal_state=signal_state,
            operational_state=operational_state,
            congestion_state=congestion_state,
            weather_data=weather_data,
        )

        if train_info:
            prediction["train_name"] = train_info.get("train_name", "")
            prediction["current_location"] = train_state.get("current_station_name", "")
            prediction["current_speed"] = train_state.get("current_speed")

        prediction["weather_data"] = weather_data
        prediction["signal_state"] = signal_state

        self._eta_states[train_id] = prediction

        if train_id not in self._prediction_history:
            self._prediction_history[train_id] = []
        self._prediction_history[train_id].append({
            "destination_eta": prediction.get("destination_eta"),
            "confidence": prediction.get("confidence"),
            "delay": prediction.get("current_delay_minutes"),
            "timestamp": datetime.utcnow().isoformat(),
        })
        self._prediction_history[train_id] = self._prediction_history[train_id][-50:]

        return prediction

    def get_eta(self, train_id: str) -> Optional[Dict]:
        """Get latest ETA from central state."""
        return self._eta_states.get(train_id)

    def get_all_etas(self) -> Dict[str, Dict]:
        """Get all current ETAs."""
        return self._eta_states.copy()

    def get_prediction_history(self, train_id: str) -> List[Dict]:
        """Get prediction history for a train."""
        return self._prediction_history.get(train_id, [])

    def get_train_list_with_status(self) -> List[Dict]:
        """Get all trains with current status for overview."""
        trains = self.train_service.get_all_trains()
        result = []
        for t in trains:
            tid = t["train_id"]
            state = self.train_provider.get_train_state(tid)
            eta = self._eta_states.get(tid, {})

            delay = state.get("current_delay_minutes", 0) if state else 0
            if delay <= 5:
                status = "ON_TIME"
            elif delay <= 30:
                status = "DELAYED"
            else:
                status = "SEVERELY_DELAYED"

            # Extract intermediate stations from schedule
            sched = self.train_service.get_schedule(tid)
            intermediate_list = []
            if sched and len(sched) > 2:
                intermediate_list = [s["station_name"] for s in sched[1:-1] if s.get("station_name")]

            intermediate_display = ", ".join(intermediate_list[:3]) if intermediate_list else "Non-Stop Direct"
            if len(intermediate_list) > 3:
                intermediate_display += f" +{len(intermediate_list) - 3} more"

            origin_dep = sched[0].get("scheduled_departure") if sched else "06:00"
            dest_arr = sched[-1].get("scheduled_arrival") if sched else "18:00"

            result.append({
                "train_id": tid,
                "train_name": t.get("train_name", ""),
                "zone_id": t.get("zone_id", "ncr"),
                "division_id": t.get("division_id", "pryj"),
                "zone": t.get("zone", "NCR"),
                "source_station": t.get("source_station", ""),
                "destination_station": t.get("destination_station", ""),
                "source_station_code": t.get("source_station_code", sched[0].get("station_code", "") if sched else ""),
                "destination_station_code": t.get("destination_station_code", sched[-1].get("station_code", "") if sched else ""),
                "scheduled_departure": origin_dep,
                "scheduled_arrival": dest_arr,
                "scheduled_time": origin_dep,
                "route_departure_time": origin_dep,
                "route_arrival_time": dest_arr,
                "schedule_stops": [
                    {
                        "station_code": s.get("station_code", ""),
                        "station_name": s.get("station_name", ""),
                        "scheduled_arrival": s.get("scheduled_arrival", ""),
                        "scheduled_departure": s.get("scheduled_departure", ""),
                    }
                    for s in sched
                ] if sched else [],
                "intermediate_stations": intermediate_list,
                "intermediate_station_names": ", ".join(intermediate_list) if intermediate_list else "Non-Stop Direct",
                "intermediate_summary": intermediate_display,
                "next_intermediate_station": eta.get("next_station", state.get("next_station_name", "") if state else "") or (intermediate_list[0] if intermediate_list else "—"),
                "current_delay_minutes": round(delay, 1),
                "current_station": state.get("current_station_name", "") if state else "",
                "current_speed": state.get("current_speed", 0) if state else 0,
                "latitude": state.get("latitude", 28.61) if state else 28.61,
                "longitude": state.get("longitude", 77.20) if state else 77.20,
                "heading": state.get("heading", 0) if state else 0,
                "heading_display": state.get("heading_display", "—") if state else "—",
                "heading_cardinal": state.get("heading_cardinal", "N") if state else "N",
                "current_location": state.get("current_location", state.get("current_station_name", "")) if state else "",
                "previous_location": state.get("previous_location", "") if state else "",
                "distance_to_next_km": state.get("distance_to_next_km", 0) if state else 0,
                "route_section": state.get("route_section", "") if state else "",
                "next_station": eta.get("next_station", state.get("next_station_name", "") if state else ""),
                "next_station_eta": eta.get("next_station_eta", ""),
                "destination_eta": eta.get("destination_eta", dest_arr),
                "expected_destination_delay": eta.get("expected_destination_delay_minutes", delay),
                "confidence": eta.get("confidence", 0),
                "status": status,
                "timestamp": state.get("timestamp", state.get("last_updated", "")) if state else "",
                "last_updated": state.get("last_updated", "") if state else "",
                "data_source": state.get("data_source", "SIMULATED_GPS_RTIS_READY") if state else "SIMULATED",
            })

        return result

    def get_overview_stats(self) -> Dict:
        """Get system overview statistics."""
        trains = self.get_train_list_with_status()
        on_time = sum(1 for t in trains if t["status"] == "ON_TIME")
        delayed = sum(1 for t in trains if t["status"] == "DELAYED")
        severely_delayed = sum(1 for t in trains if t["status"] == "SEVERELY_DELAYED")

        return {
            "total_active_trains": len(trains),
            "on_time_trains": on_time,
            "delayed_trains": delayed,
            "severely_delayed_trains": severely_delayed,
            "on_time_percentage": round(on_time / max(1, len(trains)) * 100, 1),
            "weather_service_status": self.weather_service.get_status(),
            "simulation_mode": True,
            "last_updated": datetime.utcnow().isoformat(),
        }

    def apply_simulation_update(self, train_id: str, updates: Dict) -> Optional[Dict]:
        """Apply simulation changes and regenerate prediction.
        
        This is the core dynamic update cycle:
        1. Receive new conditions
        2. Update train/signal/congestion state
        3. Re-run prediction pipeline
        4. Update central state
        5. All clients see updated ETA
        """
        # Apply train state changes
        train_updates = {}
        if "speed" in updates:
            train_updates["current_speed"] = updates["speed"]
        if "delay" in updates:
            train_updates["current_delay_minutes"] = updates["delay"]
        if "latitude" in updates:
            train_updates["latitude"] = updates["latitude"]
        if "longitude" in updates:
            train_updates["longitude"] = updates["longitude"]
        if train_updates:
            self.train_provider.update_train_state(train_id, train_updates)

        # Apply signal changes
        if "signal_aspect" in updates:
            self.signal_provider.update_signal_state(
                train_id,
                updates["signal_aspect"],
                updates.get("signal_waiting", 0),
            )

        # Apply congestion changes
        congestion_updates = {}
        if "congestion_level" in updates:
            level = updates["congestion_level"]
            congestion_updates["congestion_level"] = level
            congestion_updates["congestion_score"] = {
                "LOW": 0.1, "MODERATE": 0.4, "HIGH": 0.7, "SEVERE": 0.95
            }.get(level, 0.3)
        if "trains_ahead" in updates:
            congestion_updates["trains_ahead"] = updates["trains_ahead"]
        if congestion_updates:
            self.congestion_provider.update_congestion_state(train_id, congestion_updates)

        # Apply operational changes
        operational_updates = {}
        if "speed_restriction" in updates:
            operational_updates["speed_restriction_active"] = updates["speed_restriction"]
        if "speed_restriction_kmph" in updates:
            operational_updates["speed_restriction_kmph"] = updates["speed_restriction_kmph"]
        if operational_updates:
            self.operational_provider.update_operational_state(train_id, operational_updates)

        # Re-run prediction with updated conditions
        return self.update_prediction(train_id)

    def _load_model_metrics(self):
        """Load model evaluation metrics if available."""
        metrics_file = Path("models") / "model_metrics.json"
        if metrics_file.exists():
            import json
            with open(metrics_file, "r") as f:
                self._model_metrics = json.load(f)
            logger.info("Loaded model metrics")
        else:
            # Generate placeholder metrics indicating baseline-only mode
            self._model_metrics = {
                "models": [
                    {
                        "model_name": "Baseline (Schedule + Current Delay)",
                        "model_type": "baseline",
                        "mae_minutes": 0.0,
                        "rmse_minutes": 0.0,
                        "within_5_min_pct": 0.0,
                        "within_10_min_pct": 0.0,
                        "within_15_min_pct": 0.0,
                        "is_selected": True,
                        "trained_at": None,
                        "training_samples": 0,
                        "validation_samples": 0,
                    }
                ],
                "selected_model": "baseline",
                "selection_reason": "No trained ML models found. Using baseline (schedule + current delay). Run the ML training pipeline to train XGBoost/LightGBM models.",
                "note": "Train ML models using: python -m ml.training.train_pipeline"
            }

    def get_model_metrics(self) -> Optional[Dict]:
        """Get model performance metrics."""
        return self._model_metrics


# Singleton instance
eta_service = ETAService()

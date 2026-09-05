"""RailPulse — Central ETA Engine.

Combines Travel-Time, Dwell-Time, and Congestion models with
delay propagation to produce multi-station ETA predictions.

This is the single source of truth for all ETA calculations.
"""

import logging
import math
from typing import Optional, Dict, List
from datetime import datetime, timedelta

from app.prediction.travel_time import TravelTimePredictor
from app.prediction.dwell_time import DwellTimePredictor
from app.prediction.congestion import CongestionPredictor
from app.prediction.delay_propagation import DelayPropagator

logger = logging.getLogger(__name__)


class ETAEngine:
    """Central ETA prediction engine.
    
    Combines all prediction models to generate:
    - Next station ETA
    - Intermediate station ETAs
    - Destination ETA
    - Expected delay at each station
    - Confidence score
    - Expected ETA range
    """

    def __init__(
        self,
        travel_time_model_path: Optional[str] = None,
        dwell_time_model_path: Optional[str] = None,
        congestion_model_path: Optional[str] = None,
    ):
        self.travel_time_predictor = TravelTimePredictor(travel_time_model_path)
        self.dwell_time_predictor = DwellTimePredictor(dwell_time_model_path)
        self.congestion_predictor = CongestionPredictor(congestion_model_path)
        self.delay_propagator = DelayPropagator()
        logger.info("ETA Engine initialized")

    def generate_prediction(
        self,
        train_state: Dict,
        schedule: List[Dict],
        section_stats: List[Dict],
        signal_state: Optional[Dict],
        operational_state: Optional[Dict],
        congestion_state: Optional[Dict],
        weather_data: Optional[Dict],
    ) -> Dict:
        """Generate full ETA prediction for a train.
        
        Args:
            train_state: Current train position/speed/delay
            schedule: Full station schedule for this train
            section_stats: Historical section statistics
            signal_state: Current signal conditions
            operational_state: Current operational conditions
            congestion_state: Current congestion/network state
            weather_data: Current weather features

        Returns:
            Full prediction dict with station ETAs, confidence, range
        """
        train_id = train_state.get("train_id", "unknown")
        current_delay = train_state.get("current_delay_minutes", 0)
        current_speed = train_state.get("current_speed", 60)
        current_idx = train_state.get("current_station_index", 0)

        # Get time features
        now = datetime.now()
        hour_of_day = now.hour
        day_of_week = now.weekday()
        is_weekend = day_of_week >= 5

        # Determine remaining stations
        remaining_schedule = schedule[current_idx + 1:] if current_idx < len(schedule) else []

        if not remaining_schedule:
            return self._empty_prediction(train_id, current_delay)

        # Build section-level features and predictions
        travel_time_predictions = []
        dwell_time_predictions = []
        congestion_predictions = []
        remaining_sections = []
        scheduled_times = []
        confidence_factors = []

        for i, station in enumerate(remaining_schedule):
            # Get section stats
            stats = section_stats[current_idx + i] if (current_idx + i) < len(section_stats) else {}

            # Build feature set for this section
            features = self._build_section_features(
                train_state=train_state,
                station=station,
                stats=stats,
                signal_state=signal_state,
                operational_state=operational_state,
                congestion_state=congestion_state,
                weather_data=weather_data,
                hour_of_day=hour_of_day,
                day_of_week=day_of_week,
                is_weekend=is_weekend,
            )

            # Travel time prediction
            tt_result = self.travel_time_predictor.predict(features)
            travel_time_predictions.append(tt_result["predicted_travel_time_min"])

            # Dwell time prediction
            dt_result = self.dwell_time_predictor.predict(features)
            dwell_time_predictions.append(dt_result["predicted_dwell_time_min"])

            # Congestion prediction
            cg_result = self.congestion_predictor.predict(features)
            congestion_predictions.append(cg_result["predicted_additional_delay_min"])

            # Track confidence factors
            conf_factor = 1.0
            if tt_result["prediction_source"] == "baseline":
                conf_factor *= 0.8
            if weather_data and weather_data.get("data_source") == "FALLBACK":
                conf_factor *= 0.9
            if not signal_state:
                conf_factor *= 0.9
            if not operational_state:
                conf_factor *= 0.95
            confidence_factors.append(conf_factor)

            # Section info for delay propagation
            remaining_sections.append({
                "destination_station_code": station.get("station_code", ""),
                "destination_station_name": station.get("station_name", ""),
                "distance_km": stats.get("distance_km", station.get("section_distance_km", 50)),
                "scheduled_travel_time_min": stats.get("scheduled_travel_time_min",
                    station.get("scheduled_travel_time_min", tt_result["predicted_travel_time_min"])),
            })

            scheduled_times.append({
                "scheduled_arrival": station.get("scheduled_arrival", ""),
                "scheduled_departure": station.get("scheduled_departure", ""),
                "day": station.get("day", 1),
            })

        # Delay propagation
        propagated = self.delay_propagator.propagate(
            current_delay_minutes=current_delay,
            remaining_sections=remaining_sections,
            travel_time_predictions=travel_time_predictions,
            dwell_time_predictions=dwell_time_predictions,
            congestion_predictions=congestion_predictions,
            scheduled_times=scheduled_times,
        )

        # Build station ETAs
        station_etas = []
        # Add completed stations
        for j in range(min(current_idx + 1, len(schedule))):
            s = schedule[j]
            station_etas.append({
                "station_code": s.get("station_code", ""),
                "station_name": s.get("station_name", ""),
                "platform": s.get("platform") or s.get("platform_number"),
                "scheduled_arrival": s.get("scheduled_arrival", ""),
                "scheduled_departure": s.get("scheduled_departure"),
                "predicted_arrival": s.get("scheduled_arrival", ""),
                "predicted_departure": s.get("scheduled_departure"),
                "actual_arrival": s.get("actual_arrival") or s.get("scheduled_arrival"),
                "actual_departure": s.get("actual_departure") or s.get("scheduled_departure"),
                "expected_delay_minutes": 0,
                "predicted_dwell_minutes": s.get("halt_minutes", 2),
                "is_completed": True,
                "is_current": j == current_idx,
                "confidence": 1.0,
            })

        # Add predicted stations
        for i, p in enumerate(propagated):
            conf = confidence_factors[i] if i < len(confidence_factors) else 0.7
            # Decrease confidence for stations further away
            distance_decay = max(0.5, 1.0 - (i * 0.03))
            station_conf = round(min(0.99, conf * distance_decay), 2)
            sched_idx = current_idx + 1 + i
            orig_stop = schedule[sched_idx] if sched_idx < len(schedule) else {}

            station_etas.append({
                "station_code": p["station_code"],
                "station_name": p["station_name"],
                "platform": orig_stop.get("platform") or orig_stop.get("platform_number") or p.get("platform"),
                "scheduled_arrival": p["scheduled_arrival"],
                "scheduled_departure": orig_stop.get("scheduled_departure") or p.get("scheduled_departure"),
                "predicted_arrival": p["predicted_arrival"],
                "predicted_departure": p.get("predicted_departure"),
                "expected_delay_minutes": p["expected_delay_minutes"],
                "predicted_dwell_minutes": p["predicted_dwell_time_min"],
                "is_completed": False,
                "is_current": False,
                "confidence": station_conf,
            })

        # Overall confidence
        if confidence_factors:
            overall_confidence = round(sum(confidence_factors) / len(confidence_factors) * 0.95, 2)
        else:
            overall_confidence = 0.5

        # Next station
        next_station = propagated[0] if propagated else {}
        destination = propagated[-1] if propagated else {}

        # ETA range
        dest_delay = destination.get("expected_delay_minutes", current_delay)
        uncertainty = max(2, abs(dest_delay) * 0.15 + (1 - overall_confidence) * 10)
        dest_eta = destination.get("predicted_arrival", "")
        eta_range = self._calculate_eta_range(dest_eta, uncertainty, destination.get("scheduled_arrival", ""),
                                               scheduled_times[-1] if scheduled_times else {})

        # Build explanation factors
        factors = self._build_explanation_factors(
            current_delay, signal_state, congestion_state, weather_data, operational_state
        )

        return {
            "train_id": train_id,
            "current_delay_minutes": current_delay,
            "next_station": next_station.get("station_name", ""),
            "next_station_code": next_station.get("station_code", ""),
            "next_station_eta": next_station.get("predicted_arrival", ""),
            "next_station_expected_delay": next_station.get("expected_delay_minutes", current_delay),
            "destination": destination.get("station_name", ""),
            "destination_eta": destination.get("predicted_arrival", ""),
            "expected_destination_delay_minutes": dest_delay,
            "confidence": overall_confidence,
            "eta_range": eta_range,
            "station_etas": station_etas,
            "delay_trajectory": [
                {"station": p["station_name"], "expected_delay": p["expected_delay_minutes"]}
                for p in propagated
            ],
            "total_predicted_travel_time_min": round(sum(travel_time_predictions), 1),
            "total_predicted_dwell_time_min": round(sum(dwell_time_predictions), 1),
            "total_congestion_impact_min": round(sum(congestion_predictions), 1),
            "explanation_factors": factors,
            "updated_at": datetime.utcnow().isoformat(),
            "data_source": train_state.get("data_source", "SIMULATED"),
        }

    def _build_section_features(
        self, train_state, station, stats, signal_state, operational_state,
        congestion_state, weather_data, hour_of_day, day_of_week, is_weekend
    ) -> Dict:
        """Build feature dictionary for a section prediction."""
        features = {
            # Distance / schedule
            "distance_km": stats.get("distance_km", station.get("section_distance_km", 50)),
            "historical_avg_travel_time_min": stats.get("mean_travel_time_min", 30),
            "historical_median_travel_time_min": stats.get("median_travel_time_min", 28),
            "historical_travel_time_std": stats.get("travel_time_std", 5),
            "section_avg_speed": stats.get("avg_speed_kmph", 60),

            # Current train
            "current_speed": train_state.get("current_speed", 60),
            "current_delay_minutes": train_state.get("current_delay_minutes", 0),

            # Time
            "hour_of_day": hour_of_day,
            "day_of_week": day_of_week,
            "is_weekend": is_weekend,

            # Dwell
            "scheduled_halt_minutes": station.get("halt_minutes", 2),
            "historical_avg_dwell_min": station.get("historical_avg_dwell_min", 2),
            "station_importance": station.get("station_importance", 0),

            # Train type
            "train_type_encoded": train_state.get("train_type_encoded", 0),
        }

        # Signal features
        if signal_state:
            features.update({
                "signal_speed_factor": signal_state.get("speed_factor", 1.0),
                "signal_waiting_minutes": signal_state.get("waiting_time_minutes", 0),
            })
        else:
            features.update({
                "signal_speed_factor": 1.0,
                "signal_waiting_minutes": 0,
            })

        # Congestion features
        if congestion_state:
            features.update({
                "congestion_score": congestion_state.get("congestion_score", 0.1),
                "section_occupancy": congestion_state.get("section_occupancy", 0.2),
                "trains_ahead": congestion_state.get("trains_ahead", 0),
            })
        else:
            features.update({
                "congestion_score": 0.1,
                "section_occupancy": 0.2,
                "trains_ahead": 0,
            })

        # Operational features
        if operational_state:
            features.update({
                "speed_restriction_active": float(operational_state.get("speed_restriction_active", False)),
                "crossing_wait_minutes": operational_state.get("crossing_wait_minutes", 0),
            })
        else:
            features.update({
                "speed_restriction_active": 0,
                "crossing_wait_minutes": 0,
            })

        # Weather features
        if weather_data:
            features.update({
                "temperature_c": weather_data.get("temperature_c", 30),
                "rainfall_mm": weather_data.get("rainfall_mm", 0),
                "visibility_km": weather_data.get("visibility_km", 10),
                "is_extreme_weather": float(weather_data.get("is_extreme_weather", False)),
            })
        else:
            features.update({
                "temperature_c": 30,
                "rainfall_mm": 0,
                "visibility_km": 10,
                "is_extreme_weather": 0,
            })

        return features

    def _calculate_eta_range(self, eta_str: str, uncertainty_min: float,
                              scheduled_str: str, sched_info: Dict) -> Optional[Dict]:
        """Calculate early/late ETA range."""
        if not eta_str:
            return None
        try:
            parts = eta_str.split(":")
            h, m = int(parts[0]), int(parts[1])
            base = datetime.now().replace(hour=h % 24, minute=m, second=0, microsecond=0)
            early = base - timedelta(minutes=uncertainty_min)
            late = base + timedelta(minutes=uncertainty_min)
            return {
                "early": early.strftime("%H:%M"),
                "late": late.strftime("%H:%M"),
            }
        except (ValueError, IndexError):
            return None

    def _build_explanation_factors(
        self, current_delay, signal_state, congestion_state, weather_data, operational_state
    ) -> List[Dict]:
        """Build data-supported explanation factors for ETA."""
        factors = []

        if current_delay and abs(current_delay) > 1:
            abs_delay = abs(current_delay)
            if abs_delay >= 60:
                hours = int(abs_delay // 60)
                rem = int(round(abs_delay % 60))
                delay_str = f"{hours} hr" if rem == 0 else f"{hours} hr {rem} min"
            else:
                delay_str = f"{abs_delay:.0f} min"

            factors.append({
                "factor": "Current Delay",
                "impact_minutes": round(current_delay * 0.3, 1),
                "description": f"Train currently running {'late' if current_delay > 0 else 'early'} by {delay_str}",
            })

        if signal_state and signal_state.get("signal_aspect") != "GREEN":
            waiting = signal_state.get("waiting_time_minutes", 0)
            factors.append({
                "factor": "Signal Conditions",
                "impact_minutes": round(waiting * 0.8, 1),
                "description": f"Signal: {signal_state.get('signal_aspect', 'Unknown')} — {signal_state.get('signal_description', '')}",
            })

        if congestion_state and congestion_state.get("congestion_score", 0) > 0.3:
            impact = congestion_state.get("estimated_additional_delay_min", 0)
            factors.append({
                "factor": "Downstream Traffic",
                "impact_minutes": round(impact, 1),
                "description": f"Congestion level: {congestion_state.get('congestion_level', 'Unknown')} — {congestion_state.get('trains_ahead', 0)} trains ahead",
            })

        if weather_data and weather_data.get("is_extreme_weather"):
            factors.append({
                "factor": "Weather",
                "impact_minutes": round(weather_data.get("rainfall_mm", 0) * 0.1 + (10 - weather_data.get("visibility_km", 10)) * 0.5, 1),
                "description": f"Adverse weather: {weather_data.get('weather_condition', 'Unknown')}",
            })

        if operational_state and operational_state.get("speed_restriction_active"):
            factors.append({
                "factor": "Speed Restriction",
                "impact_minutes": round(operational_state.get("crossing_wait_minutes", 0), 1),
                "description": f"Speed restriction: {operational_state.get('speed_restriction_kmph', 'N/A')} km/h",
            })

        return factors

    def _empty_prediction(self, train_id: str, current_delay: float) -> Dict:
        """Return empty prediction when no remaining route."""
        return {
            "train_id": train_id,
            "current_delay_minutes": current_delay,
            "next_station": None,
            "next_station_code": None,
            "next_station_eta": None,
            "destination": None,
            "destination_eta": None,
            "expected_destination_delay_minutes": current_delay,
            "confidence": 0.5,
            "eta_range": None,
            "station_etas": [],
            "delay_trajectory": [],
            "explanation_factors": [],
            "updated_at": datetime.utcnow().isoformat(),
            "data_source": "SIMULATED",
        }

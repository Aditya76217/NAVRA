"""RailPulse — Dwell-Time Prediction Model.

Predicts how long a train will remain at an upcoming station.
"""

import logging
from typing import Optional, Dict
from pathlib import Path

logger = logging.getLogger(__name__)


class DwellTimePredictor:
    """Predicts station dwell time using trained ML model."""

    def __init__(self, model_path: Optional[str] = None):
        self.model = None
        self.model_type = "baseline"
        self.feature_names = [
            "scheduled_halt_minutes",
            "historical_avg_dwell_min",
            "current_delay_minutes",
            "station_importance",
            "hour_of_day",
            "day_of_week",
            "is_weekend",
            "congestion_score",
            "signal_speed_factor",
            "temperature_c",
            "rainfall_mm",
            "train_type_encoded",
        ]

        if model_path and Path(model_path).exists():
            try:
                import joblib
                self.model = joblib.load(model_path)
                self.model_type = "ml"
                logger.info(f"Loaded dwell-time model from {model_path}")
            except Exception as e:
                logger.warning(f"Failed to load dwell-time model: {e}")

    def predict(self, features: Dict) -> Dict:
        """Predict dwell time at a station."""
        if self.model is not None:
            try:
                import numpy as np
                feature_vector = self._build_feature_vector(features)
                prediction = float(self.model.predict(feature_vector.reshape(1, -1))[0])
                prediction = max(0.5, prediction)
                return {
                    "predicted_dwell_time_min": round(prediction, 2),
                    "prediction_source": "ml",
                }
            except Exception as e:
                logger.warning(f"ML dwell prediction failed: {e}")

        return self._baseline_predict(features)

    def _build_feature_vector(self, features: Dict):
        import numpy as np
        vector = []
        for name in self.feature_names:
            val = features.get(name, 0.0)
            if val is None:
                val = 0.0
            if isinstance(val, bool):
                val = float(val)
            vector.append(float(val))
        return np.array(vector)

    def _baseline_predict(self, features: Dict) -> Dict:
        """Baseline: use scheduled halt or default 2 minutes."""
        scheduled = features.get("scheduled_halt_minutes")
        if scheduled and scheduled > 0:
            delay = features.get("current_delay_minutes", 0)
            if delay > 30:
                adjustment = -0.5
            elif delay > 0:
                adjustment = 0
            else:
                adjustment = 0
            predicted = max(0.5, scheduled + adjustment)
        else:
            predicted = 2.0

        return {
            "predicted_dwell_time_min": round(predicted, 2),
            "prediction_source": "baseline",
        }

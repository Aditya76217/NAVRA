"""RailPulse — Congestion Prediction Model.

Predicts the effect of current network traffic conditions on future train running.
"""

import logging
from typing import Optional, Dict
from pathlib import Path

logger = logging.getLogger(__name__)


class CongestionPredictor:
    """Predicts additional delay from network congestion."""

    def __init__(self, model_path: Optional[str] = None):
        self.model = None
        self.model_type = "baseline"
        self.feature_names = [
            "congestion_score",
            "section_occupancy",
            "trains_ahead",
            "signal_speed_factor",
            "signal_waiting_minutes",
            "current_delay_minutes",
            "speed_restriction_active",
            "crossing_wait_minutes",
            "hour_of_day",
            "day_of_week",
            "is_weekend",
            "rainfall_mm",
            "visibility_km",
        ]

        if model_path and Path(model_path).exists():
            try:
                import joblib
                self.model = joblib.load(model_path)
                self.model_type = "ml"
                logger.info(f"Loaded congestion model from {model_path}")
            except Exception as e:
                logger.warning(f"Failed to load congestion model: {e}")

    def predict(self, features: Dict) -> Dict:
        """Predict additional delay from congestion."""
        if self.model is not None:
            try:
                import numpy as np
                feature_vector = self._build_feature_vector(features)
                prediction = float(self.model.predict(feature_vector.reshape(1, -1))[0])
                prediction = max(0, prediction)
                return {
                    "predicted_additional_delay_min": round(prediction, 2),
                    "prediction_source": "ml",
                }
            except Exception as e:
                logger.warning(f"ML congestion prediction failed: {e}")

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
        """Baseline: estimate from congestion score and signal state."""
        congestion = features.get("congestion_score", 0.1)
        signal_waiting = features.get("signal_waiting_minutes", 0)
        crossing_wait = features.get("crossing_wait_minutes", 0)

        additional = congestion * 5 + signal_waiting * 0.8 + crossing_wait * 0.5

        return {
            "predicted_additional_delay_min": round(max(0, additional), 2),
            "prediction_source": "baseline",
        }

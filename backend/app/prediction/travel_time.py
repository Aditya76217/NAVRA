"""RailPulse — Travel-Time Prediction Model.

Predicts how long a train will take through an upcoming railway section.
Inputs combine historical-derived knowledge + current-time conditions.
"""

import logging
from typing import Optional, Dict
from pathlib import Path

logger = logging.getLogger(__name__)


class TravelTimePredictor:
    """Predicts section travel time using trained ML model."""

    def __init__(self, model_path: Optional[str] = None):
        self.model = None
        self.model_type = "baseline"
        self.feature_names = [
            "distance_km",
            "historical_avg_travel_time_min",
            "historical_median_travel_time_min",
            "historical_travel_time_std",
            "current_speed",
            "current_delay_minutes",
            "hour_of_day",
            "day_of_week",
            "is_weekend",
            "signal_speed_factor",
            "signal_waiting_minutes",
            "congestion_score",
            "speed_restriction_active",
            "temperature_c",
            "rainfall_mm",
            "visibility_km",
            "is_extreme_weather",
            "train_type_encoded",
            "section_avg_speed",
        ]

        if model_path and Path(model_path).exists():
            try:
                import joblib
                self.model = joblib.load(model_path)
                self.model_type = "ml"
                logger.info(f"Loaded travel-time model from {model_path}")
            except Exception as e:
                logger.warning(f"Failed to load travel-time model: {e}")

    def predict(self, features: Dict) -> Dict:
        """Predict travel time for a section.
        
        Returns:
            predicted_travel_time_min: Predicted travel time in minutes
            prediction_source: 'ml' or 'baseline'
        """
        if self.model is not None:
            try:
                import numpy as np
                feature_vector = self._build_feature_vector(features)
                prediction = float(self.model.predict(feature_vector.reshape(1, -1))[0])
                prediction = max(0.5, prediction)  # Never predict negative travel time
                return {
                    "predicted_travel_time_min": round(prediction, 2),
                    "prediction_source": "ml",
                }
            except Exception as e:
                logger.warning(f"ML prediction failed, falling back to baseline: {e}")

        # Baseline: use historical average or distance-based estimate
        return self._baseline_predict(features)

    def _build_feature_vector(self, features: Dict):
        """Build feature vector from feature dict."""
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
        """Baseline prediction: historical average or distance/speed estimate."""
        hist_avg = features.get("historical_avg_travel_time_min")
        if hist_avg and hist_avg > 0:
            delay = features.get("current_delay_minutes", 0)
            adjustment = delay * 0.1
            predicted = hist_avg + adjustment
        else:
            distance = features.get("distance_km", 50)
            speed = features.get("current_speed", 60)
            if speed < 5:
                speed = 60
            predicted = (distance / speed) * 60

        return {
            "predicted_travel_time_min": round(max(0.5, predicted), 2),
            "prediction_source": "baseline",
        }

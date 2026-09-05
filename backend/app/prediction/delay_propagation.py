"""RailPulse — Delay Propagation Engine.

Propagates current delay across remaining route sections,
calculating how delay evolves station by station.

Does NOT assume current delay = future delay.
"""

import logging
from typing import List, Dict
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


class DelayPropagator:
    """Propagates delay across remaining route using model predictions."""

    def propagate(
        self,
        current_delay_minutes: float,
        remaining_sections: List[Dict],
        travel_time_predictions: List[float],
        dwell_time_predictions: List[float],
        congestion_predictions: List[float],
        scheduled_times: List[Dict],
    ) -> List[Dict]:
        """
        Calculate delay at each upcoming station.

        Args:
            current_delay_minutes: Current delay at the train's position
            remaining_sections: List of section dicts (with scheduled travel times)
            travel_time_predictions: Predicted travel time for each section (minutes)
            dwell_time_predictions: Predicted dwell time at each station (minutes)
            congestion_predictions: Predicted additional delay per section (minutes)
            scheduled_times: List of dicts with scheduled_arrival, scheduled_departure

        Returns:
            List of dicts with station, predicted_arrival, expected_delay, etc.
        """
        propagated = []
        cumulative_delay = current_delay_minutes

        for i, section in enumerate(remaining_sections):
            scheduled_travel = section.get("scheduled_travel_time_min", 0)
            predicted_travel = travel_time_predictions[i] if i < len(travel_time_predictions) else scheduled_travel
            predicted_dwell = dwell_time_predictions[i] if i < len(dwell_time_predictions) else 2.0
            predicted_congestion = congestion_predictions[i] if i < len(congestion_predictions) else 0.0

            # Calculate how delay changes through this section
            travel_diff = predicted_travel - scheduled_travel if scheduled_travel > 0 else 0
            delay_change = travel_diff + predicted_congestion

            # Recovery: trains may make up some time
            # If train is delayed and predicted travel is less than scheduled, some recovery occurs
            if cumulative_delay > 0 and travel_diff < 0:
                recovery = min(abs(travel_diff) * 0.5, cumulative_delay * 0.1)
                cumulative_delay -= recovery

            cumulative_delay += delay_change
            cumulative_delay = round(max(-5, cumulative_delay), 1)  # Allow up to 5 min early

            # Calculate predicted arrival
            sched = scheduled_times[i] if i < len(scheduled_times) else {}
            scheduled_arrival_str = sched.get("scheduled_arrival", "")

            predicted_arrival_str = ""
            if scheduled_arrival_str:
                try:
                    # Parse HH:MM format
                    parts = scheduled_arrival_str.replace(".", ":").split(":")
                    h, m = int(parts[0]), int(parts[1]) if len(parts) > 1 else 0
                    base = datetime.now().replace(hour=h % 24, minute=m, second=0, microsecond=0)
                    day_offset = sched.get("day", 1) - 1
                    base += timedelta(days=day_offset)
                    predicted = base + timedelta(minutes=cumulative_delay)
                    predicted_arrival_str = predicted.strftime("%H:%M")
                except (ValueError, IndexError):
                    predicted_arrival_str = scheduled_arrival_str

            propagated.append({
                "station_code": section.get("destination_station_code", ""),
                "station_name": section.get("destination_station_name", ""),
                "scheduled_arrival": scheduled_arrival_str,
                "predicted_arrival": predicted_arrival_str,
                "expected_delay_minutes": cumulative_delay,
                "predicted_travel_time_min": round(predicted_travel, 2),
                "predicted_dwell_time_min": round(predicted_dwell, 2),
                "congestion_impact_min": round(predicted_congestion, 2),
                "delay_change_min": round(delay_change, 2),
            })

        return propagated

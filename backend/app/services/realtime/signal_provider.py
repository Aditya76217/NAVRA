"""RailPulse — Simulated signal condition provider.

Simulates current signal aspects and states for the prototype.
In production, this would be replaced by an authorized railway signalling feed.

DEMO / SIMULATED DATA
"""

import random
import logging
from typing import Optional, Dict, List
from abc import ABC, abstractmethod
from datetime import datetime

logger = logging.getLogger(__name__)


# Signal aspects (Indian Railways color-light signalling)
SIGNAL_ASPECTS = [
    {"aspect": "GREEN", "description": "Clear / Proceed", "speed_factor": 1.0},
    {"aspect": "DOUBLE_YELLOW", "description": "Caution - be prepared to stop at next signal", "speed_factor": 0.7},
    {"aspect": "YELLOW", "description": "Attention - stop at next signal", "speed_factor": 0.5},
    {"aspect": "RED", "description": "Stop", "speed_factor": 0.0},
]


class SignalProviderBase(ABC):
    """Abstract interface for signal data providers."""

    @abstractmethod
    def get_signal_state(self, train_id: str, section_id: str = None) -> Optional[Dict]:
        pass

    @abstractmethod
    def get_all_signal_states(self) -> Dict[str, Dict]:
        pass


class SimulatedSignalProvider(SignalProviderBase):
    """Simulated signal data provider for development/demo."""

    def __init__(self):
        self._signal_states: Dict[str, Dict] = {}

    def initialize_signals(self, train_ids: List[str]):
        """Initialize signal states for active trains."""
        for tid in train_ids:
            # Weight toward GREEN (normal operation)
            aspect_idx = random.choices([0, 1, 2, 3], weights=[0.6, 0.2, 0.15, 0.05])[0]
            aspect = SIGNAL_ASPECTS[aspect_idx]

            waiting_time = 0.0
            if aspect["aspect"] in ("RED", "YELLOW"):
                waiting_time = round(random.uniform(1, 15), 1)

            self._signal_states[tid] = {
                "train_id": tid,
                "signal_aspect": aspect["aspect"],
                "signal_description": aspect["description"],
                "speed_factor": aspect["speed_factor"],
                "waiting_time_minutes": waiting_time,
                "preceding_train_ahead": random.random() < 0.3,
                "preceding_train_distance_km": round(random.uniform(2, 30), 1) if random.random() < 0.3 else None,
                "last_state_change": datetime.utcnow().isoformat(),
                "data_source": "SIMULATED",
            }

        logger.info(f"Initialized simulated signal states for {len(train_ids)} trains")

    def get_signal_state(self, train_id: str, section_id: str = None) -> Optional[Dict]:
        return self._signal_states.get(train_id)

    def get_all_signal_states(self) -> Dict[str, Dict]:
        return self._signal_states.copy()

    def update_signal_state(self, train_id: str, aspect: str, waiting_time: float = 0.0):
        """Manually update a signal state (for simulation controls)."""
        aspect_data = next((a for a in SIGNAL_ASPECTS if a["aspect"] == aspect), SIGNAL_ASPECTS[0])

        if train_id in self._signal_states:
            self._signal_states[train_id].update({
                "signal_aspect": aspect_data["aspect"],
                "signal_description": aspect_data["description"],
                "speed_factor": aspect_data["speed_factor"],
                "waiting_time_minutes": waiting_time,
                "last_state_change": datetime.utcnow().isoformat(),
            })
            logger.info(f"Updated signal for train {train_id}: {aspect}")
        else:
            self._signal_states[train_id] = {
                "train_id": train_id,
                "signal_aspect": aspect_data["aspect"],
                "signal_description": aspect_data["description"],
                "speed_factor": aspect_data["speed_factor"],
                "waiting_time_minutes": waiting_time,
                "preceding_train_ahead": False,
                "preceding_train_distance_km": None,
                "last_state_change": datetime.utcnow().isoformat(),
                "data_source": "SIMULATED",
            }

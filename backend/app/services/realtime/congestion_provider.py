"""RailPulse — Simulated congestion/network traffic provider.

Simulates current section occupancy and congestion conditions.
In production, this would come from authorized railway network monitoring.

DEMO / SIMULATED DATA
"""

import random
import logging
from typing import Optional, Dict, List
from abc import ABC, abstractmethod
from datetime import datetime

logger = logging.getLogger(__name__)


class CongestionProviderBase(ABC):
    """Abstract interface for congestion data providers."""

    @abstractmethod
    def get_congestion_state(self, train_id: str, section_id: str = None) -> Optional[Dict]:
        pass


class SimulatedCongestionProvider(CongestionProviderBase):
    """Simulated congestion data provider for development/demo."""

    def __init__(self):
        self._congestion_states: Dict[str, Dict] = {}

    def initialize(self, train_ids: List[str]):
        """Initialize congestion conditions for trains."""
        for tid in train_ids:
            congestion_level = random.choices(
                ["LOW", "MODERATE", "HIGH", "SEVERE"],
                weights=[0.5, 0.3, 0.15, 0.05]
            )[0]

            trains_ahead = 0
            if congestion_level == "MODERATE":
                trains_ahead = random.randint(1, 2)
            elif congestion_level == "HIGH":
                trains_ahead = random.randint(2, 4)
            elif congestion_level == "SEVERE":
                trains_ahead = random.randint(3, 6)

            self._congestion_states[tid] = {
                "train_id": tid,
                "congestion_level": congestion_level,
                "congestion_score": {"LOW": 0.1, "MODERATE": 0.4, "HIGH": 0.7, "SEVERE": 0.95}[congestion_level],
                "section_occupancy": round(random.uniform(0.1, 0.9), 2),
                "trains_ahead": trains_ahead,
                "estimated_additional_delay_min": round(random.uniform(0, 5) * {"LOW": 0.2, "MODERATE": 1, "HIGH": 2, "SEVERE": 4}[congestion_level], 1),
                "last_updated": datetime.utcnow().isoformat(),
                "data_source": "SIMULATED",
            }

        logger.info(f"Initialized congestion states for {len(train_ids)} trains")

    def get_congestion_state(self, train_id: str, section_id: str = None) -> Optional[Dict]:
        return self._congestion_states.get(train_id)

    def update_congestion_state(self, train_id: str, updates: Dict):
        """Manually update congestion conditions."""
        if train_id in self._congestion_states:
            self._congestion_states[train_id].update(updates)
            self._congestion_states[train_id]["last_updated"] = datetime.utcnow().isoformat()

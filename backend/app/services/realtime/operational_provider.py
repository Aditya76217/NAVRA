"""RailPulse — Simulated operational condition provider.

Simulates current operational conditions (speed restrictions, route availability, etc.)
In production, this would come from an authorized railway operations feed.

DEMO / SIMULATED DATA
"""

import random
import logging
from typing import Optional, Dict, List
from abc import ABC, abstractmethod
from datetime import datetime

logger = logging.getLogger(__name__)


class OperationalProviderBase(ABC):
    """Abstract interface for operational data providers."""

    @abstractmethod
    def get_operational_state(self, train_id: str) -> Optional[Dict]:
        pass


class SimulatedOperationalProvider(OperationalProviderBase):
    """Simulated operational data provider for development/demo."""

    def __init__(self):
        self._operational_states: Dict[str, Dict] = {}

    def initialize(self, train_ids: List[str]):
        """Initialize operational conditions for trains."""
        for tid in train_ids:
            has_speed_restriction = random.random() < 0.15
            has_crossing = random.random() < 0.1

            self._operational_states[tid] = {
                "train_id": tid,
                "speed_restriction_active": has_speed_restriction,
                "speed_restriction_kmph": round(random.uniform(20, 60), 0) if has_speed_restriction else None,
                "route_available": True,
                "crossing_precedence": has_crossing,
                "crossing_wait_minutes": round(random.uniform(2, 20), 1) if has_crossing else 0.0,
                "maintenance_block": random.random() < 0.05,
                "last_updated": datetime.utcnow().isoformat(),
                "data_source": "SIMULATED",
            }

        logger.info(f"Initialized operational states for {len(train_ids)} trains")

    def get_operational_state(self, train_id: str) -> Optional[Dict]:
        return self._operational_states.get(train_id)

    def update_operational_state(self, train_id: str, updates: Dict):
        """Manually update operational conditions."""
        if train_id in self._operational_states:
            self._operational_states[train_id].update(updates)
            self._operational_states[train_id]["last_updated"] = datetime.utcnow().isoformat()

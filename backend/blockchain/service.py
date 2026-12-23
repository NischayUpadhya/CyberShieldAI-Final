
"""
CyberShield AI - Blockchain Service

Provides a shared, thread-safe interface for recording
and retrieving cybersecurity events.
"""

from threading import RLock

from .blockchain import Blockchain
from .event import SecurityEvent


class BlockchainService:

    def __init__(self):
        self.blockchain = Blockchain()
        self._lock = RLock()


    def record_event(self, event):
        """Record an event once, preventing duplicate live-flow records."""
        with self._lock:
            # Check whether this live flow was already recorded.
            if event.flow_id:
                existing_chain = self.blockchain.get_chain()

                for block in existing_chain:
                    existing_event = block.get("event", {})

                    if (
                        existing_event.get("flow_id") == event.flow_id
                        and existing_event.get("event_origin") == "live_monitor"
                    ):
                        return block

            # Record the event if it has not already been stored.
            block = self.blockchain.add_security_event(event)
            return block.to_dict()


    def get_records(self):
        """Return all blockchain records."""
        with self._lock:
            return self.blockchain.get_chain()

    def verify_chain(self):
        """Verify blockchain integrity."""
        with self._lock:
            return self.blockchain.is_chain_valid()

    def get_status(self):
        """Return blockchain status."""
        return {
            "status": "Operational",
            "network": "CyberShield Private Chain",
            "consensus": "Single-Node Private Chain",
            "integrity": self.verify_chain()
        }


# One shared service instance for the application.
blockchain_service = BlockchainService()

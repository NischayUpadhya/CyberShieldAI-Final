
"""
CyberShield AI - Blockchain Security Event

Defines the standard security event stored on the blockchain.
"""

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Optional


@dataclass
class SecurityEvent:
    attack_type: str
    source_ip: str
    severity: str
    xgboost_confidence: float
    ppo_action: Optional[str] = None

    timestamp: str = ""

    # Optional live-flow metadata.
    flow_id: Optional[str] = None
    event_origin: Optional[str] = None
    destination_ip: Optional[str] = None
    source_port: Optional[int] = None
    destination_port: Optional[int] = None
    protocol: Optional[str] = None
    packets: Optional[int] = None
    bytes: Optional[int] = None
    duration_seconds: Optional[float] = None

    def __post_init__(self):
        if not self.timestamp:
            self.timestamp = datetime.now(
                timezone.utc
            ).isoformat()

    def to_dict(self) -> dict:
        event = {
            "attack_type": self.attack_type,
            "source_ip": self.source_ip,
            "severity": self.severity,
            "xgboost_confidence": self.xgboost_confidence,
            "ppo_action": self.ppo_action,
            "timestamp": self.timestamp,
        }

        # Preserve the existing event format when optional
        # live-flow metadata has not been supplied.
        optional_fields = {
            "flow_id": self.flow_id,
            "event_origin": self.event_origin,
            "destination_ip": self.destination_ip,
            "source_port": self.source_port,
            "destination_port": self.destination_port,
            "protocol": self.protocol,
            "packets": self.packets,
            "bytes": self.bytes,
            "duration_seconds": self.duration_seconds,
        }

        event.update({
            key: value
            for key, value in optional_fields.items()
            if value is not None
        })

        return event

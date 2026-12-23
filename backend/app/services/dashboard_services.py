import json
import logging
import math
from collections import Counter
from datetime import datetime
from pathlib import Path

from blockchain.blockchain import Blockchain

logger = logging.getLogger(__name__)


LEDGER_PATH = (
    Path(__file__).resolve().parents[2]
    / "blockchain"
    / "data"
    / "blockchain.json"
)

CONFIG_PATH = (
    Path(__file__).resolve().parents[2]
    / "ai"
    / "models"
    / "model_config.json"
)

EXCLUDED_ATTACK_TYPES = {"benign", "audit_test_event_phase_4"}


def get_verified_ai_accuracy() -> tuple[float | None, str]:
    """Retrieve verified AI test accuracy from model_config.json.

    Returns (float_value, formatted_string).
    Never fabricates accuracy from unlabelled blockchain events.
    """
    if not CONFIG_PATH.is_file():
        return None, "N/A"

    try:
        with open(CONFIG_PATH, "r", encoding="utf-8") as file:
            config = json.load(file)
            test_acc = config.get("test_accuracy")
            # Reject booleans (bool subclasses int in Python), non-numeric types,
            # non-finite floats (NaN, Inf), and values outside [0.0, 1.0].
            if (
                test_acc is not None
                and not isinstance(test_acc, bool)
                and isinstance(test_acc, (int, float))
                and math.isfinite(float(test_acc))
                and 0.0 <= float(test_acc) <= 1.0
            ):
                acc_pct = round(float(test_acc) * 100, 2)
                return acc_pct, f"{acc_pct}%"
    except Exception as err:
        logger.warning(
            "Failed to load or parse model configuration for AI accuracy: %s",
            err,
        )

    return None, "N/A"


def _format_day(iso_date: str) -> str:
    """Format YYYY-MM-DD into a human-readable day label (e.g. 'Oct 06')."""
    try:
        dt = datetime.strptime(iso_date, "%Y-%m-%d")
        return dt.strftime("%b %d")
    except Exception:
        return iso_date


def _format_timestamp(raw_timestamp: str) -> str:
    """Format ISO timestamp into clean YYYY-MM-DD HH:MM format."""
    if not raw_timestamp:
        return "-"
    try:
        dt = datetime.fromisoformat(raw_timestamp.replace("Z", "+00:00"))
        return dt.strftime("%Y-%m-%d %H:%M")
    except Exception:
        return str(raw_timestamp)[:19].replace("T", " ")


def get_dashboard_data() -> dict:
    """Calculate dashboard metrics dynamically from the blockchain ledger.

    Strict read-only safety:
    - Never creates or initializes a missing ledger.
    - Never appends or modifies ledger events.
    - Excludes 'Benign' and 'AUDIT_TEST_EVENT_PHASE_4' from genuine attack metrics.
    - Does not invent active threat counts or blockchain-based accuracy.
    """
    # 1. Strict read-only verification: ledger file MUST already exist.
    if not LEDGER_PATH.is_file() or LEDGER_PATH.stat().st_size == 0:
        raise FileNotFoundError(
            f"Blockchain ledger is unavailable or empty at: {LEDGER_PATH}. "
            "Dashboard read will not create or initialize a replacement ledger."
        )

    # 2. Load and verify chain integrity.
    # Passing existing storage_path ensures Blockchain._load_chain only reads.
    try:
        blockchain = Blockchain(storage_path=str(LEDGER_PATH))
    except (RuntimeError, ValueError) as err:
        raise ValueError(
            f"Blockchain ledger integrity verification failed: {err}"
        ) from err

    if not blockchain.is_chain_valid():
        raise ValueError(
            "Blockchain ledger integrity verification failed: hash link or block invalid."
        )

    records = blockchain.get_chain()

    if not records:
        raise ValueError("Blockchain ledger contains no blocks.")

    # 3. Read verified AI benchmark accuracy.
    ai_acc_num, ai_acc_str = get_verified_ai_accuracy()

    # 4. Filter and process blocks (skip Genesis at index 0).
    genuine_attacks: list[dict] = []
    simulated_blocks_count = 0

    for block in records:
        # Skip malformed blocks (must be a dict with an 'index' key)
        if not isinstance(block, dict):
            continue
        if block.get("index") == 0:
            continue

        event = block.get("event")
        # Skip blocks whose event field is not a dict (malformed records)
        if not isinstance(event, dict):
            continue

        attack_type = str(event.get("attack_type", "")).strip()
        ppo_action = str(event.get("ppo_action", "")).strip().upper()

        # Genuine attack events exclude 'Benign' and audit test events
        if attack_type.lower() not in EXCLUDED_ATTACK_TYPES and attack_type != "":
            genuine_attacks.append(block)
            # Count simulated BLOCK decisions only among genuine attack events
            if ppo_action == "BLOCK":
                simulated_blocks_count += 1

    total_attacks_count = len(genuine_attacks)

    # 5. Threat distribution (genuine attacks only).
    # Normalizing attack_type with strip() avoids duplicate categories from whitespace variations.
    threat_counts = Counter(
        str((b.get("event") or {}).get("attack_type") or "").strip() or "Unknown"
        for b in genuine_attacks
    )
    threat_distribution = [
        {"name": name, "value": count}
        for name, count in threat_counts.most_common()
    ]

    # 6. Attack trend aggregated by timestamp date (genuine attacks only).
    date_counts = Counter()
    for block in genuine_attacks:
        event = block.get("event") or {}
        raw_ts = block.get("timestamp") or event.get("timestamp") or ""
        if "T" in str(raw_ts):
            date_key = str(raw_ts).split("T")[0]
            date_counts[date_key] += 1
        elif str(raw_ts).strip():
            date_key = str(raw_ts)[:10]
            date_counts[date_key] += 1

    attack_trend = [
        {"day": _format_day(date_key), "attacks": count}
        for date_key, count in sorted(date_counts.items())
    ]

    # 7. Recent activity (latest genuine security events, reverse order).
    recent_activity = []
    for block in reversed(genuine_attacks):
        event = block.get("event") or {}
        raw_ts = block.get("timestamp") or event.get("timestamp") or ""

        event_origin = str(event.get("event_origin") or "").strip()

        if event_origin == "live_monitor":
            ppo_action = "N/A"
            status = "XGBoost Detected"
        else:
            ppo_action = (
                str(event.get("ppo_action") or "MONITOR")
                .strip()
                .upper()
                or "MONITOR"
            )
            status = ppo_action

        recent_activity.append({
            "id": block.get("index", len(recent_activity) + 1),
            "threat": str(event.get("attack_type") or "Unknown"),
            "severity": str(event.get("severity") or "Low"),
            "source": str(event.get("source_ip") or "-"),
            "ppo_action": ppo_action,
            "status": status,
            "timestamp": _format_timestamp(str(raw_ts)),
        })


    return {
        # Top-level keys for backward compatibility
        "total_attacks": total_attacks_count,
        "active_threats": "N/A",
        "blocked_ips": simulated_blocks_count,
        "ai_accuracy": ai_acc_num if ai_acc_num is not None else None,
        # Structured KPI payload with descriptive metadata
        "kpi": {
            "total_attacks": total_attacks_count,
            "active_threats": "N/A",
            "active_threats_note": "No active threat sessions; ledger stores historical event logs",
            "simulated_blocks": simulated_blocks_count,
            "ai_accuracy": ai_acc_str,
            "ai_accuracy_source": "XGBoost test benchmark recorded in model_config.json",
        },
        "attack_trend": attack_trend,
        "threat_distribution": threat_distribution,
        "recent_activity": recent_activity,
    }

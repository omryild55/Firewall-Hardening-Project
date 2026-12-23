"""Thread-safe structured JSONL audit logger for simulation & evidence events."""

from __future__ import annotations

import json
import threading
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_LOG_FILE = ROOT_DIR / "logs" / "audit-events.jsonl"


class AuditLogger:
    def __init__(self, log_path: Path | None = None, max_memory: int = 200):
        self.log_path = log_path or DEFAULT_LOG_FILE
        self._lock = threading.Lock()
        self._events: deque[dict[str, Any]] = deque(maxlen=max_memory)
        self.log_path.parent.mkdir(parents=True, exist_ok=True)

    def record(self, event_type: str, summary: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        entry = {
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "type": event_type,
            "summary": summary,
            "details": payload or {},
        }
        with self._lock:
            self._events.append(entry)
            try:
                with open(self.log_path, "a", encoding="utf-8") as fh:
                    fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
            except OSError:
                pass
        return entry

    def get_recent(self, limit: int = 50) -> list[dict[str, Any]]:
        with self._lock:
            items = list(self._events)[-limit:]
        return list(reversed(items))

    def export_report(self) -> dict[str, Any]:
        with self._lock:
            items = list(self._events)
        return {
            "exported_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "event_count": len(items),
            "events": items,
        }

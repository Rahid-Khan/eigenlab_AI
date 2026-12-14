"""Centralized in-memory calculation-record store.

Every API computation creates exactly one record. The same record is returned
to the frontend and used to describe verification, explanation, visualization,
report and presentation outputs, preventing divergent copies of a result.
"""
from __future__ import annotations
from datetime import datetime, timezone
from threading import Lock
from typing import Any
from uuid import uuid4
from app.schemas.calculation import CalculationRecord

_records: dict[str, CalculationRecord] = {}
_lock = Lock()

def create_record(calculation_type: str, input_data: dict[str, Any], result: dict[str, Any],
                  verification: dict[str, Any], explanation: list[str], outputs: list[str]) -> CalculationRecord:
    record = CalculationRecord(
        id=str(uuid4()), calculation_type=calculation_type,
        created_at=datetime.now(timezone.utc).isoformat(),
        input=input_data, result=result, verification=verification,
        explanation=explanation, outputs=outputs,
    )
    with _lock:
        _records[record.id] = record
    return record

def get_record(record_id: str) -> CalculationRecord | None:
    with _lock:
        return _records.get(record_id)

def list_records() -> list[CalculationRecord]:
    with _lock:
        return list(_records.values())

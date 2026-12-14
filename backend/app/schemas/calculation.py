from typing import Any
from pydantic import BaseModel

class CalculationRecord(BaseModel):
    """One centralized record shared by UI, graphs, explanations and exports."""
    id: str
    calculation_type: str
    created_at: str
    input: dict[str, Any]
    result: dict[str, Any]
    verification: dict[str, Any]
    explanation: list[str]
    outputs: list[str]

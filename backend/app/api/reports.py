from fastapi import APIRouter, HTTPException
from app.services.calculation_record import get_record, list_records
from app.services.explanation_engine import explain_record
router = APIRouter(tags=["reports"])
@router.get("/calculations")
def calculations():
    return {"calculations": [r.model_dump() for r in list_records()]}
@router.get("/calculations/{record_id}")
def calculation(record_id: str):
    record = get_record(record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Calculation record not found in this local session.")
    return record.model_dump()

@router.get("/calculations/{record_id}/explanation")
def explanation(record_id: str, level: str = "academic"):
    record = get_record(record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Calculation record not found in this local session.")
    try:
        return explain_record(record, level)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

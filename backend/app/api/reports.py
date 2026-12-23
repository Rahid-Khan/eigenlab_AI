from fastapi import APIRouter, HTTPException, Query, Response
from app.services.calculation_record import get_record, list_records
from app.services.dataset_service import vibration_sample_text
from app.services.explanation_engine import explain_record
from eigenpca import analyze_pca, parse_matrix_text
from eigenpca.export import pca_report_markdown

router = APIRouter(tags=["reports"])


@router.get("/reports/vibration.md", response_class=Response)
def vibration_report(k: int = Query(1, ge=1, le=2)):
    data, _ = parse_matrix_text(vibration_sample_text())
    result = analyze_pca(data, k=k)
    report = pca_report_markdown(result, ["Sensor 1", "Sensor 2"], "mm/s")
    return Response(
        report,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="eigenlab-vibration.md"'},
    )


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

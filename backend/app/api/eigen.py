from fastapi import APIRouter
from app.schemas.requests import MatrixRequest
from app.services.computation import compute_eigen
router = APIRouter(tags=["eigen"])
@router.post("/eigen")
def eigen(request: MatrixRequest):
    return compute_eigen(request)

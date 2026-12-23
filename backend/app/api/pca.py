from fastapi import APIRouter
from app.schemas.requests import PCARequest
from app.services.computation import compute_pca
router = APIRouter(tags=["pca"])
@router.post("/pca")
def pca(request: PCARequest):
    return compute_pca(request)


@router.post("/pca/working")
def pca_working(request: PCARequest):
    return compute_pca(request, include_exports=False)

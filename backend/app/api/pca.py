from fastapi import APIRouter, Depends
from app.core.interactive_limit import interactive_slot
from app.schemas.requests import PCARequest
from app.services.computation import compute_pca
router = APIRouter(tags=["pca"])
@router.post("/pca")
def pca(request: PCARequest):
    return compute_pca(request)


@router.post("/pca/working", dependencies=[Depends(interactive_slot)])
def pca_working(request: PCARequest):
    return compute_pca(request, include_exports=False)

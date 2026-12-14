from fastapi import APIRouter
from app.schemas.requests import TransformRequest
from app.services.computation import compute_transform
router = APIRouter(tags=["matrix"])
@router.post("/transform")
def transform(request: TransformRequest):
    return compute_transform(request)

from app.schemas.requests import MatrixRequest, MatrixToolsRequest
from app.services.computation import compute_matrix_tools, compute_properties

@router.post("/matrix/properties")
def matrix_properties(request: MatrixRequest):
    return compute_properties(request)

@router.post("/matrix/tools")
def tools(request: MatrixToolsRequest):
    return compute_matrix_tools(request)

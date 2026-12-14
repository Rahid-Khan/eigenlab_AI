from fastapi import APIRouter
from app.services.dataset_service import list_datasets
router = APIRouter(tags=["datasets"])
@router.get("/datasets")
def datasets():
    return {"datasets": list_datasets()}

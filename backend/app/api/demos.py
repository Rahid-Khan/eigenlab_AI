from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from app.services.demo_service import digits_demo, image_demo, iris_ml_demo, vibration_demo

router = APIRouter(tags=["demos"])

class ImageDemoRequest(BaseModel):
    channels: list
    k: int = Field(5, ge=1, le=256)
    mode: str = "grayscale"

@router.get("/demos/vibration")
def vibration(k: int = Query(1, ge=1, le=2)):
    return vibration_demo(k)

@router.post("/demos/image")
def image(request: ImageDemoRequest):
    try:
        return image_demo(request.channels, request.k, request.mode)
    except (ValueError, TypeError, OverflowError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

@router.get("/demos/iris-ml")
def iris_ml():
    return iris_ml_demo()

@router.get("/demos/digits")
def digits(index: int = 0, k: int = 10):
    return digits_demo(index, k)

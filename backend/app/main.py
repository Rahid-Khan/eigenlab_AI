from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from app.api import datasets, demos, eigen, matrix, pca, phase13, reports
from app.core.config import settings

app = FastAPI(title="EigenLab AI API", description=settings.subtitle, version="2.0.0",
              docs_url="/api/docs", openapi_url="/api/openapi.json")
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(CORSMiddleware, allow_origins=list(settings.cors_origins),
                   allow_credentials=False, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "project": settings.project_name, "subtitle": settings.subtitle,
            "group": settings.group, "group_leader": settings.group_leader,
            "course": settings.course, "program": settings.program,
            "architecture": "UI -> Input Controller -> FastAPI -> Validation -> Engines -> Calculation Record -> Verification -> Explanation -> Visualization/Report/Presentation"}

for module in (eigen, pca, matrix, datasets, reports, demos, phase13):
    app.include_router(module.router, prefix="/api")

frontend = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (frontend / "index.html").is_file():
    app.mount("/", StaticFiles(directory=frontend, html=True), name="frontend")

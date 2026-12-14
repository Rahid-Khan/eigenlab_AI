"""Phase 13 documented API: consistent schema, limits, cancellation.

Response schema: {"calculation_id": str|null, "data": {...}}
Structured errors: {"error": {"code": str, "message": str}}
NaN/Infinity are sanitized to null / "Infinity" strings, never invalid JSON.
Complex numbers serialize as {"real": ..., "imaginary": ...}; exact
fractions serialize as strings like "10/3" where exact algebra provides them.
"""
from __future__ import annotations
import asyncio
import base64
import csv
import io
import math
import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
from typing import Any

import numpy as np
import sympy as sp
from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.schemas.requests import MatrixRequest, MatrixToolsRequest, PCARequest
from app.services.computation import (
    compute_eigen, compute_matrix_tools, compute_pca, compute_properties,
)
from app.services.dataset_service import list_datasets
from app.services.demo_service import image_demo
from app.services.report_generator import generate_full_report
from eigenpca import InputError, parse_matrix_text

router = APIRouter(tags=["phase13-api"])

MAX_INPUT_CHARS = int(os.environ.get("EIGENLAB_MAX_INPUT_CHARS", "200000"))
MAX_UPLOAD_BYTES = int(os.environ.get("EIGENLAB_MAX_UPLOAD_BYTES", str(5 * 1024 * 1024)))
COMPUTE_TIMEOUT = float(os.environ.get("EIGENLAB_COMPUTE_TIMEOUT_SECONDS", "30"))

_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="eigenlab-job")
_jobs: dict[str, dict[str, Any]] = {}


def sanitize(value: Any) -> Any:
    if isinstance(value, dict):
        return {key: sanitize(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [sanitize(item) for item in value]
    if isinstance(value, complex):
        return {"real": sanitize(value.real), "imaginary": sanitize(value.imag)}
    if isinstance(value, Fraction):
        return str(value)
    if isinstance(value, float):
        if math.isnan(value):
            return None
        if math.isinf(value):
            return "Infinity" if value > 0 else "-Infinity"
        return value
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return sanitize(float(value))
    return value


def envelope(data: dict) -> dict:
    record = data.get("calculation_record") or {}
    return sanitize({"calculation_id": record.get("id"), "data": data})


def structured_error(status: int, code: str, message: str) -> HTTPException:
    return HTTPException(status_code=status, detail={"error": {"code": code, "message": message}})


def check_size(text: str) -> None:
    if len(text) > MAX_INPUT_CHARS:
        raise structured_error(413, "input_too_large",
                               f"Input exceeds {MAX_INPUT_CHARS} characters.")


async def run_with_timeout(func, *args):
    loop = asyncio.get_running_loop()
    try:
        return await asyncio.wait_for(
            loop.run_in_executor(_executor, func, *args), timeout=COMPUTE_TIMEOUT)
    except asyncio.TimeoutError as exc:
        raise structured_error(408, "computation_timeout",
                               f"Computation exceeded {COMPUTE_TIMEOUT} seconds.") from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise structured_error(422, "computation_error", str(exc)) from exc


class VerifyRequest(BaseModel):
    text: str = Field(..., description="Square matrix text")
    eigenvalue_real: float
    eigenvalue_imaginary: float = 0
    vector: list[float] = Field(..., min_length=1, max_length=500)


class CompareRequest(PCARequest):
    components: list[int] = Field(default=[1, 2, 3], max_length=20)


class ImageRequest(BaseModel):
    channels: list
    k: int = Field(5, ge=1, le=256)
    mode: str = "grayscale"


@router.post("/matrix/analyze", summary="Matrix properties")
async def matrix_analyze(request: MatrixRequest):
    check_size(request.text)
    return envelope(await run_with_timeout(compute_properties, request))


@router.post("/matrix/determinant", summary="Determinant")
async def matrix_determinant(request: MatrixRequest):
    check_size(request.text)
    data = await run_with_timeout(compute_matrix_tools, MatrixToolsRequest(text=request.text))
    operation = data["operations"]["determinant"]
    if not operation["valid"]:
        raise structured_error(422, "invalid_operation", operation["reason"])
    return envelope({"determinant": operation["value"],
                     "calculation_record": data["calculation_record"]})


@router.post("/matrix/rref", summary="Row reduction (RREF)")
async def matrix_rref(request: MatrixRequest):
    check_size(request.text)
    def compute():
        array, fractions = parse_matrix_text(request.text)
        if fractions and all(isinstance(v, Fraction) for row in fractions for v in row):
            exact = sp.Matrix([[sp.Rational(v.numerator, v.denominator) for v in row]
                               for row in fractions])
            rref, pivots = exact.rref()
            return {"rref": [[str(v) for v in row] for row in rref.tolist()],
                    "pivot_columns": list(pivots), "exact": True}
        matrix = sp.Matrix(np.asarray(array, dtype=float).tolist())
        rref, pivots = matrix.rref()
        return {"rref": [[float(v) for v in row] for row in rref.tolist()],
                "pivot_columns": list(pivots), "exact": False}
    try:
        return envelope(await run_with_timeout(compute))
    except HTTPException:
        raise
    except Exception as exc:
        raise structured_error(422, "rref_error", str(exc)) from exc


@router.post("/eigen/solve", summary="Complete eigenanalysis")
async def eigen_solve(request: MatrixRequest):
    check_size(request.text)
    return envelope(await run_with_timeout(compute_eigen, request))


@router.post("/eigen/verify", summary="Eigenpair verification")
async def eigen_verify(request: VerifyRequest):
    check_size(request.text)
    def compute():
        array, _ = parse_matrix_text(request.text)
        vector = np.array(request.vector, dtype=complex)
        if array.shape[0] != array.shape[1] or len(vector) != array.shape[0]:
            raise InputError("Matrix must be square and vector length must match.")
        lam = complex(request.eigenvalue_real, request.eigenvalue_imaginary)
        residual = float(np.linalg.norm(array @ vector - lam * vector))
        scale = float((np.linalg.norm(array) + abs(lam)) * np.linalg.norm(vector)) or 1.0
        return {"eigenvalue": lam, "residual": residual,
                "relative_residual": residual / scale,
                "verified": bool(residual / scale < 1e-9)}
    return envelope(await run_with_timeout(compute))


@router.post("/eigen/diagonalize", summary="Diagonalization A=PDP^-1")
async def eigen_diagonalize(request: MatrixRequest):
    check_size(request.text)
    data = await run_with_timeout(compute_eigen, request)
    return envelope({"diagonalization": data["diagonalization"],
                     "calculation_record": data["calculation_record"]})


@router.post("/pca/analyze", summary="PCA calculation")
async def pca_analyze(request: PCARequest):
    check_size(request.text)
    return envelope(await run_with_timeout(compute_pca, request))


@router.post("/pca/reconstruct", summary="PCA reconstruction")
async def pca_reconstruct(request: PCARequest):
    check_size(request.text)
    data = await run_with_timeout(compute_pca, request)
    return envelope({"reconstruction": data["reconstruction"], "residuals": data["residuals"],
                     "mse": data["mse"], "rmse": data["rmse"], "k": data["k"],
                     "calculation_record": data["calculation_record"]})


@router.post("/pca/compare", summary="Component comparison")
async def pca_compare(request: CompareRequest):
    check_size(request.text)
    def compute():
        rows = []
        for k in request.components:
            clone = PCARequest(**{**request.model_dump(exclude={"components"}), "k": k})
            data = compute_pca(clone)
            rows.append({"k": k, "retained_percent": data["retained_percent"],
                         "mse": data["mse"], "rmse": data["rmse"]})
        return {"comparison": rows}
    return envelope(await run_with_timeout(compute))


@router.post("/images/compress", summary="Image PCA compression")
async def images_compress(request: ImageRequest):
    return envelope(await run_with_timeout(
        image_demo, request.channels, request.k, request.mode))


@router.post("/datasets/upload", summary="Dataset import (CSV/Excel, size-limited)")
async def datasets_upload(file: UploadFile = File(...)):
    name = (file.filename or "").lower()
    if not name.endswith((".csv", ".txt", ".xlsx", ".xls")):
        raise structured_error(415, "unsupported_file_type",
                               "Upload a .csv, .txt, .xlsx or .xls dataset.")
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise structured_error(413, "upload_too_large",
                               f"Upload exceeds {MAX_UPLOAD_BYTES} bytes.")
    try:
        if name.endswith((".xlsx", ".xls")):
            import pandas as pd
            frame = pd.read_excel(io.BytesIO(content), header=None)
            rows = frame.fillna("").astype(str).values.tolist()
            text = "\n".join(", ".join(row) for row in rows)
        else:
            text = content.decode("utf-8", errors="strict")
        array, _ = parse_matrix_text(text)
    except Exception as exc:
        raise structured_error(422, "invalid_dataset", str(exc)) from exc
    return envelope({"filename": file.filename, "rows": int(array.shape[0]),
                     "columns": int(array.shape[1]), "text": text})


@router.get("/examples", summary="Built-in examples with provenance")
async def examples():
    return envelope({"examples": list_datasets()})


@router.post("/reports/pdf", summary="PDF report generation")
async def reports_pdf(request: PCARequest):
    check_size(request.text)
    data = await run_with_timeout(compute_pca, request)
    return envelope({"filename": "eigenlab-report.pdf",
                     "content_base64": data["report_pdf_base64"],
                     "calculation_record": data["calculation_record"]})


@router.post("/reports/pptx", summary="PowerPoint generation")
async def reports_pptx(request: PCARequest):
    check_size(request.text)
    data = await run_with_timeout(compute_pca, request)
    return envelope({"filename": "eigenlab-presentation.pptx",
                     "content_base64": data["presentation_pptx_base64"],
                     "calculation_record": data["calculation_record"]})


@router.post("/reports/csv", summary="CSV export")
async def reports_csv(request: PCARequest):
    check_size(request.text)
    data = await run_with_timeout(compute_pca, request)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["component", "eigenvalue", "explained_percent", "cumulative_percent"])
    for i, value in enumerate(data["eigenvalues"]):
        writer.writerow([f"PC{i+1}", value, data["shares_percent"][i],
                         data["cumulative_percent"][i]])
    return envelope({"filename": "eigenlab-pca.csv", "content": output.getvalue(),
                     "content_base64": base64.b64encode(output.getvalue().encode()).decode(),
                     "calculation_record": data["calculation_record"]})


# --- Expensive-job cancellation ---
@router.post("/jobs/eigen", summary="Start cancellable eigenanalysis job")
async def start_eigen_job(request: MatrixRequest):
    check_size(request.text)
    job_id = uuid.uuid4().hex
    future = _executor.submit(compute_eigen, request)
    _jobs[job_id] = {"future": future, "status": "running"}
    return {"calculation_id": None, "data": {"job_id": job_id, "status": "running"}}


@router.get("/jobs/{job_id}", summary="Job status/result")
async def job_status(job_id: str):
    job = _jobs.get(job_id)
    if job is None:
        raise structured_error(404, "job_not_found", "Job not found.")
    future = job["future"]
    if future.cancelled():
        return {"calculation_id": None, "data": {"job_id": job_id, "status": "cancelled"}}
    if not future.done():
        return {"calculation_id": None, "data": {"job_id": job_id, "status": "running"}}
    try:
        return envelope(future.result())
    except Exception as exc:
        raise structured_error(422, "job_failed", str(exc)) from exc


@router.delete("/jobs/{job_id}", summary="Cancel expensive calculation job")
async def cancel_job(job_id: str):
    job = _jobs.get(job_id)
    if job is None:
        raise structured_error(404, "job_not_found", "Job not found.")
    cancelled = job["future"].cancel()
    job["status"] = "cancelled" if cancelled else "already_running_or_done"
    return {"calculation_id": None,
            "data": {"job_id": job_id, "cancelled": cancelled, "status": job["status"]}}


@router.post("/reports/full", summary="Full 24-section academic report with all exports")
async def reports_full(request: PCARequest):
    check_size(request.text)
    data = await run_with_timeout(compute_pca, request)
    report = await run_with_timeout(generate_full_report, data)
    return envelope(report)

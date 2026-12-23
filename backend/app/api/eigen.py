import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from scipy.linalg import LinAlgError

from app.core.config import MAX_EIGENVECTOR_ORDER, MAX_MATRIX_ORDER, MAX_MATRIX_TEXT_CHARS
from app.core.interactive_limit import interactive_slot
from app.engines.eigen_working import eigen_working
from app.engines.numerical_engine import full_spectrum
from app.schemas.requests import MatrixRequest
from app.services.computation import compute_eigen
from eigenpca.validation import InputError, parse_matrix_text

router = APIRouter(tags=["eigen"])


class SpectrumRequest(BaseModel):
    text: str
    include_vectors: bool = False
    include_working: bool = False


@router.post("/eigen")
def eigen(request: MatrixRequest):
    return compute_eigen(request)


@router.post("/eigenvalues", dependencies=[Depends(interactive_slot)])
def eigenvalues(request: SpectrumRequest):
    if len(request.text) > MAX_MATRIX_TEXT_CHARS:
        raise HTTPException(413, f"Matrix text must be at most {MAX_MATRIX_TEXT_CHARS:,} characters.")
    try:
        matrix, _ = parse_matrix_text(request.text, enforce_classroom_limits=False, max_order=MAX_MATRIX_ORDER)
        if request.include_vectors and max(matrix.shape) > MAX_EIGENVECTOR_ORDER:
            raise InputError(f"Eigenvectors are available up to order {MAX_EIGENVECTOR_ORDER}. Choose eigenvalues only for a larger matrix.")
        values, vectors, residuals = full_spectrum(matrix, request.include_vectors)
        working = eigen_working(request.text, matrix, values, vectors) if request.include_working else None
    except InputError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except LinAlgError as exc:
        raise HTTPException(status_code=422, detail="The numerical solver did not converge.") from exc
    result = {
        "order": matrix.shape[0],
        "eigenvalues": [
            {"real": float(value.real), "imaginary": float(value.imag)}
            for value in values
        ],
    }
    if matrix.shape == (2, 2) and not np.iscomplexobj(matrix):
        result["matrix_2d"] = matrix.tolist()
    if vectors is not None:
        result["eigenvectors"] = [
            {
                "entries": [
                    {"real": float(entry.real), "imaginary": float(entry.imag)}
                    for entry in vector
                ],
                "relative_residual": float(residual),
            }
            for vector, residual in zip(vectors.T, residuals)
        ]
    if working is not None:
        result["working"] = working
    return result

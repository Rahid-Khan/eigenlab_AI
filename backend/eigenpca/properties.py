"""Automatic matrix property identification with documented tolerances.

Floating-point comparisons use rtol=1e-9 and atol=1e-10 (scaled checks use
numpy.allclose defaults documented here). Positive definite uses Cholesky
for symmetric/Hermitian matrices; positive semidefinite is reported separately
through eigenvalues when applicable.
"""
from __future__ import annotations
import numpy as np

RTOL = 1e-9
ATOL = 1e-10

def _close(a, b) -> bool:
    return bool(np.allclose(a, b, rtol=RTOL, atol=ATOL))

def identify_properties(array) -> dict:
    A = np.asarray(array)
    rows, cols = A.shape
    square = rows == cols
    props: list[str] = []
    props.append("Square" if square else "Rectangular")
    if _close(A, 0):
        props.append("Zero matrix")
    if square:
        if _close(A, np.eye(rows)):
            props.append("Identity")
        if _close(A, A.T):
            props.append("Symmetric")
        if _close(A, A.conj().T):
            props.append("Hermitian")
        if _close(A, np.diag(np.diag(A))):
            props.append("Diagonal")
        if _close(A, np.triu(A)):
            props.append("Upper triangular")
        if _close(A, np.tril(A)):
            props.append("Lower triangular")
        rank = int(np.linalg.matrix_rank(A))
        if rank < rows:
            props.append("Singular")
        else:
            props.append("Non-singular (invertible)")
        if _close(A.conj().T @ A, np.eye(rows)):
            props.append("Orthogonal" if not np.iscomplexobj(A) else "Unitary")
        if _close(A, A.conj().T):
            try:
                np.linalg.cholesky(A + 0j if np.iscomplexobj(A) else A)
                props.append("Positive definite")
            except np.linalg.LinAlgError:
                eigenvalues = np.linalg.eigvalsh(A)
                if np.all(eigenvalues >= -1e-9):
                    props.append("Positive semidefinite")
    else:
        rank = int(np.linalg.matrix_rank(A))
    return {
        "rows": rows, "columns": cols, "square": square,
        "rank": rank,
        "properties": props,
        "tolerance": {"rtol": RTOL, "atol": ATOL},
        "determinant": ({"real": float(np.linalg.det(A).real), "imaginary": float(np.linalg.det(A).imag)} if square else None),
        "trace": ({"real": float(np.trace(A).real), "imaginary": float(np.trace(A).imag)} if square else None),
    }

"""Numerical eigenanalysis with verification and honest diagnostics."""
from __future__ import annotations

from dataclasses import dataclass, field
from fractions import Fraction

import numpy as np

from .symbolic_steps import ExactSteps, exact_steps
from .validation import validate_square


@dataclass
class EigenResult:
    matrix: np.ndarray
    eigenvalues: np.ndarray
    eigenvectors: np.ndarray  # columns
    residuals: np.ndarray  # relative ||Av - lambda v||
    symmetric: bool
    rank: int
    eigenvector_rank: int
    condition: float
    diagonalizable: bool
    diagonalization_error: float | None
    exact: ExactSteps
    notes: list[str] = field(default_factory=list)


def _sort_eigenpairs(values: np.ndarray, vectors: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # Descending real part, then descending imaginary part: deterministic and
    # keeps conjugate pairs adjacent.
    order = sorted(range(len(values)), key=lambda i: (-values[i].real, -values[i].imag))
    return values[order], vectors[:, order]


def analyze_eigen(array, fractions: list[list[Fraction]] | None = None) -> EigenResult:
    A = validate_square(np.asarray(array))
    n = A.shape[0]
    symmetric = bool(not np.iscomplexobj(A) and np.allclose(A, A.T, rtol=1e-10, atol=1e-12))
    hermitian = bool(np.allclose(A, A.conj().T, rtol=1e-10, atol=1e-12))

    if symmetric or hermitian:
        values, vectors = np.linalg.eigh(A)
        values = values.astype(complex)
        vectors = vectors.astype(complex)
    else:
        values, vectors = np.linalg.eig(A)
    values, vectors = _sort_eigenpairs(np.asarray(values, dtype=complex), np.asarray(vectors, dtype=complex))

    # Unit-normalize defensively (solvers already do this in almost all cases).
    for j in range(n):
        norm = np.linalg.norm(vectors[:, j])
        if norm > 0:
            vectors[:, j] /= norm

    residuals = np.array(
        [
            np.linalg.norm(A @ vectors[:, j] - values[j] * vectors[:, j])
            / max(np.linalg.norm(A) + abs(values[j]), 1e-300)
            for j in range(n)
        ]
    )
    eigenvector_rank = int(np.linalg.matrix_rank(vectors))
    condition = float(np.linalg.cond(vectors)) if n else float("inf")
    diagonalizable = eigenvector_rank == n and np.isfinite(condition) and condition <= 1e8
    diagonalization_error = None
    if diagonalizable:
        P = vectors
        D = np.diag(values)
        diagonalization_error = float(np.linalg.norm(A - P @ D @ np.linalg.inv(P)) / max(np.linalg.norm(A), 1e-300))

    exact = exact_steps(fractions)
    notes: list[str] = []
    if symmetric:
        notes.append("The matrix is symmetric/Hermitian, so the symmetric solver (eigh) was used and eigenvalues are real.")
    else:
        notes.append("The matrix is not symmetric, so the general solver (eig) was used; imaginary parts are preserved.")
    if np.allclose(A, 0):
        notes.append("This is the zero matrix: every non-zero vector is an eigenvector with eigenvalue 0.")
    if np.allclose(A, np.diag(np.diag(A))):
        notes.append("Diagonal matrix: the diagonal entries are the eigenvalues.")
    elif np.allclose(A, np.triu(A)) or np.allclose(A, np.tril(A)):
        notes.append("Triangular matrix: the diagonal entries are the eigenvalues.")
    if np.linalg.matrix_rank(A) < n:
        notes.append("The matrix is singular (rank below its size), so 0 is an eigenvalue.")
    if np.any(np.abs(values.imag) > 1e-9):
        notes.append("Complex eigenvalues occur in conjugate pairs for a real matrix.")
    if eigenvector_rank < n:
        notes.append(
            "The numerical eigenvectors do not span the whole space. The matrix is defective or nearly defective, "
            "so PDP⁻¹ diagonalization is not constructed."
        )
    elif condition > 1e8:
        notes.append("The eigenvector basis is ill-conditioned, so PDP⁻¹ is not presented as reliable.")
    # Repeated-root claims come only from exact algebra, never from closeness.
    if exact.steps and any(step.algebraic_multiplicity > 1 for step in exact.steps):
        for step in exact.steps:
            if step.algebraic_multiplicity > 1:
                notes.append(
                    f"Exact algebra: eigenvalue {step.eigenvalue} has algebraic multiplicity "
                    f"{step.algebraic_multiplicity} and geometric multiplicity {step.geometric_multiplicity}."
                )
    elif n > 1 and np.min(np.abs(values[:, None] - values[None, :] + np.eye(n) * 1e30)) < 1e-7:
        notes.append("Some numerical eigenvalues are very close. Closeness alone does not prove a repeated root.")

    return EigenResult(
        matrix=A,
        eigenvalues=values,
        eigenvectors=vectors,
        residuals=residuals,
        symmetric=symmetric,
        rank=int(np.linalg.matrix_rank(A)),
        eigenvector_rank=eigenvector_rank,
        condition=condition,
        diagonalizable=bool(diagonalizable),
        diagonalization_error=diagonalization_error,
        exact=exact,
        notes=notes,
    )

"""Educational/performance eigen modes, including sparse subset solving."""
from __future__ import annotations
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import eigs

def solving_method(degree: int, sparse_used: bool = False) -> str:
    if sparse_used:
        return "Sparse Arnoldi eigensolver (scipy.sparse.linalg.eigs) for the requested subset"
    return {
        1: "Linear characteristic equation — direct algebra",
        2: "Quadratic equation — factorization and quadratic formula",
        3: "Cubic equation — exact roots where practical, numerical verification",
        4: "Quartic equation — exact where practical, otherwise numerical roots",
    }.get(degree, "Higher-degree polynomial — numerical roots with symbolic representation where available; exact radicals are not promised")

def sparse_subset(matrix: np.ndarray, k: int):
    """Return (values, vectors) for k largest-magnitude eigenvalues, or None."""
    n = matrix.shape[0]
    if n < 10 or k >= n - 1:
        return None
    density = np.count_nonzero(matrix) / max(matrix.size, 1)
    if density > 0.2:
        return None
    values, vectors = eigs(sparse.csr_matrix(matrix.astype(float)), k=k, which="LM")
    order = np.argsort(-np.abs(values))
    return values[order], vectors[:, order], density

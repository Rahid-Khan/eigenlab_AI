"""SciPy spectrum calculation and cross-checks for the NumPy engine."""
import numpy as np
from scipy import linalg
from eigenpca.validation import InputError, validate_square


def full_spectrum(matrix: np.ndarray, include_vectors: bool = False):
    matrix = validate_square(matrix, max_abs=None)
    diagonal = matrix.diagonal()
    vectors = None
    # Exact structural checks preserve small off-diagonal terms.
    if np.count_nonzero(matrix) == np.count_nonzero(diagonal):
        order = np.argsort(diagonal)[::-1]
        if include_vectors:
            return diagonal[order], np.eye(len(diagonal))[:, order], np.zeros(len(diagonal))
        return diagonal[order], None, None
    elif np.array_equal(matrix, matrix.conj().T):
        if include_vectors:
            values, vectors = linalg.eigh(matrix)
        else:
            values = linalg.eigvalsh(matrix)
    elif include_vectors:
        values, vectors = linalg.eig(matrix)
    elif np.array_equal(matrix, np.triu(matrix)) or np.array_equal(matrix, np.tril(matrix)):
        values = diagonal
    else:
        values = linalg.eigvals(matrix)

    if not np.isfinite(values).all():
        raise InputError("An eigenvalue exceeds the floating-point range. Rescale the matrix and retry.")
    order = np.argsort(values)[::-1]
    values = values[order]
    if vectors is None:
        return values, None, None

    vectors = vectors[:, order]
    scale = max(np.max(np.abs(matrix.real)), np.max(np.abs(matrix.imag)),
                np.max(np.abs(values.real)), np.max(np.abs(values.imag)))
    if scale == 0:
        return values, vectors, np.zeros(len(values))
    # Scale components before taking norms so large and small inputs can be verified.
    scaled_matrix = matrix.real / scale + 1j * (matrix.imag / scale)
    scaled_values = values.real / scale + 1j * (values.imag / scale)
    residuals = linalg.norm(scaled_matrix @ vectors - vectors * scaled_values, axis=0)
    residuals /= linalg.norm(scaled_matrix) + np.abs(scaled_values)
    return values, vectors, residuals


def scipy_eigenvalues(matrix: np.ndarray) -> np.ndarray:
    if np.array_equal(matrix, matrix.conj().T):
        return linalg.eigvalsh(matrix)
    return linalg.eigvals(matrix)

def scipy_agrees(matrix: np.ndarray, eigenvalues: np.ndarray) -> bool:
    reference = scipy_eigenvalues(matrix)
    left = sorted((complex(z) for z in eigenvalues), key=lambda z: (z.real, z.imag))
    right = sorted((complex(z) for z in reference), key=lambda z: (z.real, z.imag))
    return bool(np.allclose(left, right, rtol=1e-7, atol=1e-8))

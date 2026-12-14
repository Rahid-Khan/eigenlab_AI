"""SciPy cross-checks for the NumPy numerical engine."""
import numpy as np
from scipy import linalg

def scipy_eigenvalues(matrix: np.ndarray) -> np.ndarray:
    if np.allclose(matrix, matrix.T):
        return linalg.eigvalsh(matrix)
    return linalg.eigvals(matrix)

def scipy_agrees(matrix: np.ndarray, eigenvalues: np.ndarray) -> bool:
    reference = scipy_eigenvalues(matrix)
    left = sorted((complex(z) for z in eigenvalues), key=lambda z: (z.real, z.imag))
    right = sorted((complex(z) for z in reference), key=lambda z: (z.real, z.imag))
    return bool(np.allclose(left, right, rtol=1e-7, atol=1e-8))

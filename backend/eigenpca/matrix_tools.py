"""Additional matrix operations with validity gating."""
from __future__ import annotations
import numpy as np
import sympy as sp
from fractions import Fraction

def _complex(value):
    value = complex(value)
    return {"real": float(value.real), "imaginary": float(value.imag)}

def _matrix(array):
    array = np.asarray(array)
    if np.iscomplexobj(array):
        return [[_complex(x) for x in row] for row in array]
    return [[float(x) for x in row] for row in array]

def matrix_tools(array, fractions=None, power: int = 2) -> dict:
    A = np.asarray(array)
    rows, cols = A.shape
    square = rows == cols
    rank = int(np.linalg.matrix_rank(A))
    operations: dict[str, dict] = {}

    def op(name, valid, value=None, reason=""):
        operations[name] = {"valid": bool(valid), "value": value, "reason": reason}

    op("transpose", True, _matrix(A.T))
    op("rank", True, rank)
    # SVD valid for every rectangular matrix
    U, singular, Vt = np.linalg.svd(A)
    sigma = np.zeros_like(A, dtype=float)
    sigma[:len(singular), :len(singular)] = np.diag(singular)
    op("svd", True, {
        "U": _matrix(U), "sigma": _matrix(sigma), "Vt": _matrix(Vt),
        "singular_values": [float(x) for x in singular],
        "reconstruction_error": float(np.linalg.norm(A - U @ sigma @ Vt)),
    })
    # Null space via SVD (right singular vectors for zero singular values)
    _, s, Vt_full = np.linalg.svd(A, full_matrices=True)
    tolerance = max(A.shape) * (s[0] if len(s) else 0) * np.finfo(float).eps
    nullity = cols - rank
    null_basis = Vt_full[rank:].conj().T if nullity else np.zeros((cols, 0))
    op("null_space", True, {
        "dimension": int(nullity),
        "basis_columns": _matrix(null_basis),
        "note": "Only the zero vector is in the null space." if nullity == 0 else "Columns form an orthonormal null-space basis.",
    })

    if not square:
        for name in ["determinant", "trace", "inverse", "power", "characteristic_polynomial", "spectral_radius"]:
            op(name, False, None, f"Requires a square matrix; supplied matrix is {rows}×{cols}.")
    else:
        determinant = np.linalg.det(A)
        op("determinant", True, _complex(determinant))
        op("trace", True, _complex(np.trace(A)))
        if rank < rows:
            op("inverse", False, None, "Matrix is singular (rank deficient), so A^-1 does not exist.")
        else:
            inverse = np.linalg.inv(A)
            op("inverse", True, {
                "matrix": _matrix(inverse),
                "condition": float(np.linalg.cond(A)),
                "verification_error": float(np.linalg.norm(A @ inverse - np.eye(rows))),
            })
        if power < 0 and rank < rows:
            op("power", False, None, "Negative powers require an invertible matrix.")
        elif abs(power) > 20:
            op("power", False, None, "Power magnitude is limited to 20 for classroom safety.")
        else:
            op("power", True, {"exponent": power, "matrix": _matrix(np.linalg.matrix_power(A, power))})
        eigenvalues = np.linalg.eigvals(A)
        op("spectral_radius", True, float(np.max(np.abs(eigenvalues))) if len(eigenvalues) else 0.0)
        # Characteristic polynomial det(lambda I - A), exact when rational/small
        lam = sp.Symbol("λ")
        if fractions and all(isinstance(v, Fraction) for row in fractions for v in row) and rows <= 6:
            exact_matrix = sp.Matrix([[sp.Rational(v.numerator, v.denominator) for v in row] for row in fractions])
            polynomial = sp.expand((lam * sp.eye(rows) - exact_matrix).det())
            op("characteristic_polynomial", True, {
                "polynomial": str(polynomial), "latex": sp.latex(polynomial),
                "convention": "det(λI − A); det(A − λI) differs by (-1)^n.",
            })
        else:
            coefficients = np.poly(A)
            op("characteristic_polynomial", True, {
                "coefficients": [_complex(c) for c in coefficients],
                "convention": "det(λI − A), coefficients from highest degree to constant.",
            })
    return {"rows": rows, "columns": cols, "square": square, "rank": rank, "operations": operations}

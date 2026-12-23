"""Worked characteristic equations and verified numerical eigenpairs."""

from fractions import Fraction

import numpy as np
import sympy as sp
from scipy import linalg

from app.core.config import SYMBOLIC_MAX_SIZE
from eigenpca.symbolic_steps import MAX_EXACT_SIZE, exact_steps
from eigenpca.validation import parse_matrix_text


def _entries(matrix):
    return [[str(value) for value in row] for row in matrix.tolist()]


def _row_reduction(shifted):
    matrix = shifted.copy()
    operations = []
    row = 0
    for column in range(matrix.cols):
        pivot = next((i for i in range(row, matrix.rows) if sp.simplify(matrix[i, column]) != 0), None)
        if pivot is None:
            continue
        if pivot != row:
            matrix.row_swap(pivot, row)
            operations.append({"operation": f"Swap R{row + 1} and R{pivot + 1}", "matrix": _entries(matrix)})
        coefficient = sp.simplify(matrix[row, column])
        if coefficient != 1:
            matrix.row_op(row, lambda value, _: sp.simplify(value / coefficient))
            operations.append({"operation": f"R{row + 1} ← R{row + 1} / ({coefficient})", "matrix": _entries(matrix)})
        for target in range(matrix.rows):
            multiplier = sp.simplify(matrix[target, column])
            if target != row and multiplier != 0:
                matrix.row_op(target, lambda value, j: sp.simplify(value - multiplier * matrix[row, j]))
                operations.append({"operation": f"R{target + 1} ← R{target + 1} − ({multiplier})R{row + 1}", "matrix": _entries(matrix)})
        row += 1
        if row == matrix.rows:
            break
    return operations


def _exact_working(text, include_vectors):
    _, entries = parse_matrix_text(text, enforce_classroom_limits=False, preserve_exact=True)
    if any(not isinstance(value, Fraction) or value.denominator > 10_000 for row in entries for value in row):
        return None
    exact = exact_steps(entries, simple_roots=True)
    if not exact.available:
        return None
    expansion = None
    if exact.matrix.rows == 2:
        a, b, c, d = exact.matrix
        expansion = f"({a} − λ)({d} − λ) − ({b})({c})"
    cofactors = []
    if 2 < exact.matrix.rows:
        cofactors = [
            {"column": j + 1, "entry": str(exact.shifted[0, j]),
             "sign": (-1) ** j, "minor_determinant": str(sp.expand(exact.shifted.minor_submatrix(0, j).det()))}
            for j in range(exact.matrix.cols)
        ]
    return {
        "identity": _entries(sp.eye(exact.matrix.rows)),
        "shifted": _entries(exact.shifted),
        "expansion": expansion,
        "cofactors": cofactors,
        "polynomial": str(exact.characteristic),
        "factored": str(exact.factored),
        "polynomial_latex": sp.latex(exact.characteristic),
        "factored_latex": sp.latex(exact.factored),
        "roots": [
            {
                "value": str(step.eigenvalue),
                "multiplicity": step.algebraic_multiplicity,
                "geometric_multiplicity": step.geometric_multiplicity,
                "shifted": _entries(step.shifted_matrix),
                "operations": _row_reduction(step.shifted_matrix) if include_vectors else [],
                "rref": _entries(step.rref),
                "free_variables": step.free_variables,
                "basis": [
                    {"vector": [str(value) for value in vector],
                     "product": [str(sp.simplify(entry)) for entry in exact.matrix * vector],
                     "norm": str(sp.simplify(sp.sqrt((vector.conjugate().T * vector)[0])))}
                    for vector in step.basis
                ] if include_vectors else [],
            }
            for step in exact.steps
        ],
    }


def eigen_working(text, matrix, values, vectors):
    order = len(matrix)
    exact = _exact_working(text, vectors is not None) if order <= min(SYMBOLIC_MAX_SIZE, MAX_EXACT_SIZE) else None
    triangular = np.array_equal(matrix, np.triu(matrix)) or np.array_equal(matrix, np.tril(matrix))
    method = ("Triangular matrix · the diagonal gives the roots of det(A − λI)."
              if triangular else "Hermitian matrix · the eigenvalues are real and the eigenvectors can be chosen orthonormal."
              if np.array_equal(matrix, matrix.conj().T) else "General matrix · a numerical eigensolver computes the spectrum, including complex roots.")
    working = {"exact": exact, "method": method, "matrix": None, "schur": None, "verification": []}

    def displayed(array):
        return np.vectorize(lambda value: str(value).replace("j", "i"), otypes=[str])(array).tolist()

    preview = min(order, 8)
    if order == preview:
        working["matrix"] = displayed(matrix)
    # Illustrate a numerical triangular reduction when its entries are safe to display.
    if order == preview and (not exact or not exact["roots"]) and not triangular and np.max(np.abs(matrix)) < 1e100:
        try:
            schur, _ = linalg.schur(matrix, output="complex")
            working["schur"] = displayed(schur)
        except linalg.LinAlgError:
            pass
    if vectors is not None:
        scale = max(np.max(np.abs(matrix.real)), np.max(np.abs(matrix.imag)), 1.0)
        normalized = matrix[:preview, :] / scale
        products = normalized @ vectors
        for value, vector, product in zip(values, vectors.T, products.T):
            shifted = normalized - np.eye(order) * (value / scale) if order == preview else None
            working["verification"].append({
                "scale": float(scale),
                "shifted": displayed(shifted) if shifted is not None else None,
                "product": displayed(product),
                "target": displayed((value / scale) * vector[:preview]),
            })
    return working

"""Exact small-matrix steps with SymPy, with an explicit numerical fallback."""
from __future__ import annotations

from dataclasses import dataclass, field
from fractions import Fraction

import sympy as sp

MAX_EXACT_SIZE = 4
MAX_EXACT_ENTRY = 10_000


@dataclass
class ExactEigenStep:
    eigenvalue: sp.Expr
    algebraic_multiplicity: int
    shifted_matrix: sp.Matrix  # A - lambda I
    rref: sp.Matrix
    pivots: tuple[int, ...]
    free_variables: tuple[str, ...]
    basis: list[sp.Matrix]
    geometric_multiplicity: int


@dataclass
class ExactSteps:
    available: bool
    reason: str = ""
    matrix: sp.Matrix | None = None
    shifted: sp.Matrix | None = None  # A - lambda I, symbolic lambda
    characteristic: sp.Expr | None = None  # det(A - lambda I)
    factored: sp.Expr | None = None
    steps: list[ExactEigenStep] = field(default_factory=list)


def _free_variables(n: int, pivots: tuple[int, ...]) -> tuple[str, ...]:
    names = [f"x{i + 1}" for i in range(n)]
    return tuple(name for i, name in enumerate(names) if i not in pivots)


def exact_steps(fractions: list[list[Fraction]] | None, *, simple_roots: bool = False) -> ExactSteps:
    """Return exact steps when the input is small enough to show honestly."""
    if not fractions:
        return ExactSteps(False, "Exact steps need the original typed values; using the numerical solver.")
    n = len(fractions)
    if any(not isinstance(value, Fraction) for row in fractions for value in row):
        return ExactSteps(available=False, reason="Exact steps need rational entries; sqrt/pi/complex/expression entries use verified numerical results.")
    if any(len(row) != n for row in fractions):
        return ExactSteps(False, "Exact eigen steps require a square matrix.")
    if n > MAX_EXACT_SIZE:
        return ExactSteps(
            False,
            f"Exact symbolic expansion is limited to {MAX_EXACT_SIZE} x {MAX_EXACT_SIZE} matrices "
            "so the classroom steps stay readable. Numerical results below are still verified by residuals.",
        )
    if any(abs(value) > MAX_EXACT_ENTRY for row in fractions for value in row):
        return ExactSteps(False, "Entries are too large for a readable exact expansion; using the numerical solver.")

    matrix = sp.Matrix([[sp.Rational(v.numerator, v.denominator) for v in row] for row in fractions])
    lam = sp.Symbol("λ")
    characteristic = sp.expand((matrix - lam * sp.eye(n)).det())
    factored = sp.factor(characteristic)

    roots = sp.roots(characteristic, lam, multiple=False, cubics=not simple_roots, quartics=not simple_roots)
    # sp.roots can return an empty dict when roots have no closed form it can
    # present usefully.  In that case keep the polynomial and fall back for roots.
    if not roots or sum(roots.values()) != n:
        return ExactSteps(
            True,
            "The characteristic polynomial is exact, but its roots are shown numerically below.",
            matrix=matrix,
            shifted=matrix - lam * sp.eye(n),
            characteristic=characteristic,
            factored=factored,
            steps=[],
        )

    steps: list[ExactEigenStep] = []
    for eigenvalue in sorted(roots, key=lambda z: (sp.re(z), sp.im(z))):
        shifted = matrix - eigenvalue * sp.eye(n)
        rref, pivots = shifted.rref()
        basis = shifted.nullspace()
        steps.append(
            ExactEigenStep(
                eigenvalue=sp.simplify(eigenvalue),
                algebraic_multiplicity=int(roots[eigenvalue]),
                shifted_matrix=shifted,
                rref=rref,
                pivots=tuple(int(p) for p in pivots),
                free_variables=_free_variables(n, tuple(int(p) for p in pivots)),
                basis=basis,
                geometric_multiplicity=len(basis),
            )
        )
    return ExactSteps(
        True,
        "",
        matrix=matrix,
        shifted=matrix - lam * sp.eye(n),
        characteristic=characteristic,
        factored=factored,
        steps=steps,
    )


def matrix_latex(matrix) -> str:
    return sp.latex(matrix)


def expr_latex(expr) -> str:
    return sp.latex(expr)

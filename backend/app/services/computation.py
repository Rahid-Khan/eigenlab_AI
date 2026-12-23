"""Computation service: one calculation record per request.

Every endpoint performs real numerical/symbolic computation through the
verified eigenpca core. No answers are hardcoded; sample inputs are only
starting values that the user can edit.
"""
from __future__ import annotations

import base64
import csv
from typing import Any

import numpy as np
import sympy as sp

from eigenpca import InputError, analyze_eigen, analyze_pca, identify_properties, matrix_tools, parse_matrix_text
from eigenpca.validation import fractions_to_array, parse_token
from app.core.exceptions import bad_request as _bad_request
from app.engines.eigen_modes import solving_method, sparse_subset
from app.engines.verification_engine import verify_eigen, verify_pca
from app.schemas.requests import MatrixRequest, MatrixToolsRequest, PCARequest, TransformRequest
from app.services.calculation_record import create_record
from app.services.explanation_service import eigen_explanation, pca_explanation, transform_explanation
from eigenpca.export import (
    eigen_arrays_zip,
    eigen_report_markdown,
    pca_arrays_zip,
    pca_pdf_report,
    pca_report_markdown,
    presentation_pptx,
)

def _matrix(value: np.ndarray):
    array = np.asarray(value)
    if np.iscomplexobj(array):
        return [[{"real": float(x.real), "imaginary": float(x.imag)} for x in row] for row in array]
    return [[float(x) for x in row] for row in array]


def _vector(value: np.ndarray) -> list[float]:
    return [float(x) for x in np.asarray(value).ravel()]


def _sympy_matrix(matrix: sp.Matrix | None) -> list[list[str]] | None:
    if matrix is None:
        return None
    return [[str(matrix[i, j]) for j in range(matrix.cols)] for i in range(matrix.rows)]



def _variable_names(n: int) -> list[str]:
    return ["x", "y", "z", "w"][:n] if n <= 4 else [f"x_{{{i + 1}}}" for i in range(n)]

def _equations_latex(matrix: sp.Matrix) -> list[str]:
    names = _variable_names(matrix.cols)
    equations = []
    for i in range(matrix.rows):
        terms = []
        for j in range(matrix.cols):
            coeff = matrix[i, j]
            if coeff == 0:
                continue
            term = names[j] if coeff == 1 else f"-{names[j]}" if coeff == -1 else f"{sp.latex(coeff)}{names[j]}"
            terms.append(term)
        equations.append(("+".join(terms).replace("+-", "-") or "0") + "=0")
    return equations

def _parametric_latex(step) -> list[str]:
    names = _variable_names(step.rref.cols)
    free = [j for j in range(step.rref.cols) if j not in step.pivots]
    lines = []
    for row, pivot in enumerate(step.pivots):
        terms = []
        for j in free:
            coeff = -step.rref[row, j]
            if coeff != 0:
                terms.append(f"{sp.latex(coeff)}{names[j]}")
        lines.append(f"{names[pivot]}=" + ("+".join(terms).replace("+-", "-") if terms else "0"))
    for j in free:
        lines.append(f"{names[j]} \text{{ is free (choose }} {names[j]}=1 \text{{ for a basis vector)}}")
    return lines

def _exact_step_payload(step, original: sp.Matrix | None) -> dict[str, Any]:
    n = step.shifted_matrix.cols
    augmented = step.shifted_matrix.row_join(sp.zeros(n, 1))
    basis_payload = []
    for vector in step.basis:
        norm = sp.sqrt(sum((entry * sp.conjugate(entry) for entry in vector), sp.Integer(0)))
        normalized = sp.simplify(vector / norm) if norm != 0 else vector
        verification = None
        if original is not None:
            av = original * vector
            lv = step.eigenvalue * vector
            residual = av - lv
            abs_residual = float(sp.N(sp.sqrt(sum((entry * sp.conjugate(entry) for entry in residual), sp.Integer(0)))))
            scale = float(np.linalg.norm(np.array(original).astype(complex))) * float(sp.N(norm)) + abs(complex(sp.N(step.eigenvalue))) * float(sp.N(norm))
            verification = {
                "av_latex": sp.latex(av),
                "lambda_v_latex": sp.latex(lv),
                "absolute_residual": abs_residual,
                "relative_residual": abs_residual / max(scale, 1e-300),
                "tolerance": "scale-aware: ||Av-lambda v|| / ((||A||+|lambda|)||v||)",
                "passed": bool(abs_residual / max(scale, 1e-300) < 1e-9),
            }
        basis_payload.append({
            "vector": _sympy_matrix(vector),
            "vector_latex": sp.latex(vector),
            "normalized_latex": sp.latex(normalized),
            "norm_latex": sp.latex(sp.simplify(norm)),
            "verification": verification,
        })
    return {
        "eigenvalue": str(step.eigenvalue),
        "eigenvalue_latex": sp.latex(step.eigenvalue),
        "algebraic_multiplicity": step.algebraic_multiplicity,
        "geometric_multiplicity": step.geometric_multiplicity,
        "shifted_matrix": _sympy_matrix(step.shifted_matrix),
        "shifted_latex": sp.latex(step.shifted_matrix),
        "equations_latex": _equations_latex(step.shifted_matrix),
        "augmented_matrix": _sympy_matrix(augmented),
        "augmented_latex": sp.latex(augmented),
        "gaussian_elimination": [
            "Use elementary row operations to reach reduced row echelon form; the homogeneous right-hand side stays zero.",
            f"Pivot columns: {', '.join(str(p + 1) for p in step.pivots) or 'none'}.",
            f"Free variables: {', '.join(step.free_variables) or 'none'}.",
        ],
        "rref": _sympy_matrix(step.rref),
        "rref_latex": sp.latex(step.rref),
        "pivot_variables": [_variable_names(n)[p] for p in step.pivots],
        "free_variables": list(step.free_variables),
        "parametric_solution_latex": _parametric_latex(step),
        "basis": [item["vector"] for item in basis_payload],
        "basis_details": basis_payload,
    }

def compute_eigen(request: MatrixRequest) -> dict[str, Any]:
    try:
        array, fractions = parse_matrix_text(request.text)
        result = analyze_eigen(array, fractions)
    except (InputError, ValueError, ArithmeticError, np.linalg.LinAlgError) as exc:
        raise _bad_request(exc) from exc

    mode = request.mode if request.mode in {"educational", "performance"} else "educational"
    n = result.matrix.shape[0]
    sparse_result = None
    if mode == "performance" and request.sparse_k is not None and not np.iscomplexobj(result.matrix):
        sparse_result = sparse_subset(result.matrix, request.sparse_k)
    eigenvalues = result.eigenvalues
    eigenvectors = result.eigenvectors
    residuals = result.residuals
    if sparse_result is not None:
        eigenvalues, eigenvectors, _density = sparse_result
        residuals = np.array([
            np.linalg.norm(result.matrix @ eigenvectors[:, j] - eigenvalues[j] * eigenvectors[:, j])
            / max(np.linalg.norm(result.matrix) + abs(eigenvalues[j]), 1e-300)
            for j in range(len(eigenvalues))
        ])
    exact = result.exact
    # Automatically generated characteristic-equation stages (educational mode).
    lam = sp.Symbol("λ")
    identity = sp.eye(n)
    original_latex = sp.latex(exact.matrix) if exact.matrix is not None else None
    shifted_latex = sp.latex(exact.shifted) if exact.shifted is not None else None
    expansion_latex = None
    expanded_latex = None
    if exact.matrix is not None and n == 2:
        a, b = exact.matrix[0, 0], exact.matrix[0, 1]
        c, d = exact.matrix[1, 0], exact.matrix[1, 1]
        expansion_latex = rf"({sp.latex(a)}-\lambda)({sp.latex(d)}-\lambda)-({sp.latex(b)})({sp.latex(c)})=0"
        expanded_latex = sp.latex(sp.expand((a - lam) * (d - lam) - b * c)) + "=0"
    characteristic_steps = [
        {"title": "1. Original matrix", "latex": rf"A={original_latex}" if original_latex else None},
        {"title": "2. Identity matrix", "latex": rf"I={sp.latex(identity)}"},
        {"title": "3. Multiply identity by λ", "latex": rf"\lambda I={sp.latex(lam * identity)}"},
        {"title": "4. Calculate A − λI", "latex": rf"A-\lambda I={shifted_latex}" if shifted_latex else None},
        {"title": "5. Determinant", "latex": rf"\det(A-\lambda I)=0"},
        {"title": "6. Expand determinant", "latex": expansion_latex},
        {"title": "7. Simplify polynomial", "latex": (sp.latex(exact.characteristic) + "=0") if exact.characteristic is not None else None},
        {"title": "8. Factorize when possible", "latex": (sp.latex(exact.factored) + "=0") if exact.factored is not None else None},
        {"title": "9. Solve characteristic equation", "latex": None},
        {"title": "10. Eigenvalues and multiplicities", "latex": None},
        {"title": "11. Verify Av = λv residuals", "latex": rf"\max_j \|Av_j-\lambda_j v_j\|/\|A\| pprox {float(np.max(residuals)):.3g}" if len(residuals) else None},
    ]
    derivation = [
        {"latex": r"Av=\lambda v", "text": "Fundamental eigenvalue equation."},
        {"latex": r"Av-\lambda v=0", "text": "Move λv to the left."},
        {"latex": r"Av-\lambda Iv=0", "text": "Write λv as λIv using the identity matrix."},
        {"latex": r"(A-\lambda I)v=0", "text": "Factor v. A nonzero v exists only if A−λI is singular."},
        {"latex": r"\det(A-\lambda I)=0", "text": "Characteristic equation."},
    ]
    warnings = []
    if result.condition > 1e8:
        warnings.append("Eigenvector basis is ill-conditioned; small input changes may move results.")
    if len(residuals) and float(np.max(residuals)) > 1e-8:
        warnings.append("Largest relative residual exceeds 1e-8; inspect scaling and conditioning.")
    if n > 50:
        warnings.append("Large matrix: exact expansion is disabled; numerical verification metrics are authoritative.")
    # Advanced-case classification
    values = eigenvalues
    cases = []
    if len(values) == len({complex(round(z.real, 8), round(z.imag, 8)) for z in values}):
        cases.append("Distinct eigenvalues")
    if exact.steps and any(step.algebraic_multiplicity > 1 for step in exact.steps):
        cases.append("Repeated eigenvalues")
    if np.any(np.abs(values) < 1e-9):
        cases.append("Zero eigenvalue")
    if np.any(values.real < -1e-9):
        cases.append("Negative eigenvalue")
    if np.any(np.abs(values.imag) > 1e-9):
        cases.append("Complex eigenvalues")
        cases.append("Conjugate eigenvalue pairs" if not np.iscomplexobj(result.matrix) else "Complex matrix eigenvalues")
    if exact.steps and any(step.geometric_multiplicity > 1 for step in exact.steps):
        cases.append("Multiple independent eigenvectors")
    if result.eigenvector_rank < n:
        cases.append("Defective matrix")
        cases.append("Non-diagonalizable matrix")
    elif result.condition > 1e8:
        cases.append("Nearly defective matrix")
        cases.append("Non-diagonalizable reliably (ill-conditioned basis)")
    else:
        cases.append("Diagonalizable matrix")
    if result.rank < n:
        cases.append("Singular matrix")
    if eigenvectors.shape[1] > 1:
        gram = eigenvectors.conj().T @ eigenvectors
        if np.allclose(gram, np.eye(gram.shape[0]), atol=1e-8):
            cases.append("Orthogonal eigenvectors")
    basis_explanation = (
        "A complete eigenvector basis exists and is well-conditioned."
        if result.diagonalizable else
        "A complete reliable eigenvector basis does not exist: geometric multiplicity is below algebraic multiplicity "
        "for at least one eigenvalue, or the basis is too ill-conditioned. Generalized eigenvectors/Jordan form are shown when exact algebra supports them."
    )
    jordan = {"available": False, "reason": "Jordan form is shown for exact small matrices when SymPy supports it."}
    if exact.matrix is not None and mode == "educational":
        try:
            P, J = exact.matrix.jordan_form()
            jordan = {
                "available": True,
                "P_latex": sp.latex(P),
                "J_latex": sp.latex(J),
                "generalized_eigenvectors_latex": [sp.latex(P[:, j]) for j in range(P.cols)],
                "note": "Columns of P form a Jordan basis (eigenvectors and generalized eigenvectors); A = P J P^{-1}.",
            }
        except Exception as exc:  # optional advanced feature
            jordan = {"available": False, "reason": f"Jordan form not available for this matrix: {exc}"}


    diagonalization = {"available": False, "reason": basis_explanation, "condition": result.condition}
    if result.diagonalizable and sparse_result is None:
        P = eigenvectors
        D = np.diag(eigenvalues)
        P_inv = np.linalg.inv(P)
        PD = P @ D
        reconstructed = PD @ P_inv
        abs_error = float(np.linalg.norm(result.matrix - reconstructed))
        rel_error = abs_error / max(float(np.linalg.norm(result.matrix)), 1e-300)
        diagonalization = {
            "available": True,
            "P": _matrix(P), "D": _matrix(D), "P_inverse": _matrix(P_inv),
            "PD": _matrix(PD), "reconstructed": _matrix(reconstructed),
            "absolute_error": abs_error, "relative_error": rel_error,
            "condition": result.condition,
            "warnings": (["P is ill-conditioned; reconstruction may be sensitive."] if result.condition > 1e8 else []),
            "stages": ["Build P from eigenvector columns.", "Build D from eigenvalues in the same order.",
                       "Compute P^-1.", "Multiply P D.", "Multiply (PD) P^-1 and compare with A."],
        }
    payload = {
        "diagonalization": diagonalization,
        "matrix": _matrix(result.matrix),
        "symmetric": result.symmetric,
        "rank": result.rank,
        "eigenvector_rank": result.eigenvector_rank,
        "condition": result.condition,
        "diagonalizable": result.diagonalizable,
        "diagonalization_error": result.diagonalization_error,
        "mode": mode,
        "result_kind": ("exact symbolic + numerical verification" if exact.available and mode == "educational"
                        else "numerical approximation (labelled, not exact)"),
        "precision": request.precision,
        "solving_method": solving_method(n, sparse_result is not None),
        "sparse_subset_used": sparse_result is not None,
        "derivation": derivation,
        "symbols": [
            {"symbol": "A", "meaning": "Input square matrix"},
            {"symbol": "v", "meaning": "Nonzero eigenvector"},
            {"symbol": "λ", "meaning": "Associated eigenvalue"},
            {"symbol": "I", "meaning": "Identity matrix"},
        ],
        "characteristic_steps": characteristic_steps,
        "warnings": warnings,
        "advanced_cases": cases,
        "basis_explanation": basis_explanation,
        "jordan": jordan,
        "eigenvalues": [
            {"real": round(float(z.real), request.precision), "imaginary": round(float(z.imag), request.precision), "residual": float(r)}
            for z, r in zip(eigenvalues, residuals)
        ],
        "eigenvectors_real": _matrix(eigenvectors.real),
        "eigenvectors_imaginary": _matrix(eigenvectors.imag),
        "notes": result.notes,
        "exact": {
            "available": exact.available and mode == "educational",
            "reason": exact.reason if mode == "educational" else "Performance mode: concise numerical results; switch to Educational mode for exact algebra.",
            "shifted_matrix": _sympy_matrix(exact.shifted),
            "characteristic": str(exact.characteristic) if exact.characteristic is not None else None,
            "characteristic_latex": sp.latex(exact.characteristic) if exact.characteristic is not None else None,
            "factored": str(exact.factored) if exact.factored is not None else None,
            "factored_latex": sp.latex(exact.factored) if exact.factored is not None else None,
            "steps": [_exact_step_payload(step, exact.matrix) for step in exact.steps],
        },
        "report_markdown": eigen_report_markdown(result),
        "arrays_zip_base64": base64.b64encode(eigen_arrays_zip(result)).decode("ascii"),
    }

    verification = verify_eigen(result.matrix, eigenvalues, residuals) if sparse_result is None else {"max_relative_residual": float(np.max(residuals)), "residuals_tiny": bool(np.max(residuals) < 1e-8), "sparse_subset": True}
    record = create_record(
        "eigen", {"text": request.text, "mode": mode, "precision": request.precision, "sparse_k": request.sparse_k}, {k: v for k, v in payload.items() if not k.endswith("_base64")}, verification,
        eigen_explanation(payload),
        ["visualization", "report_markdown", "arrays_zip"],
    )
    return {**payload, "verification": verification, "calculation_record": record.model_dump()}

def _preprocess_dataset(request: PCARequest):
    """Feature selection + explicit missing-value handling + dataset profile."""
    lines = [line for line in request.text.removeprefix("\ufeff").splitlines() if line.strip()]
    rows = []
    for index, line in enumerate(lines, start=1):
        cleaned = line.strip(" ").strip("[]")
        delimiter = next((character for character in ",\t;" if character in cleaned), None)
        try:
            parts = next(csv.reader([cleaned], delimiter=delimiter, skipinitialspace=True, strict=True)) if delimiter else cleaned.split()
        except csv.Error as exc:
            raise InputError(f"Invalid delimited input at row {index}: {exc}.") from exc
        rows.append([part.strip() for part in parts])
    if not rows:
        raise InputError("Enter at least one dataset row.")
    width = max(len(row) for row in rows)
    rows = [row + [""] * (width - len(row)) for row in rows]
    selected = request.selected_features or list(range(width))
    if not selected or any(i < 0 or i >= width for i in selected):
        raise InputError("Select at least one valid numerical feature.")
    rows = [[row[i] for i in selected] for row in rows]
    missing = [(i + 1, j + 1) for i, row in enumerate(rows) for j, cell in enumerate(row) if cell == "" or cell.lower() in {"na", "nan", "null", "?"}]
    strategy = request.missing_strategy
    if missing and strategy == "reject":
        raise InputError(f"Missing cell value(s) at {missing[:5]}. Choose drop rows or mean imputation explicitly; values are never silently imputed.")
    if missing and strategy == "drop_rows":
        rows = [row for row in rows if all(cell != "" and cell.lower() not in {"na", "nan", "null", "?"} for cell in row)]
    if missing and strategy == "mean_impute":
        numeric = []
        missing_positions = set(missing)
        for i, row in enumerate(rows, start=1):
            values = []
            for j, cell in enumerate(row, start=1):
                if (i, j) in missing_positions:
                    values.append(np.nan)
                    continue
                value = complex(parse_token(cell, f"row {i}, column {j}"))
                if value.imag:
                    raise InputError("PCA needs real-valued observations.")
                values.append(value.real)
            numeric.append(values)
        array = np.array(numeric, dtype=float)
        if np.isnan(array).all(axis=0).any():
            raise InputError("A selected feature is entirely missing. Provide a value or remove the feature.")
        means = np.nanmean(array, axis=0)
        inds = np.where(np.isnan(array))
        array[inds] = np.take(means, inds[1])
    else:
        if not rows:
            raise InputError("Enter at least one dataset row.")
        array = fractions_to_array([
            [parse_token(cell, f"row {i}, column {j}") for j, cell in enumerate(row, start=1)]
            for i, row in enumerate(rows, start=1)
        ])
    if np.iscomplexobj(array):
        raise InputError("PCA needs real-valued observations.")
    duplicates = len(array) - len({tuple(row) for row in np.round(array, 12)})
    profile = {
        "rows": int(array.shape[0]), "columns": int(array.shape[1]),
        "missing_cells": [list(cell) for cell in missing],
        "missing_strategy": strategy,
        "duplicate_rows": int(duplicates),
        "constant_features": [j for j in range(array.shape[1]) if np.all(array[:, j] == array[0, j])],
        "descriptive_statistics": [
            {"feature_index": j, "mean": float(array[:, j].mean()), "sd": float(array[:, j].std(ddof=1)) if len(array) > 1 else 0.0,
             "min": float(array[:, j].min()), "median": float(np.median(array[:, j])), "max": float(array[:, j].max())}
            for j in range(array.shape[1])
        ],
        "preview": _matrix(array[:10]),
        "labels": request.labels,
        "label_counts": {label: (request.labels or []).count(label) for label in sorted(set(request.labels or []))},
    }
    return array, selected, profile

def compute_pca(request: PCARequest, *, include_exports: bool = True) -> dict[str, Any]:
    try:
        array, selected, profile = _preprocess_dataset(request)
        d = array.shape[1]
        all_names = request.feature_names or [f"Feature {i + 1}" for i in range(max(selected) + 1)]
        names = [all_names[i] if i < len(all_names) else f"Feature {i + 1}" for i in selected]
        if len(names) != d:
            raise InputError(f"Enter exactly {d} selected feature name(s).")
        result = analyze_pca(
            array,
            k=request.k,
            target=request.target_percent / 100,
            standardize=request.standardize,
        )
    except (InputError, ValueError, ArithmeticError, np.linalg.LinAlgError) as exc:
        raise _bad_request(exc) from exc

    payload = {
        "feature_names": names,
        "units": request.units,
        "observations": _matrix(result.data),
        "mean": _vector(result.mean),
        "sample_sd": _vector(result.data.std(axis=0, ddof=1)),
        "scale": _vector(result.scale),
        "standardized": result.standardized,
        "transformed_input": _matrix(result.transformed_input),
        "covariance": _matrix(result.covariance),
        "eigenvalues": _vector(result.eigenvalues),
        "components": _matrix(result.components),
        "shares_percent": _vector(result.shares * 100),
        "cumulative_percent": _vector(result.cumulative * 100),
        "k": result.k,
        "target_percent": request.target_percent,
        "scores": _matrix(result.scores),
        "reconstruction": _matrix(result.reconstruction),
        "residuals": _matrix(result.residuals_data),
        "mse": result.mse,
        "rmse": result.rmse,
        "total_squared_error": result.total_squared_error,
        "retained_percent": result.retained_share * 100,
        "method": result.method,
        "checks": result.checks,
        "eigen_residual": result.eigen_residual,
        "notes": result.notes,
        "dataset_profile": profile,
        "pipeline": {
            "stages": ["Original Dataset", "Validate Features", "Calculate Mean", "Center Data",
                       "Optional Standardization", "Covariance Matrix", "Eigenvalue Decomposition",
                       "Sort Eigenpairs", "Explained Variance", "Select Components", "Project Data",
                       "Reconstruct Data", "Calculate Error", "Verify and Interpret"],
            "mean_calculations": [
                {"feature": names[j], "formula": f"mu_{j+1} = (1/{result.n}) * sum(x_i{j+1})",
                 "sum": float(result.data[:, j].sum()), "mean": float(result.mean[j])}
                for j in range(result.d)
            ],
            "centered": _matrix(result.data - result.mean),
            "transposed_centered": _matrix(result.transformed_input.T),
            "sum_of_products": _matrix(result.transformed_input.T @ result.transformed_input),
            "covariance_divisor": result.n - 1,
            "projection_matrix_W": _matrix(result.components[:, :result.k]),
            "original_dimensions": result.d,
            "reduced_dimensions": result.k,
            "removed_features": result.d - result.k,
            "dimensionality_reduction_percent": (1 - result.k / result.d) * 100 if result.d else 0,
            "absolute_errors": _matrix(np.abs(result.residuals_data)),
            "squared_errors": _matrix(result.residuals_data ** 2),
            "reconstruction_quality": (
                "Excellent" if result.retained_share >= 0.99 else
                "Very good" if result.retained_share >= 0.95 else
                "Good" if result.retained_share >= 0.90 else
                "Moderate" if result.retained_share >= 0.80 else "Low — consider more components"
            ),
            "storage": {
                "original_values": int(result.n * result.d),
                "scores_values": int(result.n * result.k),
                "component_weights": int(result.d * result.k),
                "means": int(result.d),
                "scales": int(result.d) if result.standardized else 0,
                "total_stored_values": int(result.n * result.k + result.d * result.k + result.d + (result.d if result.standardized else 0)),
                "storage_saving_percent": float((1 - (result.n * result.k + result.d * result.k + result.d + (result.d if result.standardized else 0)) / max(result.n * result.d, 1)) * 100),
                "note": "Feature reduction, retained variance and storage savings are different quantities.",
            },
        },
    }

    verification = {
        **result.checks,
        **verify_pca(result.data, result.eigenvalues, result.shares, result.scale),
        "eigen_residual": result.eigen_residual,
    }
    payload["checks"] = verification
    if not include_exports:
        return payload
    payload.update(
        report_markdown=pca_report_markdown(result, names, request.units),
        report_pdf_base64=base64.b64encode(pca_pdf_report(result, names, request.units)).decode("ascii"),
        presentation_pptx_base64=base64.b64encode(presentation_pptx(result, names)).decode("ascii"),
        arrays_zip_base64=base64.b64encode(pca_arrays_zip(result, names)).decode("ascii"),
    )
    record = create_record(
        "pca", request.model_dump(), {k: v for k, v in payload.items() if not k.endswith("_base64")}, verification,
        pca_explanation(payload),
        ["visualization", "report_markdown", "report_pdf", "presentation_pptx", "arrays_zip"],
    )
    return {**payload, "verification": verification, "calculation_record": record.model_dump()}

def compute_transform(request: TransformRequest) -> dict[str, Any]:
    """Apply a real 2x2 matrix transformation and return geometry for plotting."""
    try:
        matrix, fractions = parse_matrix_text(request.matrix_text)
        if matrix.shape not in {(2, 2), (3, 3)}:
            raise InputError("Transformation visualization needs a 2 x 2 or 3 x 3 real matrix.")
        if np.iscomplexobj(matrix):
            raise InputError("Transformation visualization needs a real matrix.")
        vector_array, _ = parse_matrix_text(request.vector_text)
        vector = vector_array.ravel()
        if vector.shape != (matrix.shape[0],):
            raise InputError(f"Enter one {matrix.shape[0]}D vector.")
        result = analyze_eigen(matrix, fractions)
    except (InputError, ValueError, ArithmeticError, np.linalg.LinAlgError) as exc:
        raise _bad_request(exc) from exc

    if matrix.shape == (2, 2):
        angles = np.linspace(0, 2 * np.pi, 97)
        circle = np.vstack([np.cos(angles), np.sin(angles)])
        ellipse = matrix @ circle
        grid_lines = []
        for value in range(-2, 3):
            vertical = np.array([[value, value], [-2, 2]], dtype=float)
            horizontal = np.array([[-2, 2], [value, value]], dtype=float)
            grid_lines.append(_matrix((matrix @ vertical).T))
            grid_lines.append(_matrix((matrix @ horizontal).T))
        basis = [matrix @ np.array([1.0, 0.0]), matrix @ np.array([0.0, 1.0])]
    else:
        circle = np.zeros((3, 1)); ellipse = np.zeros((3, 1)); grid_lines = []
        basis = [matrix[:, 0], matrix[:, 1]]

    def _effect(z):
        if abs(z.imag) > 1e-9:
            return "Complex eigenvalue: rotation/scaling in a plane; no real eigenvector direction for this pair."
        lam = z.real
        if lam > 1: return "Stretching (λ > 1)"
        if 0 < lam < 1: return "Shrinking (0 < λ < 1)"
        if abs(lam - 1) <= 1e-9: return "Unchanged eigenvector (λ = 1)"
        if abs(lam) <= 1e-9: return "Collapse to origin (λ = 0)"
        return "Direction reversal with scaling (λ < 0)"
    payload = {
        "dimension": int(matrix.shape[0]),
        "eigenvalue_effects": [_effect(z) for z in result.eigenvalues],
        "has_complex_eigenvalues": bool(np.any(np.abs(result.eigenvalues.imag) > 1e-9)),
        "matrix": _matrix(matrix),
        "vector": _vector(vector),
        "transformed_vector": _vector(matrix @ vector),
        "basis_e1": _vector(basis[0]),
        "basis_e2": _vector(basis[1]),
        "basis_e3": _vector(matrix[:, 2]) if matrix.shape == (3, 3) else None,
        "determinant": float(np.linalg.det(matrix)),
        "trace": float(np.trace(matrix)),
        "eigenvalues": [
            {"real": float(z.real), "imaginary": float(z.imag)} for z in result.eigenvalues
        ],
        "eigenvectors_real": _matrix(result.eigenvectors.real),
        "unit_circle": _matrix(circle.T),
        "transformed_circle": _matrix(ellipse.T),
        "transformed_grid": grid_lines,
        "notes": result.notes,
    }

    verification = verify_eigen(matrix, result.eigenvalues, result.residuals)
    record = create_record(
        "transform", request.model_dump(), payload, verification,
        transform_explanation(payload), ["visualization"],
    )
    return {**payload, "verification": verification, "calculation_record": record.model_dump()}


def compute_properties(request: MatrixRequest) -> dict[str, Any]:
    try:
        array, _values = parse_matrix_text(request.text)
    except (InputError, ValueError, ArithmeticError) as exc:
        raise _bad_request(exc) from exc
    result = identify_properties(array)
    record = create_record(
        "matrix_properties", {"text": request.text}, result,
        {"tolerance": result["tolerance"]},
        [f"Detected properties: {', '.join(result['properties'])}."],
        ["visualization"],
    )
    return {**result, "calculation_record": record.model_dump()}


def compute_matrix_tools(request: MatrixToolsRequest) -> dict[str, Any]:
    try:
        array, fractions = parse_matrix_text(request.text)
        result = matrix_tools(array, fractions, request.power)
    except (InputError, ValueError, ArithmeticError, np.linalg.LinAlgError) as exc:
        raise _bad_request(exc) from exc
    record = create_record(
        "matrix_tools", {"text": request.text, "power": request.power}, result,
        {"valid_operations": [name for name, op in result["operations"].items() if op["valid"]]},
        ["Only operations valid for the supplied matrix shape/rank are enabled."],
        ["visualization"],
    )
    return {**result, "calculation_record": record.model_dump()}

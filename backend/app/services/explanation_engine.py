"""Deterministic mathematical explanation engine.

Every step is generated from an actual centralized calculation record.
No external language model is required; one may remain optional later.
"""
from __future__ import annotations
from typing import Any

LEVELS = ("beginner", "academic", "expert")

def _step(number, title, formula, latex, what, why, substitution, result, meaning, next_step,
          input_data=None, output_data=None, verification=None, visualization=None, level="academic"):
    if level == "beginner":
        explanation = f"{what} Why: {why} Values: {substitution} Result: {result} Meaning: {meaning} Next: {next_step}"
    elif level == "expert":
        explanation = f"{formula} | {substitution} | {result} | {meaning}"
    else:
        explanation = (f"What is happening: {what} Why it is necessary: {why} "
                       f"Substitution: {substitution} Intermediate result: {result} "
                       f"Mathematical meaning: {meaning} What happens next: {next_step}")
    return {
        "step_number": number,
        "title": title,
        "formula": formula,
        "explanation": explanation,
        "what": what, "why": why, "substitution": substitution,
        "intermediate_result": result, "meaning": meaning, "next": next_step,
        "input": input_data or [],
        "output": output_data or [],
        "latex": latex,
        "verification": verification or {},
        "visualization": visualization or {},
        "level": level,
        "source": "deterministic_calculation_record",
    }

def _eigen_steps(result: dict, level: str) -> list[dict]:
    matrix = result.get("matrix", [])
    eigenvalues = result.get("eigenvalues", [])
    steps = [
        _step(1, "Construct the characteristic equation", "det(A-lambda I)=0",
              r"\det(A-\lambda I)=0",
              "Subtract lambda from the diagonal entries and calculate the determinant.",
              "A non-zero eigenvector exists only when A-lambda I is singular.",
              f"A = {matrix}",
              (result.get("exact") or {}).get("characteristic") or "characteristic polynomial computed numerically",
              "Roots of this polynomial are the eigenvalues.",
              "Solve the characteristic equation.",
              matrix, eigenvalues,
              {"residuals": [v.get("residual") for v in eigenvalues]},
              {"type": "eigenspace", "highlight_diagonal": True}, level),
        _step(2, "Solve for eigenvalues", "det(A-lambda I)=0",
              (result.get("exact") or {}).get("characteristic_latex") or r"\det(A-\lambda I)=0",
              "Find every lambda satisfying the characteristic equation.",
              "Each eigenvalue is a scaling factor for an invariant direction.",
              (result.get("exact") or {}).get("factored") or "numerical eigensolver",
              str([(v.get("real"), v.get("imaginary")) for v in eigenvalues]),
              "Positive, negative, zero and complex values describe stretch, reversal, collapse or rotation.",
              "Substitute each eigenvalue into A-lambda I.",
              matrix, eigenvalues, {}, {"type": "complex_plane"}, level),
        _step(3, "Find eigenvectors", "(A-lambda I)v=0", r"(A-\lambda I)v=0",
              "Row-reduce each shifted matrix and write the parametric solution.",
              "The null space of A-lambda I is the eigenspace.",
              "Substitute each computed lambda.",
              str(result.get("eigenvectors_real", [])),
              "Basis vectors span directions preserved by the transformation.",
              "Verify Av=lambda v.",
              eigenvalues, result.get("eigenvectors_real", []),
              {}, {"type": "eigenvector_graph"}, level),
        _step(4, "Verify the result", "Av=lambda v", r"Av=\lambda v,\quad r=\|Av-\lambda v\|_2",
              "Multiply A by each eigenvector and compare with lambda v.",
              "Verification proves the computed pairs satisfy the defining equation.",
              "Use the computed eigenvalues and eigenvectors.",
              f"residuals = {[v.get('residual') for v in eigenvalues]}",
              "Tiny residuals mean the numerical solution is reliable.",
              "Use diagonalization or visualization if valid.",
              eigenvalues, [], {"basis_explanation": result.get("basis_explanation", "")},
              {"type": "verification"}, level),
    ]
    return steps

def _pca_steps(result: dict, level: str) -> list[dict]:
    names = result.get("feature_names", [])
    return [
        _step(1, "Calculate feature means", "mu_j=(1/n)sum x_ij", r"\mu_j=\frac{1}{n}\sum_i x_{ij}",
              "Average each feature separately.",
              "PCA measures variation around the centre of the data.",
              f"features = {names}",
              f"mean = {result.get('mean', [])}",
              "The mean is the centre subtracted from every observation.",
              "Center the dataset.",
              result.get("observations", []), result.get("mean", []),
              {}, {"type": "scatter", "highlight_mean": True}, level),
        _step(2, "Center the dataset", "Xc=X-mu", r"X_c=X-\mu",
              "Subtract the feature mean from every observation.",
              "Centering makes covariance measure spread, not location.",
              f"mu = {result.get('mean', [])}",
              "centered matrix computed",
              "The data cloud is now centred at the origin.",
              "Form the covariance matrix.",
              result.get("observations", []),
              (result.get("pipeline") or {}).get("centered", []),
              {}, {"type": "centered_scatter"}, level),
        _step(3, "Form the covariance matrix", "C=(1/(n-1))Xc^T Xc",
              r"C=\frac{1}{n-1}X_c^TX_c",
              "Multiply the transposed centered matrix by itself and divide by n-1.",
              "Covariance records variance and co-variation between features.",
              "Use the actual centered observations.",
              f"C = {result.get('covariance', [])}",
              "Large off-diagonal values mean features move together.",
              "Diagonalize the covariance matrix.",
              [], result.get("covariance", []),
              {}, {"type": "covariance_heatmap"}, level),
        _step(4, "Find principal components", "Cv_i=lambda_i v_i", r"Cv_i=\lambda_i v_i",
              "Solve the eigenproblem for the covariance matrix, sorted descending.",
              "Eigenvectors are maximum-variance directions; eigenvalues are variance along them.",
              "Substitute the computed covariance matrix.",
              f"eigenvalues = {result.get('eigenvalues', [])}",
              f"Retained variance = {float(result.get('retained_percent', 0)):.6g}%.",
              "Project observations onto selected components.",
              result.get("covariance", []), result.get("components", []),
              {"checks": result.get("checks", {})},
              {"type": "principal_axes"}, level),
        _step(5, "Project and reconstruct", "Z=XcW, Xhat=ZW^T+mu",
              r"Z=X_cW,\quad \hat X=ZW^T+\mu",
              "Project onto selected components, then reconstruct in original units.",
              "This measures how much information the reduced representation keeps.",
              f"k = {result.get('k')}",
              f"MSE = {result.get('mse')}, RMSE = {result.get('rmse')}",
              "Retained variance is not classification accuracy.",
              "Verify residuals and interpret limitations.",
              result.get("scores", []), result.get("reconstruction", []),
              {"mse": result.get("mse"), "rmse": result.get("rmse")},
              {"type": "reconstruction"}, level),
    ]

def explain_record(record: Any, level: str = "academic") -> dict:
    if level not in LEVELS:
        raise ValueError(f"Explanation level must be one of {LEVELS}.")
    result = record.result if hasattr(record, "result") else record.get("result", {})
    calc_type = record.calculation_type if hasattr(record, "calculation_type") else record.get("calculation_type", "")
    if calc_type == "eigen":
        steps = _eigen_steps(result, level)
    elif calc_type == "pca":
        steps = _pca_steps(result, level)
    else:
        steps = [
            _step(1, "Explain calculation", calc_type, "",
                  "Summarize the stored calculation.",
                  "The explanation must come from the actual calculation record.",
                  str(record.input if hasattr(record, "input") else record.get("input", {})),
                  str(result)[:500],
                  "Deterministic record-based explanation.",
                  "Inspect verification and outputs.",
                  [], [], record.verification if hasattr(record, "verification") else {},
                  {"type": "summary"}, level)
        ]
    return {
        "record_id": record.id if hasattr(record, "id") else record.get("id"),
        "calculation_type": calc_type,
        "level": level,
        "engine": "deterministic",
        "external_language_model_required": False,
        "steps": steps,
    }

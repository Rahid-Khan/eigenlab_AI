"""Independent verification with SciPy and scikit-learn."""
import numpy as np
from sklearn.decomposition import PCA as SklearnPCA
from .numerical_engine import scipy_agrees

def verify_eigen(matrix, eigenvalues, residuals) -> dict:
    return {
        "max_relative_residual": float(np.max(residuals)) if len(residuals) else 0.0,
        "residuals_tiny": bool(np.max(residuals) < 1e-8) if len(residuals) else True,
        "scipy_spectrum_agrees": scipy_agrees(matrix, eigenvalues),
    }

def verify_pca(transformed_input, eigenvalues, shares, components) -> dict:
    # An independent full SVD also works when individual tied directions rotate.
    model = SklearnPCA(n_components=min(transformed_input.shape), svd_solver="full").fit(transformed_input)
    reference_values = np.zeros(len(eigenvalues))
    reference_values[:len(model.explained_variance_)] = model.explained_variance_
    reference_shares = np.zeros(len(shares))
    reference_shares[:len(model.explained_variance_ratio_)] = model.explained_variance_ratio_
    scale = float(np.max(eigenvalues))
    checks = {}
    boundaries = np.flatnonzero((eigenvalues[:-1] - eigenvalues[1:]) > 1e-7 * scale) + 1
    groups = np.split(np.arange(len(eigenvalues)), boundaries)
    tied_subspaces = []
    for group in groups:
        if len(group) < 2 or eigenvalues[group[-1]] <= 1e-7 * scale:
            continue
        if group[-1] >= len(model.components_):
            tied_subspaces.append(False)
            continue
        basis = components[:, group]
        reference_basis = model.components_[group].T
        tied_subspaces.append(np.allclose(basis @ basis.T, reference_basis @ reference_basis.T, atol=1e-6))
    if tied_subspaces:
        checks["Tied positive eigenspaces agree with SVD"] = all(tied_subspaces)
    return {
        "sklearn_eigenvalues_agree": bool(np.allclose(eigenvalues / scale, reference_values / scale, rtol=1e-7, atol=1e-10)),
        "sklearn_variance_shares_agree": bool(np.allclose(shares, reference_shares, rtol=1e-7, atol=1e-10)),
        **checks,
    }

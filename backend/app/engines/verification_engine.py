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

def verify_pca(data, eigenvalues, shares, standardized_scale) -> dict:
    # sklearn centers internally. For standardized PCA, pass already scaled
    # centered-equivalent data by dividing by the chosen scale first.
    X = data / standardized_scale
    model = SklearnPCA(n_components=min(X.shape)).fit(X)
    reference_values = np.zeros(len(eigenvalues))
    reference_values[:len(model.explained_variance_)] = model.explained_variance_
    reference_shares = np.zeros(len(shares))
    reference_shares[:len(model.explained_variance_ratio_)] = model.explained_variance_ratio_
    return {
        "sklearn_eigenvalues_agree": bool(np.allclose(eigenvalues, reference_values, rtol=1e-7, atol=1e-10)),
        "sklearn_variance_shares_agree": bool(np.allclose(shares, reference_shares, rtol=1e-7, atol=1e-10)),
    }

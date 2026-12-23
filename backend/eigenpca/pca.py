"""PCA with centering, optional standardization, reconstruction and checks."""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

from .validation import InputError, validate_observations


@dataclass
class PCAResult:
    data: np.ndarray
    mean: np.ndarray
    sample_sd: np.ndarray
    scale: np.ndarray
    standardized: bool
    transformed_input: np.ndarray  # centered (and scaled if requested)
    covariance: np.ndarray
    eigenvalues: np.ndarray
    components: np.ndarray  # columns, sorted by decreasing variance
    shares: np.ndarray
    cumulative: np.ndarray
    k: int
    target: float
    scores: np.ndarray
    reconstruction: np.ndarray  # original units
    residuals_data: np.ndarray  # original - reconstruction
    mse: float
    rmse: float
    total_squared_error: float
    retained_share: float
    method: str
    checks: dict[str, bool]
    eigen_residual: float
    notes: list[str] = field(default_factory=list)

    @property
    def n(self) -> int:
        return self.data.shape[0]

    @property
    def d(self) -> int:
        return self.data.shape[1]

    @property
    def storage(self) -> dict[str, int | float]:
        scores, weights = self.n * self.k, self.d * self.k
        scales = self.d if self.standardized else 0
        raw, stored = self.n * self.d, scores + weights + self.d + scales
        return {
            "original_values": raw,
            "scores_values": scores,
            "component_weights": weights,
            "means": self.d,
            "scales": scales,
            "total_stored_values": stored,
            "storage_saving_percent": 100 * (1 - stored / raw),
        }


def _fix_signs(components: np.ndarray) -> np.ndarray:
    components = components.copy()
    for j in range(components.shape[1]):
        column = components[:, j]
        pivot = int(np.argmax(np.abs(column)))
        if column[pivot] < 0:
            components[:, j] = -column
    return components


def choose_k(shares: np.ndarray, target: float) -> int:
    if not (0 < target <= 1):
        raise InputError("The variance target must be greater than 0% and at most 100%.")
    cumulative = np.cumsum(shares)
    return int(np.searchsorted(cumulative, target - 1e-12) + 1)


def analyze_pca(array, k: int | None = None, target: float = 0.90, standardize: bool = False) -> PCAResult:
    data = validate_observations(array)
    n, d = data.shape
    if k is not None and not (1 <= int(k) <= d):
        raise InputError(f"k must be between 1 and the number of features ({d}).")
    if not (0 < target <= 1):
        raise InputError("The variance target must be greater than 0% and at most 100%.")

    mean = data.mean(axis=0)
    constant = np.all(data == data[0], axis=0)
    mean[constant] = data[0, constant]
    centered = data - mean
    magnitudes = np.max(np.abs(centered), axis=0)
    normalized = centered / np.where(constant, 1, magnitudes)
    sample_sd = magnitudes * np.sqrt(np.sum(normalized**2, axis=0) / (n - 1))
    if standardize and np.any(constant):
        cols = ", ".join(str(i + 1) for i in np.where(constant)[0])
        raise InputError(
            f"Feature(s) {cols} are constant, so standardization would divide by zero. "
            "Remove constant features or turn standardization off."
        )
    scale = sample_sd.copy() if standardize else np.ones(d)
    if standardize and np.any(sample_sd == 0):
        raise InputError("A sample standard deviation is too small for floating-point arithmetic. Rescale the data.")
    X = centered / scale
    covariance = X.T @ X / (n - 1)

    total_variance = float(np.trace(covariance))
    if np.all(constant):
        raise InputError(
            "Total variance is zero, so explained-variance percentages are undefined. "
            "At least one feature must vary."
        )
    if not np.isfinite(total_variance) or total_variance <= 0:
        raise InputError("Total variance is outside the floating-point range. Rescale the data.")

    # Wide data: SVD of the centered matrix avoids forming a large covariance
    # eigendecomposition as the primary path.  full_matrices=True still gives
    # a complete d x d component basis for reconstruction.
    if d > n:
        _, singular, vt = np.linalg.svd(X, full_matrices=True)
        eigenvalues = np.zeros(d)
        eigenvalues[: len(singular)] = singular**2 / (n - 1)
        components = vt.T
        method = "SVD of the centered data matrix (wide-data path)"
    else:
        eigenvalues, components = np.linalg.eigh(covariance)
        order = np.argsort(eigenvalues)[::-1]
        eigenvalues = eigenvalues[order]
        components = components[:, order]
        method = "Eigendecomposition of the sample covariance matrix (eigh)"

    # Scale-aware tolerance for tiny negative eigenvalues from rounding.
    tolerance = 1e-10 * max(float(np.max(np.abs(eigenvalues))), 1e-300)
    if float(np.min(eigenvalues)) < -tolerance:
        raise ArithmeticError("A covariance eigenvalue is significantly negative; check the input scaling.")
    eigenvalues = np.maximum(eigenvalues, 0.0)
    components = _fix_signs(components)

    shares = eigenvalues / eigenvalues.sum()
    cumulative = np.cumsum(shares)
    chosen_k = int(k) if k is not None else choose_k(shares, target)
    W = components[:, :chosen_k]
    scores = X @ W
    reconstructed_transformed = scores @ W.T
    reconstruction = reconstructed_transformed * scale + mean
    residuals_data = data - reconstruction
    total_squared_error = float(np.sum(residuals_data**2))
    mse = float(np.mean(residuals_data**2))
    rmse = float(np.sqrt(mse))

    # Independent checks: eigen residuals, orthogonality, SVD spectrum, and
    # discarded variance identity in transformed units.
    covariance_scale = np.max(np.abs(covariance))
    scaled_covariance = covariance / covariance_scale
    eigen_residual = float(np.linalg.norm(scaled_covariance @ components - components * (eigenvalues / covariance_scale))
                           / np.linalg.norm(scaled_covariance))
    if d <= n:
        singular = np.linalg.svd(X, compute_uv=False)
    svd_eigenvalues = np.pad(singular**2 / (n - 1), (0, d - len(singular)))
    discarded = float(np.sum((X - reconstructed_transformed) ** 2) / (n - 1))
    checks = {
        "Eigenpair residuals are tiny": eigen_residual < 1e-8,
        "Components are orthonormal": bool(np.allclose(components.T @ components, np.eye(d), atol=1e-8)),
        "Eigenvalues agree with SVD": bool(np.allclose(eigenvalues, svd_eigenvalues, rtol=1e-7, atol=tolerance)),
        "Discarded variance matches reconstruction error": bool(
            np.isclose(discarded, eigenvalues[chosen_k:].sum(), rtol=1e-7, atol=max(tolerance, 1e-12))
        ),
    }

    notes: list[str] = []
    if np.any(constant):
        cols = ", ".join(str(i + 1) for i in np.where(constant)[0])
        notes.append(f"Feature(s) {cols} are constant. They add no variance and should normally be removed.")
    rank = int(np.linalg.matrix_rank(X))
    if rank < d:
        notes.append(
            f"The centered data have rank {rank} of {d}; the remaining component directions carry zero variance."
        )
    if chosen_k < d and abs(eigenvalues[chosen_k - 1] - eigenvalues[chosen_k]) <= max(tolerance, 1e-12):
        notes.append(
            "Tied eigenvalues sit at the k cutoff. Individual directions inside the tied subspace can rotate; "
            "compare subspaces, not single arrows."
        )
    notes.append("Eigenvector signs are arbitrary: flipping a component flips its scores but not the reconstruction.")
    if standardize:
        notes.append("Standardization gives every feature equal weight; use it only when different units/scales justify that choice.")
    else:
        notes.append("No standardization: features with larger numerical scale can dominate the first component.")

    return PCAResult(
        data=data,
        mean=mean,
        sample_sd=sample_sd,
        scale=scale,
        standardized=standardize,
        transformed_input=X,
        covariance=covariance,
        eigenvalues=eigenvalues,
        components=components,
        shares=shares,
        cumulative=cumulative,
        k=chosen_k,
        target=target,
        scores=scores,
        reconstruction=reconstruction,
        residuals_data=residuals_data,
        mse=mse,
        rmse=rmse,
        total_squared_error=total_squared_error,
        retained_share=float(shares[:chosen_k].sum()),
        method=method,
        checks=checks,
        eigen_residual=eigen_residual,
        notes=notes,
    )

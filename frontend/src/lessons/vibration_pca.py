"""Reproduce and verify the two-sensor PCA case study with NumPy."""

import argparse
from pathlib import Path

import numpy as np


def main(k: int) -> None:
    # Each row is one time window. Both sensors report RMS vibration in mm/s.
    source = Path(__file__).resolve().parents[3] / "datasets" / "vibration-eight.csv"
    readings = np.loadtxt(source, delimiter=",")
    mean = readings.mean(axis=0)
    centered = readings - mean
    covariance = centered.T @ centered / (len(readings) - 1)

    eigenvalues, vectors = np.linalg.eigh(covariance)
    order = np.argsort(eigenvalues)[::-1]
    eigenvalues, vectors = eigenvalues[order], vectors[:, order]
    vectors *= np.where(vectors[0, :] < 0, -1, 1)

    basis = vectors[:, :k]
    scores = centered @ basis
    reconstructed = scores @ basis.T + mean
    squared_error = np.sum((readings - reconstructed) ** 2)
    retained = eigenvalues[:k].sum() / eigenvalues.sum()
    stored_values = scores.size + basis.size + mean.size

    # Verify Av = λv, orthonormality, the independent SVD spectrum,
    # and the correspondence between discarded variance and reconstruction error.
    singular = np.linalg.svd(centered, compute_uv=False)
    np.testing.assert_allclose(covariance @ vectors, vectors * eigenvalues)
    np.testing.assert_allclose(vectors.T @ vectors, np.eye(2), atol=1e-14)
    np.testing.assert_allclose(eigenvalues, singular**2 / (len(readings) - 1))
    np.testing.assert_allclose(squared_error / (len(readings) - 1), eigenvalues[k:].sum(), atol=1e-14)

    print("Mean:", mean)
    print("Centered readings:\n", centered)
    print("Sample covariance:\n", covariance)
    print("Eigenvalues:", eigenvalues)
    print("Eigenvectors (columns):\n", vectors)
    print("Scores:\n", scores)
    print("Reconstructed readings:\n", reconstructed)
    print(f"Retained variance: {retained:.1%}")
    print(f"Reconstruction MSE: {squared_error / readings.size:.6g} (mm/s)^2")
    print(f"Stored values, including PCA model: {stored_values} vs {readings.size} raw")
    print("All four verification checks passed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--components", type=int, choices=(1, 2), default=1)
    main(parser.parse_args().components)

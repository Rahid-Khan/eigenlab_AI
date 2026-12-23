# Group 5 — Eigenvalues, Eigenvectors and PCA

**Course:** Linear Algebra — BS Computer Science (AI)  
**Group leader:** Faizul Hasnain  
**Members / roll numbers:** [Fill in actual names and roll numbers]

## Problem and assumptions

Can 2 feature(s) be summarized with 1 principal component(s) while retaining
90.00% of the sample variance? Units: mm/s.
The calculation uses mean centering, sample covariance with denominator n - 1, and
no standardization.
The supplied classroom example is synthetic; it does not establish real fault-detection performance.

## Method

1. Compute each feature mean and subtract it from every observation.
2. Keep the original scale.
3. Form the sample covariance matrix C = X^T X / (n - 1).
4. Solve C v = lambda v. Each eigenvalue is the variance along its unit eigenvector.
5. Sort components by decreasing eigenvalue, project with Z = X W, and reconstruct with Z W^T.
6. Restore the original scale and mean before measuring MSE and RMSE.

Numerical method: Eigendecomposition of the sample covariance matrix (eigh).

## Results

- Observations: 4; features: 2; retained components k: 1
- Retained variance: 90.0000%
- MSE: 0.25; RMSE: 0.5; total squared error: 2

### Variance by component

| Component | Eigenvalue | Explained % | Cumulative % |
| --- | --- | --- | --- |
| PC1 | 6 | 90 | 90 |
| PC2 | 0.666667 | 10 | 100 |

### Observations

| Sensor A | Sensor B |
| --- | --- |
| 1 | 2 |
| 2 | 1 |
| 4 | 5 |
| 5 | 4 |

### Centered data

| Sensor A | Sensor B |
| --- | --- |
| -2 | -1 |
| -1 | -2 |
| 1 | 2 |
| 2 | 1 |

### Covariance matrix

| Sensor A | Sensor B |
| --- | --- |
| 3.33333 | 2.66667 |
| 2.66667 | 3.33333 |

### Component directions (columns)

| PC1 | PC2 |
| --- | --- |
| 0.707107 | 0.707107 |
| 0.707107 | -0.707107 |

### Scores

| PC1 |
| --- |
| -2.12132 |
| -2.12132 |
| 2.12132 |
| 2.12132 |

### Reconstruction in original units

| Sensor A | Sensor B |
| --- | --- |
| 1.5 | 1.5 |
| 1.5 | 1.5 |
| 4.5 | 4.5 |
| 4.5 | 4.5 |

## Independent verification

- PASS: Eigenpair residuals are tiny
- PASS: Components are orthonormal
- PASS: Eigenvalues agree with SVD
- PASS: Discarded variance matches reconstruction error
- Relative eigen residual: 3.678e-17

## Interpretation and limitations

- Eigenvector signs are arbitrary: flipping a component flips its scores but not the reconstruction.
- No standardization: features with larger numerical scale can dominate the first component.
- Retained variance is not classification accuracy. A fault visible only in a discarded
  component can disappear after reduction.
- Fit means, scales and directions on training data only, then reuse them unchanged on
  validation and test data.
- Storage comparison must include scores, means, scales (if used) and component weights;
  file metadata is not part of that count.

## Reproducibility

Run `python -m pytest -q`, then launch the app with the supplied Windows launcher or
`streamlit run app.py`. Exported CSV arrays accompany this report in the application download.

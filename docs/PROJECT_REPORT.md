# EigenLab AI

## Eigenvalues and Eigenvectors and Their Applications

Linear Algebra · Seventh semester · Group 5 · Group leader Faizul Hasnain

### Abstract and objective

This project demonstrates how principal component analysis (PCA) extracts features, reduces dimensions, and compresses numerical representations. An eight-window synthetic vibration dataset provides an example that can be checked by hand or in the application.

### Problem and mathematical model

Two sensors measure vibration on the same machine in mm/s. The objective is to estimate both readings from fewer scores per window. PCA first subtracts each feature mean to form Xc and computes the sample covariance C = XcᵀXc / (n − 1). Then Cv = λv gives the principal directions v and their variances λ. Order these directions by descending variance. With the leading directions in W, use T = XcW for scores and X̂ = TWᵀ + μ for reconstruction. Standardized inputs are rescaled before adding the mean.

### Implementation

React and TypeScript provide the workspaces. FastAPI serves calculations with NumPy, SciPy, and SymPy. Small rational matrices support exact characteristic polynomials and row reduction where tractable. The PCA laboratory exposes the intermediate arrays, and the sample Python script reads the same dataset as the frontend. The app runs locally without external services.

### Case study and results

The canonical dataset is `datasets/vibration-eight.csv`. Its sensor means are both 5.25. The sample covariance is [[55.5, 51.5], [51.5, 55.5]]/7. Eigenvalues are 107/7 and 4/7. The corresponding unit directions can be written as (1, 1)/√2 and (1, −1)/√2.

| Components | Retained variance | Reconstruction MSE (mm/s)² | Values stored with model |
| --- | ---: | ---: | ---: |
| 1 | 96.3964% | 0.25 | 12 of 16 |
| 2 | 100% | Approximately 0 | 22 of 16 |

One component reduces the number of features per window from two to one. The eight scores, two weights, and two means use 25% fewer numerical values than the original data. This count measures the representation size before file-format overhead.

### Verification and limitations

Verify eigenpairs with Av − λv and compare the covariance spectrum independently with eigenvalues obtained from squared singular values divided by seven. With one component, the total squared error is 4 and discarded variance equals 4/7. With two components, the reconstruction matches the inputs to numerical precision.

Repeated eigenvalues can admit different orthonormal bases, and defective matrices can have fewer independent eigenvectors than their algebraic multiplicity. Very large or ill-conditioned matrices require numerical analysis. The example uses synthetic readings. The scores can be monitoring inputs, but a fault detector would require real labeled data and validation. Sensor disagreement may carry useful information even if its variance is small.

### References

- I. T. Jolliffe and J. Cadima, “Principal component analysis: a review and recent developments,” *Philosophical Transactions of the Royal Society A*, 2016. DOI 10.1098/rsta.2015.0202.
- NumPy and SciPy linear algebra documentation. The implementation uses symmetric eigendecomposition and singular values for independent checks.

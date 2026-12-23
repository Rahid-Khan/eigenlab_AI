# Limitations

- The main solver computes numerical eigenvalues and optional unit right eigenvectors for finite, square real or complex matrices. Rectangular inputs have no ordinary eigenvalues.
- The full-spectrum endpoint defaults to order 512 for eigenvalues or 256 when requesting eigenvectors. The size selector creates matrices up to order 20. Larger matrices can be pasted directly into the grid, which shows 20 rows and columns at a time. Eigenvector responses require quadratic storage.
- Interactive calculations have input and concurrency limits. Cancelling the browser request prevents stale results. An already-running numerical kernel finishes on the server.
- Arithmetic uses double precision. Near-defective or severely ill-conditioned problems can have sensitive eigenvalues even when computed eigenpairs have small residuals. Inputs and results must fit the representable floating-point range. The parser also bounds individual expression length, complexity, and exponents.
- The PCA case uses eight synthetic vibration windows. Reconstruction error measures the accuracy of the compressed representation. Assessing fault detection would require a suitable dataset and separate model validation.
- Older classroom API endpoints maintain their existing parser and symbolic-size limits.

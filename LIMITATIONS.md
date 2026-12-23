# Limitations

- The main solver computes numerical eigenvalues and optional unit right eigenvectors for finite, square real or complex matrices. Rectangular inputs have no ordinary eigenvalues.
- Matrix order is limited by available memory and execution time. The optional eigenvectors require quadratic storage. General dense eigensolvers also become slower as order increases.
- Arithmetic uses double precision. Near-defective or severely ill-conditioned problems can have sensitive eigenvalues even when computed eigenpairs have small residuals. Inputs and results must fit the representable floating-point range. The parser also bounds individual expression length, complexity, and exponents.
- The PCA case uses eight synthetic vibration windows. Reconstruction error measures the accuracy of the compressed representation. Assessing fault detection would require a suitable dataset and separate model validation.
- Older classroom API endpoints maintain their existing parser and symbolic-size limits.

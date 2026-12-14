# EigenLab AI — Phase 16 Comprehensive Testing

Mandatory mathematical cases (backend/tests/test_phase16.py): distinct real
(5,2), complex (±i), repeated 3,3 with two independent eigenvectors, defective
Jordan block (algebraic 2, geometric 1, non-diagonalizable), singular (5,0),
negative (-2,-5), irrational (1±√5)/2, zero matrix, 3x3 triangular (2,3,5),
PCA regression (6, 2/3, 90%, MSE 0.25, full reconstruction ~0).

Additional validation: empty matrix, invalid strings, non-square input,
incorrect fractions, zero denominator, missing values, constant dataset,
single observation, single feature (bug found and fixed in projection chart),
more features than observations, large 30x30 matrix, very small/large values,
ill-conditioned Hilbert matrix, invalid component count, invalid upload,
repeated calculations, cancellation, export failure. Browser refresh and
backend health covered by Playwright; backend disconnection shows health
warning and presentation offline fallback.

Independent verification: sum lambda = trace, product lambda = determinant,
Av = lambda v residuals; PCA V^T V = I, lambda_i = sigma_i^2/(n-1).
Compared against NumPy, SciPy, SymPy and scikit-learn, accounting for sign,
phase, ordering and repeated eigenspaces.

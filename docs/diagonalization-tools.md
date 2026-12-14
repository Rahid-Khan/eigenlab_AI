# EigenLab AI — Phase 6 Diagonalization and Matrix Tools

When mathematically valid and well-conditioned, the app displays
A = PDP^-1 with eigenvector matrix P, diagonal eigenvalue matrix D, inverse
P^-1, multiplication stage PD, reconstructed PDP^-1, absolute/relative
reconstruction error and conditioning warnings. Defective or ill-conditioned
matrices are not presented as reliably diagonalizable.

Matrix tools endpoint: POST /api/matrix/tools. Operations: determinant,
trace, rank, inverse, transpose, matrix power A^n, null space ker(A),
characteristic polynomial det(λI−A), SVD UΣVᵀ and spectral radius max|λ|.
Only operations valid for the supplied shape/rank are enabled; invalid
operations return a clear reason (for example determinant on a rectangular
matrix or inverse of a singular matrix).

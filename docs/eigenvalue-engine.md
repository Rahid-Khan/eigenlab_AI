# EigenLab AI — Phase 4 Complete Eigenvalue Calculation Engine

## Foundation
Av = λv, where A is the input square matrix, v is a nonzero eigenvector,
λ is the associated eigenvalue and I is the identity matrix. The app derives
Av−λv=0, Av−λIv=0, (A−λI)v=0 and det(A−λI)=0 with KaTeX rendering.

## Automatic characteristic equation
For every supported square matrix the backend generates: original matrix,
identity matrix, λI, A−λI, determinant, determinant expansion (explicit for
2×2), simplified polynomial, factorization, roots with multiplicities, and
residual verification. Example A=[[4,2],[1,3]] generates
(4−λ)(3−λ)−(2)(1)=0, λ²−7λ+10=0, (λ−5)(λ−2)=0, boxed λ₁=5, λ₂=2.
All stages are computed from the input matrix, never hardcoded.

## Solving coverage
Linear: direct algebra. Quadratic: factorization/quadratic formula. Cubic and
quartic: exact roots where practical with numerical verification. Higher
degree: numerical roots and symbolic representations; exact radicals are not
promised for arbitrary higher-degree polynomials. Repeated roots use exact
multiplicity analysis; complex and irrational roots are preserved.

## Modes
Educational mode: exact fractions, symbolic expressions, determinant
expansion, RREF row operations and explanations.
Performance mode: optimized numerical computation, configurable precision,
stability warnings, verification metrics, concise results, and SciPy sparse
Arnoldi subset solving for large sparse matrices within documented limits.

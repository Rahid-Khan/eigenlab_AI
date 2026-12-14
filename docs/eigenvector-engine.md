# EigenLab AI — Phase 5 Complete Eigenvector Calculation Engine

For each eigenvalue the app substitutes λ into A−λI, builds the homogeneous
system and augmented matrix, performs Gaussian elimination to RREF, identifies
pivot/free variables, writes the parametric solution, constructs the basis,
normalizes vectors and verifies Av=λv with absolute residual
r=||Av−λv||₂ and scale-aware relative residual
r/((||A||+|λ|)||v||).

Default example: λ=5 gives −x+2y=0, x−2y=0, x=2y, v₁=[2,1]ᵀ,
normalized v̂₁=(1/√5)[2,1]ᵀ, Av=[10,5]ᵀ=5v. λ=2 gives x+y=0, v₂=[−1,1]ᵀ.

Advanced cases classified dynamically: distinct/repeated/zero/negative/complex
and conjugate-pair eigenvalues, multiple independent eigenvectors, algebraic
and geometric multiplicity, defective, diagonalizable, non-diagonalizable,
nearly defective, singular and orthogonal eigenvectors. When a complete
reliable basis does not exist the app explains why. For exact small matrices,
Jordan form and generalized eigenvectors are provided when SymPy supports them.

# Mathematics

## Eigenvalues and eigenvectors
Av = λv, v ≠ 0. λ is eigenvalue, v eigenvector. Derivation: Av − λv = 0, Av − λIv = 0, (A − λI)v = 0, nontrivial solution requires det(A − λI) = 0.
Default A=[[4,2],[1,3]]: (4−λ)(3−λ)−2 = λ²−7λ+10 = (λ−5)(λ−2); λ=5,2; v=(2,1), (−1,1).
Sum λ = trace(A), product λ = det(A). λ>1 stretch, 0<λ<1 shrink, λ=1 unchanged, λ=0 collapse, λ<0 reversal, complex pair rotation+scaling.
Algebraic multiplicity = root multiplicity; geometric = eigenspace dimension. Defective when geometric < algebraic. Diagonalization A=PDP⁻¹ only with complete well-conditioned eigenbasis.

## PCA
Mean μ, centered Xc=X−μ, optional standardization, covariance C=XcᵀXc/(n−1), Cv=λv sorted descending, EVR=λᵢ/Σλ, scores Z=XcW, reconstruction X̂=ZWᵀ+μ, MSE=mean((X−X̂)²).
Vibration example: means 3,3; C=[[10/3,8/3],[8/3,10/3]]; λ=6,2/3; PC1 90%; MSE 0.25.
Verification: residuals, VᵀV=I, λᵢ=σᵢ²/(n−1), discarded-variance identity.
Retained variance is not accuracy. Fit preprocessing/PCA on training data only.

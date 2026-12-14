# Viva Questions and Answers

55 questions with short answers and detailed explanations.

## 1. What is an eigenvalue?
**Short answer:** A scalar λ with Av=λv for nonzero v.
**Explanation:** It measures scaling along an invariant direction: stretch, shrink, flip or collapse.

## 2. What is an eigenvector?
**Short answer:** A nonzero vector keeping its direction under A.
**Explanation:** Only its length/sign changes by λ; it lies on an invariant line.

## 3. Why must v be nonzero?
**Short answer:** Zero satisfies Av=λv for every λ.
**Explanation:** Excluding zero makes λ meaningful and specific to A.

## 4. What is the characteristic equation?
**Short answer:** det(A−λI)=0.
**Explanation:** Nontrivial solutions of (A−λI)v=0 exist only when the determinant is zero.

## 5. What is the characteristic polynomial?
**Short answer:** det(A−λI) as a polynomial in λ.
**Explanation:** Its roots are eigenvalues; degree equals matrix size.

## 6. For A=[[4,2],[1,3]], what are eigenvalues?
**Short answer:** 5 and 2.
**Explanation:** λ²−7λ+10=(λ−5)(λ−2).

## 7. Eigenvector for λ=5 above?
**Short answer:** (2,1) direction.
**Explanation:** −x+2y=0 so x=2y.

## 8. Eigenvector for λ=2 above?
**Short answer:** (−1,1) direction.
**Explanation:** x+y=0.

## 9. Sum of eigenvalues equals?
**Short answer:** Trace of A.
**Explanation:** Check: 5+2=7=4+3.

## 10. Product of eigenvalues equals?
**Short answer:** Determinant of A.
**Explanation:** Check: 5×2=10=12−2.

## 11. What does determinant zero mean?
**Short answer:** Singular matrix, λ=0 exists.
**Explanation:** Columns linearly dependent; transformation collapses volume to zero.

## 12. Rotation matrix eigenvalues?
**Short answer:** i and −i for 90° rotation.
**Explanation:** No real eigenvector direction; complex pair means rotation+scaling.

## 13. Repeated eigenvalue example?
**Short answer:** 3I has λ=3,3.
**Explanation:** Two independent eigenvectors; still diagonalizable.

## 14. Defective matrix?
**Short answer:** Geometric multiplicity < algebraic.
**Explanation:** Jordan block [[1,1],[0,1]]: algebraic 2, geometric 1, non-diagonalizable.

## 15. Algebraic multiplicity?
**Short answer:** Root multiplicity in characteristic polynomial.
**Explanation:** Counts how many times λ appears as root.

## 16. Geometric multiplicity?
**Short answer:** Dimension of eigenspace.
**Explanation:** Number of independent eigenvectors for λ.

## 17. When is A diagonalizable?
**Short answer:** Complete independent eigenbasis exists.
**Explanation:** Then A=PDP⁻¹ with eigenvector columns in P.

## 18. What is D in diagonalization?
**Short answer:** Diagonal matrix of eigenvalues.
**Explanation:** Order must match columns of P.

## 19. Why check condition of P?
**Short answer:** Ill-conditioned P makes reconstruction sensitive.
**Explanation:** Small errors amplify through P⁻¹.

## 20. Geometric meaning λ>1?
**Short answer:** Stretching.
**Explanation:** Vector lengthens along eigenvector direction.

## 21. 0<λ<1?
**Short answer:** Shrinking.
**Explanation:** Direction preserved, length reduced.

## 22. λ negative?
**Short answer:** Direction reversal.
**Explanation:** Vector flips to opposite ray, scaled by |λ|.

## 23. λ=0?
**Short answer:** Collapse onto lower dimension.
**Explanation:** That direction maps to zero; matrix singular.

## 24. Unit circle under matrix?
**Short answer:** Becomes ellipse generally.
**Explanation:** Eigenvectors give natural axes when symmetric.

## 25. Symmetric matrix eigenvalues?
**Short answer:** Always real, orthogonal eigenvectors.
**Explanation:** Spectral theorem; covariance matrices are symmetric.

## 26. What is covariance?
**Short answer:** C=XcᵀXc/(n−1).
**Explanation:** Diagonal variances, off-diagonal co-variation.

## 27. Why center data in PCA?
**Short answer:** PCA directions should describe variation around mean.
**Explanation:** Without centering, first component may point to mean instead.

## 28. Why divide by n−1?
**Short answer:** Sample covariance unbiased estimator.
**Explanation:** Eigenvectors unchanged by positive scalar, eigenvalues scale.

## 29. What is a principal component?
**Short answer:** Covariance eigenvector direction.
**Explanation:** PC1 maximum variance, PC2 next orthogonal maximum.

## 30. Explained variance ratio?
**Short answer:** λᵢ/Σλ.
**Explanation:** Share of total sample variance along PCi.

## 31. Vibration example PC1?
**Short answer:** 90% variance, λ₁=6.
**Explanation:** λ₂=2/3, total 20/3, 6/(20/3)=0.9.

## 32. Scores Z?
**Short answer:** Z=XcW projections onto components.
**Explanation:** Coordinates of observations in reduced space.

## 33. Reconstruction formula?
**Short answer:** X̂=ZWᵀ+μ.
**Explanation:** Maps scores back to original feature space approximately.

## 34. Reconstruction MSE example?
**Short answer:** 0.25 (mm/s)².
**Explanation:** Windows rebuild to 1.5/4.5 rows; SSE=2 over 8 values.

## 35. Full reconstruction error?
**Short answer:** Approximately zero when k=d.
**Explanation:** All components retain complete information.

## 36. Feature extraction vs selection?
**Short answer:** PCA creates new combined features.
**Explanation:** It does not merely pick original columns.

## 37. Dimensionality reduction benefit?
**Short answer:** Less storage, visualization, noise reduction.
**Explanation:** Trade-off is information loss in discarded components.

## 38. Storage saving condition example?
**Short answer:** n scores + 4 model values vs 2n readings.
**Explanation:** Saving begins when n>4 in vibration example.

## 39. Standardization when?
**Short answer:** When feature scales/units differ greatly.
**Explanation:** Otherwise large-scale feature dominates variance.

## 40. Missing values handling?
**Short answer:** Explicit reject, drop or mean-impute.
**Explanation:** Never silently imputed in EigenLab.

## 41. Constant feature problem?
**Short answer:** Zero variance; standardization divides by zero.
**Explanation:** Remove it or disable standardization.

## 42. More features than observations?
**Short answer:** SVD wide-data path used.
**Explanation:** At most n−1 nonzero eigenvalues after centering.

## 43. PCA and classification accuracy?
**Short answer:** Not guaranteed to improve.
**Explanation:** Iris demo measured 91.11% before, 88.89% after on same split.

## 44. Data leakage in PCA ML?
**Short answer:** Fit scaler/PCA on training data only.
**Explanation:** Fitting on test data leaks information and inflates results.

## 45. Image compression with PCA?
**Short answer:** Components approximate image rows/channels.
**Explanation:** Slider trades components vs PSNR/storage.

## 46. PSNR meaning?
**Short answer:** Peak signal-to-noise ratio of reconstruction.
**Explanation:** Higher is closer to original.

## 47. Python libraries used?
**Short answer:** NumPy, SciPy, SymPy, scikit-learn, FastAPI.
**Explanation:** React/TypeScript frontend; ReportLab/pptx exports.

## 48. How verify Av=λv?
**Short answer:** Residual ‖Av−λv‖ absolute and relative.
**Explanation:** Scale-aware tolerance avoids false pass/fail.

## 49. Verify PCA independently?
**Short answer:** VᵀV=I and λᵢ=σᵢ²/(n−1) via SVD.
**Explanation:** Also compare scikit-learn explained variance.

## 50. Eigenvector sign ambiguity?
**Short answer:** v and −v are both valid.
**Explanation:** Comparisons must allow sign/phase differences.

## 51. Numerical limitations?
**Short answer:** Rounding, ill-conditioning, repeated roots sensitivity.
**Explanation:** Exact steps limited to small rational matrices; approximations labelled.

## 52. Why no eval in parser?
**Short answer:** Security: arbitrary code execution risk.
**Explanation:** Restricted AST whitelist allows only safe math expressions.

## 53. Real-world AI applications?
**Short answer:** Compression, denoising, visualization, preprocessing.
**Explanation:** Also eigenfaces, recommender systems, anomaly detection with care.

## 54. Retained variance = accuracy?
**Short answer:** No.
**Explanation:** Variance retained does not measure label prediction.

## 55. Discarded component risk?
**Short answer:** Important signal/fault may disappear.
**Explanation:** Sensor disagreement PC2 could indicate fault despite 10% variance.

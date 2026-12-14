# EigenLab AI — Phase 7 Complete PCA Automation

Dataset management: manual entry, CSV/Excel upload through the matrix editor,
built-in datasets, preview, numerical feature selection / identifier
exclusion, target labels for visualization, missing-value detection with
explicit reject/drop-rows/mean-imputation choice, duplicate rows, constant
features, descriptive statistics, standardization configuration, component
selection and retention targets 80/85/90/95/99% or custom.

Built-in datasets and provenance:
- Machine vibration monitoring — synthetic Group 5 classroom example.
- Iris flower classification — real Fisher Iris via scikit-learn.
- Student performance — synthetic, fixed seed.
- Handwritten digit features — real scikit-learn digits, first 40 samples.
- Synthetic correlated sensor data — synthetic.
- Image compression — synthetic 6x6 grayscale patch.
- Customer behavior — clearly synthetic.

Pipeline displayed stage by stage: original dataset, validate features,
mean per feature, centering with animation, optional standardization,
covariance with transposed matrix, sum of products, division by n-1 and
heatmap, eigenvalue decomposition sorted descending, explained variance
table, component selection, projection W/Z, reconstruction with reverse
standardization, difference/absolute/squared errors, MSE/RMSE, quality,
actual storage including scores, component weights, means and scales, and
verification/interpretation. Feature reduction, retained variance and
storage savings are distinguished.

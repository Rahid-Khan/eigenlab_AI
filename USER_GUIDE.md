# User guide

## Matrix solver

Choose a matrix order and edit the cells. Fractions and values such as `2+3i` are supported. You can also paste a complete comma-separated or tab-separated matrix directly into a grid cell.

Select **Solve matrix**. For the default matrix, the eigenvalues are 5 and 2. Select an eigenvalue to inspect its unit eigenvector and the relative residual. The app reports numerical eigenpairs. A small residual verifies that the displayed eigenvector approximately satisfies Av = λv. A repeated eigenvalue can have fewer independent eigenvectors than its multiplicity.

Use **Step-by-step solution** below the results. Move through the setup, eigenvalues, eigenvectors, and verification in order, or jump to a step. For supported small rational matrices, choose an exact root to see the shifted matrix, free variables, and eigenvector length. Expand **Show individual row operations** for the detailed reduction.

Uncheck **Include eigenvectors** when you need only the eigenvalues. See [Limits](LIMITATIONS.md) for the supported matrix orders. For a real 2×2 matrix, drag the transformation control or use Play to compare a vector and its image.

## PCA laboratory

Open **PCA laboratory** and select **Run PCA** on the preloaded eight-window vibration sample. Change the component count to compare retained variance, reconstructed readings, and storage including the PCA model.

Edit the grid, use **Paste data**, or upload a CSV or TSV. For mixed datasets, **Data preparation** shows which columns will enter PCA. Numbers remain numeric, ISO dates become elapsed days, and categories become separate 0/1 features. Likely identifiers, contact fields, and nearly unique text are excluded by default. Review these choices before running PCA. Blank values require an explicit filling policy or a correction.

**PCA options** contains variance-target selection, standardization, and a manual header setting if detection misses a CSV header. Use **Explore the data** to switch between centering, projection, scores, and reconstruction. Pick an observation to compare its coordinates. Each **Step-by-step PCA** stage uses your current data. The **Eigenpairs** step can send the covariance matrix to the matrix solver.

For mixed data, reconstruction and storage metrics describe the numeric features used by PCA. The lab processes up to 500 observations, 100 prepared features, and 20,000 numeric values per run.

## AI application

Open **AI application** to compare the sensor readings, scores, and reconstructions. Expand **How the first window was reconstructed** to see the current values and the NumPy code. **Open this sample in PCA** loads the vibration data and the selected component count into the lab. Download the calculated report for either component count.

# User guide

## Matrix solver

Edit the square matrix grid or open **Paste or edit as text**. The text input supports comma-separated rows, spaces, tabs, and bracket notation such as `[4 2; 1 3]`. Fractions and values such as `2+3i` work in either editor.

Select **Solve matrix**. For the default matrix, the eigenvalues are 5 and 2. Select an eigenvalue to inspect its unit eigenvector and the relative residual. The app reports numerical eigenpairs. A small residual verifies that the displayed eigenvector approximately satisfies Av = λv. A repeated eigenvalue can have fewer independent eigenvectors than its multiplicity.

Use **Step-by-step solution** below the results. Move through the setup, eigenvalues, eigenvectors, and verification in order, or jump to a step. For supported small rational matrices, choose an exact root to see the shifted matrix, free variables, and eigenvector length. Expand **Show individual row operations** for the detailed reduction.

Uncheck **Include eigenvectors** when you need only the eigenvalues. See [Limits](LIMITATIONS.md) for the supported matrix orders. For a real 2×2 matrix, drag the transformation control or use Play to compare a vector and its image.

## PCA laboratory

Open **PCA laboratory** and select **Run PCA** on the preloaded eight-window vibration sample. Change the component count to compare retained variance, reconstructed readings, and storage including the PCA model.

Edit the grid, use **Paste data**, or upload a CSV. **PCA options** contains variance-target selection, standardization, and the CSV header setting. Use **Explore the data** to switch between centering, projection, scores, and reconstruction. Pick an observation to compare its coordinates. Each **Step-by-step PCA** stage shows a worked value from your current data. The **Eigenpairs** step can send the covariance matrix to the matrix solver.

## AI application

Open **AI application** to compare the sensor readings, scores, and reconstructions. Expand **Hand calculation and Python** to see the worked example and its NumPy implementation. Download the calculated report for either component count.

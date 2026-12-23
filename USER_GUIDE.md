# User guide

## Matrix solver

Edit the square matrix grid or open **Paste or edit as text**. The text input supports comma-separated rows, spaces, tabs, and bracket notation such as `[4 2; 1 3]`. Fractions and values such as `2+3i` work in either editor.

Select **Solve matrix**. For the default matrix, the eigenvalues are 5 and 2. Select an eigenvalue to inspect its unit eigenvector and the relative residual. The app reports numerical eigenpairs. A small residual verifies that the displayed eigenvector approximately satisfies Av = λv. A repeated eigenvalue can have fewer independent eigenvectors than its multiplicity.

Open **Step-by-step solution** below the results. Small rational matrices show the exact characteristic polynomial and any roots available through the bounded symbolic calculation. Expand an exact root to see the elementary row operations, free variables, and eigenspace basis. For other inputs, the walkthrough explains the numerical method and checks the selected eigenpair. For larger matrices, the verification tables preview the first eight entries while the residual checks the complete pair.

Uncheck **Include eigenvectors** when you need only the eigenvalues. See [Limits](LIMITATIONS.md) for the supported matrix orders. For a real 2×2 matrix, drag the transformation control or use Play to compare a vector and its image.

## PCA laboratory

Open **PCA laboratory** and select **Run PCA** on the preloaded eight-window vibration sample. Change the component count to compare retained variance, reconstructed readings, and storage including the PCA model.

Edit the grid, use **Paste data**, or upload a CSV. **PCA options** contains variance-target selection, standardization, and the CSV header setting. Expand any section under **Step-by-step PCA** to see the intermediate calculations. Select **Work through covariance eigenpairs** in the principal-components section to load the covariance matrix into the solver.

## AI application and presentation

Open **AI application** to compare the sensor readings, scores, and reconstructions. Expand **Hand calculation and Python** to see the worked example and its NumPy implementation. Download the calculated report for either component count.

Open **Presentation** and use the slide buttons or left and right arrows. **Full screen** uses the browser's full-screen mode. On the trade-off slide, switch between one and two retained components to compare the actual PCA results.

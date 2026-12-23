# User guide

## Matrix solver

Enter one row per line. You can use comma-separated rows, spaces, tabs, or bracket notation such as `[4 2; 1 3]`. The solver accepts fractions and entries such as `2+3i`, as well as pasted CSV without headers. Every row must have the same length, and the number of rows must equal the number of columns.

Select **Solve matrix**. For the default matrix, the eigenvalues are 5 and 2. Select an eigenvalue to inspect its unit eigenvector and the relative residual. The app reports numerical eigenpairs. A small residual verifies that the displayed eigenvector approximately satisfies Av = λv. A repeated eigenvalue can have fewer independent eigenvectors than its multiplicity.

Open **Step-by-step solution** below the results. Small rational matrices show the exact characteristic polynomial and any roots available through the bounded symbolic calculation. Expand an exact root to see the elementary row operations, free variables, and eigenspace basis. For other inputs, the walkthrough explains the numerical method and checks the selected eigenpair. For larger matrices, the verification tables preview the first eight entries while the residual checks the complete pair.

Uncheck **Include eigenvectors** for large matrices when you need only the eigenvalues. There is no preset order limit.

## PCA case study

Open **PCA case study** and select **Run PCA** on the preloaded eight-window vibration sample. Compare one and two components by changing the component count and running again. The results show retained variance, reconstruction error, and storage including the PCA model.

Paste your own observations in the same workspace. **PCA options** contains variance-target selection and standardization. Expand any section under **Step-by-step PCA** to see the intermediate calculations. Open the principal-components section and select **Work through covariance eigenpairs** to load the covariance matrix into the solver.

Expand **Hand calculation and Python** to see the worked one-component example and its NumPy implementation. Run the code locally using the command in the [README](README.md).

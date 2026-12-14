# Group 5 | Eigenvalues, eigenvectors and PCA in AI

**Project question** — Can a machine monitoring model summarize two vibration sensors with one feature while preserving at least 90% of their variance?

This kit uses four simulated time windows. The assignment gives 10 marks for written work and 6 for presentation. Include your actual names and roll numbers. Each member must speak. Write out the manual example and be ready to reproduce it independently.

## Run the supplied project on Windows

1. Extract the ZIP. Open a terminal inside the extracted folder with Python 3.12 installed.
2. Run the following commands in order. The first two prepare an isolated environment. The next commands compute, verify and save results.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe eigenlab.py
.\.venv\Scripts\python.exe eigenlab.py demo -k 2
.\.venv\Scripts\python.exe test_lab.py
.\.venv\Scripts\python.exe eigenlab.py eigen rotation.csv
.\.venv\Scripts\python.exe eigenlab.py pca sensors.csv -k 1 --save results.npz
```

3. Open Group5.html in a browser. Press F11 for full screen and use the arrow keys. On slide 7, hide the projection and ask the class to predict where (1,2) will land. Reveal the perpendicular drop. The deck uses the fixed worked example. Custom CSV runs change the Python output only.
4. Use demo-output.txt for an offline fallback. The NPZ export refuses to overwrite existing files. Pick a new name on repeat runs. Read it with NumPy using np.load("results.npz")["scores"].
5. For your own data, use comma-separated finite real numbers with no header, labels, missing cells or units. Put one observation per row and one feature per column. For eigen mode, supply a square matrix. For pca mode, supply two or more observations. Omit -k for a 90% target. Add --standardize if scales differ and equal weighting is justified. Remove constant columns before standardizing. Never include IDs as features.

## Written assignment and manual solution

### 1. Problem and assumptions

Two sensors measure vibration speed in mm/s at the same time. A model monitoring overall machine activity may need only their common signal. We want the fewest principal components retaining at least 90% of the sample variance. Use equal units, mean centering and sample covariance. The small data set makes all calculations visible. It cannot establish real fault detection performance.

### 2. Center and form the covariance

| Window | A | B | Centered A | Centered B | A centered squared | Cross-product | B centered squared |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 2 | −2 | −1 | 4 | 2 | 1 |
| 2 | 2 | 1 | −1 | −2 | 1 | 2 | 4 |
| 3 | 4 | 5 | 1 | 2 | 1 | 2 | 4 |
| 4 | 5 | 4 | 2 | 1 | 4 | 2 | 1 |
| Sum | 12 | 12 | 0 | 0 | 10 | 8 | 10 |

Each mean is 12/4 = 3. Subtract the means row by row to form X. Its column sums vanish. The sample covariance C = XᵀX/(n−1) = [[10,8],[8,10]]/3. Dividing by n−1 accounts for estimating the means from these same observations.

### 3. Find the directions

For a unit vector v, the variance of Xv is vᵀCv. Maximizing this with vᵀv = 1 gives 2Cv − 2λv = 0, hence Cv = λv. Multiplying by vᵀ shows that this variance equals λ. The largest eigenvalue gives the maximum.

Set B = 3C and t = 3λ. A nonzero solution requires a singular tI−B. Expand its determinant as (t−10)(t−10)−(−8)(−8) = t²−20t+100−64 = t²−20t+36 = (t−18)(t−2). Thus λ₁ = 18/3 = 6 and λ₂ = 2/3.

- For t = 18 the rows of B−18I are (−8,8) and (8,−8). Divide the first by −8 and subtract eight times the new first row from the second. This leaves x−y = 0 and a zero row. Choose (1,1) and divide by √(1²+1²) to get v₁ = (1,1)/√2.
- For t = 2 both rows are (8,8). Divide the first by eight and subtract eight times it from the second. This gives x+y = 0 and a zero row. Choose (1,−1) and divide by √2 to get v₂.
- Check v₁ᵀv₂ = 0. Multiplying C by the unnormalized directions yields (6,6) and (2/3,−2/3). The trace 20/3 equals the eigenvalue sum. The determinant (100−64)/9 = 4 equals their product.

### 4. Extract, reduce and reconstruct

PC1 accounts for 6/(6+2/3) = 18/20 = 90%. PC2 accounts for 10%. Keep k = 1. The score is z = (A−3+B−3)/√2. Reconstruct using (3,3)+z(1,1)/√2.

| Input | Score arithmetic | Rebuilt pair | Original minus rebuilt |
|---|---|---|---|
| (1,2) | (−2−1)/√2 | (3−1.5,3−1.5) | (−0.5,0.5) |
| (2,1) | (−1−2)/√2 | (1.5,1.5) | (0.5,−0.5) |
| (4,5) | (1+2)/√2 | (3+1.5,3+1.5) | (−0.5,0.5) |
| (5,4) | (2+1)/√2 | (4.5,4.5) | (0.5,−0.5) |

Squared error totals 8 × 0.25 = 2. MSE = 2/8 = 0.25 (mm/s)². RMSE = 0.5 mm/s. Independently, (n−1)λ₂ = 3 × 2/3 = 2. Keeping both components reduces reconstruction error to numerical rounding.

### 5. Explain the implementation

Read eigenlab.py alongside demo-output.txt. validate checks shape and finite values. eigen uses the symmetric solver for symmetric inputs and a general solver otherwise. It reports eigenpair residuals and basis conditioning. Small simple inputs also show a characteristic polynomial and rational-root cases show reduced rows. pca centers observations, optionally divides by sample standard deviations, builds C, sorts eigenpairs, selects k, computes Z = XW and reverses the projection using ZWᵀ. It restores the original scale and mean before measuring MSE. The code checks orthogonality, residuals, agreement with singular values, and discarded variance. A sign change in an eigenvector reverses its scores while preserving the reconstruction.

### 6. Interpret the result for AI

The retained score measures shared activity. The discarded component measures disagreement. A machine fault visible only as disagreement could disappear. Compare downstream results with both features before deploying. Fit means, scales and directions on training observations only, then reuse them unchanged on validation and test observations. Retaining 90% variance does not predict 90% classification accuracy.

A compact representation needs n scores, two means and two weights, compared with 2n inputs. With four samples both counts are eight. With 100 samples, 104 values replace 200, saving 48% at equal precision before metadata. The NPZ is a diagnostic archive containing extra arrays, so its file size does not measure this saving.

## Five-speaker rehearsal

| Speaker | Slides | What to demonstrate | Handoff question |
|---|---|---|---|
| 1 | 1–2 | Introduce data, units and objective | How can we remove the baseline? |
| 2 | 3–4 | Calculate the means and cross-product | Which axis contains most variation? |
| 3 | 5–6 | Factor the polynomial and normalize both vectors | How do we turn a pair into a score? |
| 4 | 7–8 | Toggle the projection and calculate error | Can Python reproduce this? |
| 5 | 9–10 | Compare k=1 and k=2 live and explain storage | Which fault could PCA hide? |

Allow roughly 75–90 seconds per speaker. With more members, split the live demonstration, verification and limitations into separate speaking roles.

## Copy-ready automation prompt for a coding agent

Copy everything below this line into your coding agent with this kit attached.

---

Build and run a local interactive teaching application for Group 5, BS Computer Science (AI), using eigenlab.py as a tested numerical reference. Preserve the original kit. Deliver working source, reproducible setup, tests, a written report and a classroom presentation. Work through implementation and verification in order. Record actual commands and results. Never invent results, names, research data or citations.

1. Inspect all supplied files. Run the reference demo and tests first. Create a Python project with separate modules for validation, symbolic steps, numerical eigenanalysis, PCA, charts, export and tests. Use NumPy, SymPy and a local Streamlit interface. Provide Windows setup and a one-command launcher. Keep all data local. Do not require an AI API.
2. Create two clearly labeled modes. Eigenanalysis accepts a square matrix A. PCA accepts an n by d observation table. Support editable grids, paste, CSV upload, sample selection, reset and reproducible export. Label rows and features, units, dimensions and precision. Accept integers, signed decimals, scientific notation and safe rational literals. Parse tokens without eval. Reject malformed rows, zero denominators, missing cells, infinities, inappropriate shapes and oversized inputs with actionable messages. Never silently impute or drop observations.
3. In eigenanalysis show Av = λv, A−λI, the determinant expansion, characteristic equation, roots, row operations on A−λI for each root, free variables, eigenbasis and normalization. Show exact steps for manageable small inputs, with time limits and an explicit numerical fallback. For symmetric real matrices use eigh. For general matrices use eig, preserving imaginary parts. Handle diagonal, triangular, singular, zero, repeated, defective, negative and complex spectra. Report algebraic and geometric multiplicities when established exactly. Never present nearly equal numerical roots as proof of a repeated root. Only construct PDP⁻¹ for a verified complete, well-conditioned basis. Show residuals. Do not treat a general square matrix as a covariance matrix.
4. In PCA display observations, means, sample standard deviations, centering, optional standardization, covariance products divided by n−1, sorted eigenpairs, explained and cumulative percentages, target slider, manual k, scores, reconstructed rows, residuals, MSE and RMSE. Explain each formula in plain English. Provide a scalable SVD path for wide data. Treat zero total variance as undefined for percentage selection. Explain constant columns, tied eigenvalues, rank deficiency and sign ambiguity. Compare subspaces for tied components. Reject significant negative covariance eigenvalues. Use a documented scale-aware tolerance for rounding noise.
5. Build a presentation view with a navy background, mint principal axis, amber input points, readable equations and numbered steps. Provide original versus reconstructed scatter plots with equal axis scaling, perpendicular projection lines, a scree plot and a cumulative variance chart. Label units and include text alternatives. For more than two features distinguish a PC1–PC2 score plot from an original-feature plot. Support keyboard navigation, reduced motion, mobile layout, full screen, print and offline fallback. Make k changes update every affected output and chart. Clear stale results on errors.
6. Generate the report and slides from the same calculation record. Include problem, assumptions, derivation, full small manual example, executed Python excerpts, independent verification, AI implications, limitations and reproducibility. Export the underlying arrays as CSV, a printable PDF report and a 10-slide presentation with speaker notes. Use the five-speaker outline above. Keep the manual derivation accessible and require students to explain it. Use real member details only when supplied.
7. Verify the default data against eigenvalues 6 and 2/3, retained fraction 0.9, one-component MSE 0.25, full reconstruction MSE near zero and total squared error 2. Cross-check the spectrum with SVD and verify orthogonality and residuals. Include tests for identity, zero, rotation [[0,-1],[1,0]], Jordan block [[1,1],[0,1]], rank-one [[1,2],[2,4]], rectangular observations, one feature, constant data, bad k, a missing cell and mixed units. Show what each test establishes. Validate the UI and every export with changed inputs. List any untested paths.
8. Finish with a README, dependency file, sample CSVs, tests, run log, report and presentation. State the supported domain explicitly. This project covers finite-dimensional matrix eigenproblems and PCA. Exclude unrelated equation families such as nonlinear equations and differential equations.

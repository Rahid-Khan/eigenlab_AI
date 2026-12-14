# EigenLab AI — Phase 1 Project Audit

**Project:** EigenLab AI — Interactive Eigenvalue, Eigenvector and PCA Laboratory  
**Course:** Linear Algebra  
**Program:** BS Computer Science — Artificial Intelligence  
**Group:** 5  
**Group leader:** Faizul Hasnain  
**Audit date:** 14 December 2026

## 1. Scope and method

The complete supplied repository was recursively inspected before modification:

| Supplied file | Lines | Purpose found |
|---|---:|---|
| `eigenlab.py` | 101 | CLI eigenanalysis and PCA engine |
| `test_lab.py` | 15 | Assertion-based numerical checks |
| `Group5.html` | 25 | Self-contained 10-slide presentation with inline CSS/JavaScript |
| `Group5-Guide.md` | 104 | Manual solution, run instructions, rehearsal plan and automation prompt |
| `requirements.txt` | 2 | Pinned NumPy and SymPy versions |
| `sensors.csv` | 4 | Synthetic two-sensor PCA dataset |
| `rotation.csv` | 2 | Rotation matrix with complex eigenvalues |
| `demo-output.txt` | 63 | Captured reference output |

The current EigenLab AI repository was also inspected recursively, excluding
virtual environments, `node_modules`, build output and caches. It contains the
FastAPI backend, modular `eigenpca` package, React/TypeScript frontend, tests,
samples, exports, launchers and the preserved original kit.

The original mathematical functionality was preserved in `original-kit/`.
The redesigned application reuses the verified mathematical ideas through
separate validation, symbolic, eigenanalysis, PCA, chart and export modules.

## 2. Isolated execution of the existing project

An isolated Python 3.12.3 environment was created and the supplied pinned
dependencies were installed:

```text
numpy 2.3.5
sympy 1.14.0
```

Executed commands:

```powershell
python eigenlab.py
python eigenlab.py demo -k 2
python eigenlab.py eigen rotation.csv
python eigenlab.py pca sensors.csv -k 1
python test_lab.py
```

All five commands exited with status 0. Full captured output is stored in
`docs/phase1-execution-log.txt`.

### Actual results verified

- Sensor PCA eigenvalues: **6** and **2/3**.
- One component retains **90%** of sample variance.
- One-component reconstruction MSE: **0.25**.
- Two-component reconstruction recovers the observations up to rounding.
- Scaled covariance characteristic equation:
  `t^2 - 20t + 36 = (t - 18)(t - 2)`.
- Rotation eigenvalues: **i** and **-i**, with zero reported residuals.
- `test_lab.py` finished with **All checks passed**.

No incorrect calculation was found in the supplied examples.

## 3. Existing architecture

```text
CSV / hardcoded demo data
          │
          ▼
eigenlab.py validate()
          │
          ├── eigen(): SymPy characteristic polynomial for small matrices
          │            NumPy eigh/eig, residuals, rank and condition
          │
          └── pca(): centering, optional standardization, covariance,
                       eigh, scores, reconstruction and verification
          │
          ▼
Console output / optional NPZ

Group5.html: independent fixed 10-slide presentation
Group5-Guide.md: manual derivation and operating instructions
```

Strengths:

- Correct sample covariance denominator `n - 1`.
- Symmetric PCA covariance uses `eigh`.
- Eigenpair residuals are reported.
- PCA checks orthogonality, SVD spectrum and discarded variance.
- Sign convention makes component display repeatable.
- Manual example is mathematically consistent and classroom-sized.
- Presentation has keyboard navigation, print rules and a projection toggle.

## 4. Component audit

| Component | Current status in supplied kit | Required improvement | EigenLab AI status after continuation |
|---|---|---|---|
| Eigenvalue engine | Correct CLI solver; exact polynomial only up to 3×3 and exact basis only for rational roots | Expand mathematical coverage, exact steps, multiplicity and defective/complex diagnosis | Implemented up to 4×4 exact steps; numerical general/symmetric paths; residuals and condition checks |
| Eigenvector engine | Prints basis for rational-root cases and numerical unit vectors | Add detailed derivations, RREF, free variables, normalization and geometric multiplicity | Implemented in Eigen Solver |
| PCA engine | Correct centering, covariance, scores, reconstruction and verification in console | Add interactive analysis, target/manual k, standardization controls and wide-data path | Implemented in PCA Lab with SVD wide-data path |
| User interface | CLI plus fixed HTML deck; no editable application UI | Build complete interactive UI | Implemented FastAPI + React/TypeScript dashboard and modules |
| Visualization | One fixed 2D projection in HTML | Add dynamic 2D and 3D graphs | Dynamic 2D implemented; rotatable 3D PC score view added in Phase 1 continuation |
| Reports | Console text, demo output and optional NPZ | Implement automatic exports | CSV ZIP, Markdown, PDF and PPTX generated from current calculations |
| Testing | One assertion script with valuable cases but no test framework or UI/API tests | Expand automated coverage | Backend/API/math tests plus frontend production build and live smoke checks |

## 5. Working functionality

1. Eigenanalysis for square matrices, including symmetric and non-symmetric.
2. Complex eigenvalues for the rotation matrix.
3. Repeated eigenvalue handling for identity and Jordan examples.
4. Singular/rank-one matrix handling.
5. PCA with automatic 90% component selection or manual `k`.
6. Optional standardization.
7. Reconstruction in original units and MSE.
8. Independent PCA verification using SVD and discarded variance.
9. NPZ export that refuses to overwrite an existing file.
10. Offline 10-slide HTML presentation.

## 6. Missing functionality in the supplied kit

- No graphical matrix/dataset editor.
- No paste or browser CSV-upload workflow.
- No API or reusable service layer.
- No dynamic charts linked to changed inputs.
- No 3D visualization.
- No automatic PDF/PPTX/CSV report generation.
- No learning module beyond the guide/presentation.
- No transformation laboratory for grid/unit-circle/basis vectors.
- No feature names, units or precision controls.
- No presentation generation from changed data.
- No member names/roll numbers; only the group leader is supplied.

## 7. Numerical limitations and risks

### Exact symbolic coverage

The original code attempts exact characteristic polynomials only when:

- matrix size is at most 3,
- entries are below `1e6`, and
- entries round to four decimal places.

Exact eigenspace basis output is further limited to rational roots. Irrational
or complex roots therefore receive numerical vectors without a full exact
derivation. EigenLab AI expands readable exact steps to 4×4 and explicitly
labels numerical fallback.

### SymPy version sensitivity

The supplied code calls `sympy.polys.polytools.all_roots`. It works with the
pinned SymPy 1.14.0, but failed in an older SymPy 1.12 environment during the
initial inspection. Dependency pinning is therefore essential for the original
CLI. The redesigned symbolic module avoids that private/changed API.

### Defective matrices

For a Jordan block, numerical eigensolvers return two nearly identical
eigenvectors. The original code reports rank/condition and warns against
diagonalization, which is correct, but a student could still misread the two
printed vectors as a basis. EigenLab AI states geometric multiplicity and
withholds PDP⁻¹ when the basis is incomplete or ill-conditioned.

### Repeated roots

Numerical closeness does not prove algebraic multiplicity. The redesigned
application claims multiplicity only from exact algebra.

### Scaling and conditioning

Large entries, badly scaled features and ill-conditioned eigenvector bases can
reduce numerical reliability. The original code has no explicit input-size or
magnitude limits. EigenLab AI adds classroom limits and scale-aware PCA
tolerances.

### PCA interpretation

Retained variance is not classification accuracy. A discarded component may
contain the fault signal. The guide correctly warns about this; the UI repeats
the limitation beside verification results.

## 8. Validation gaps in the supplied kit

`validate()` checks dimensionality, non-emptiness and finite values, and PCA
checks observation count, constant standardized features, zero variance and
`k` bounds. However, CSV loading through `np.loadtxt` gives low-level errors
for common student mistakes. Phase 1 probes produced:

```text
fraction: ValueError could not convert string '1/2' to float64
header:   ValueError could not convert string 'A' to float64
missing:  ValueError could not convert string '' to float64
ragged:   ValueError the number of columns changed from 2 to 1
```

Missing validation/usability features:

- Fraction literals.
- Actionable row/column error messages.
- Explicit oversized-input limits.
- Feature-name/unit validation.
- Clear distinction between observation tables and square matrices in a UI.
- Protection against silently imputing or dropping data.

EigenLab AI implements safe token parsing without `eval`, row/column errors,
missing-cell rejection, zero-denominator rejection and size limits.

## 9. Performance observations

The supplied functions print every intermediate array, so console output is the
main performance/usability bottleneck for large inputs. Indicative timings in
the audit environment, including printing, were:

| Operation | Time |
|---|---:|
| Symmetric eigenanalysis, 100×100 | 0.1711 s |
| PCA, 100×10 | 0.0286 s |
| PCA, 1000×50 | 0.0747 s |

These are environment-specific observations, not benchmarks. The redesigned
backend returns structured JSON and the frontend renders bounded tables/charts;
classroom input limits prevent accidental browser overload.

## 10. UI and presentation limitations

Original HTML strengths:

- 10 slides, speaker numbering, arrow-key navigation, print layout.
- Interactive projection toggle on the PCA slide.
- Clear navy/mint/amber visual identity.

Limitations:

- All values are fixed to the manual example.
- Changing CSV data does not update slides.
- No matrix editor, PCA controls, report export or 3D graph.
- Visual layout was not browser-verified in the supplied material.
- Member names/roll numbers are absent.

EigenLab AI keeps the offline deck, adds a React presentation mode, and can
generate a PPTX with speaker notes from the current PCA calculation.

## 11. Testing gaps

The original `test_lab.py` covers important cases: manual PCA, full
reconstruction, identity, rotation, Jordan block, rank-one, zero matrix,
rectangular PCA, one feature, invalid shapes, NaN, bad `k`, constant data and
standardization. Gaps were:

- No named test cases or failure isolation.
- No CSV parser tests.
- No API tests.
- No export validity tests.
- No frontend build/UI tests.
- No mixed-unit standardization assertion beyond execution.
- No explicit defective-basis assertion.

EigenLab AI expands this to named backend tests, API tests, export tests and a
TypeScript production build.

## 12. Audit conclusion

The supplied mathematical core is sound for its classroom scope and should be
preserved. Its main weaknesses are interface, derivation depth, validation
messages, dynamic visualization, automatic reporting and test structure—not
the verified manual calculations.

Implementation therefore continued automatically after the audit, as requested,
through the FastAPI + React/TypeScript EigenLab AI platform.

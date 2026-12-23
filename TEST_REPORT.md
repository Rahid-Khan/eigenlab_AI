# Verification report

Verified on Windows on 14 December 2026. The development UI and the FastAPI service were started on ports 5173 and 8000. Both served the current project, and FastAPI served the built page and its JavaScript bundle successfully.

## Matrix solver

| Check | Observed result |
| --- | --- |
| Basic and complex spectra | The default 2 × 2 matrix gave 5 and 2. A rotation gave ±i. Complex Hermitian, nonsymmetric complex, triangular, singular, zero, and defective matrices were also checked. |
| Matrix order | Tested every order from 1 through 48, plus orders 64, 100, 160, 200, and 512. Dense symmetric and dense complex families were checked through order 200. The order-512 diagonal test returned all 512 eigenvalues. |
| Numerical verification | 157 requests went through the running frontend proxy. The expected spectra came from known diagonal or Jordan matrices and similarity transformations. Independently checked 3,720 unit right eigenvectors. The largest relative residual was approximately 1.45 × 10⁻¹⁵. |
| Pasted formats and validation | Bracket notation, semicolon-separated rows, tabs, quoted CSV, fractions, complex literals, and Unicode minus were exercised. Rectangular, ragged, missing-cell, malformed, and out-of-range inputs received 422 errors. |
| Numerical range | Tested diagonal values of 10²⁹⁰ and 2 × 10⁻²⁹⁰ together, large complex entries, and a rotation with imaginary parts of magnitude 10⁻¹³. The solver rejected 10⁻⁴⁰⁰ instead of silently treating it as zero. |
| Browser interaction | Verified example selection, eigenvector selection, invalid-input feedback, the eigenvalue-only option, view switching with results preserved, and lack of horizontal overflow at 320 px. An order-145 matrix returned 145 eigenvalues in the browser. |

Results use double precision. The order tests cover representative families, and practical limits depend on memory and runtime.

## PCA case study

| Retained components | Variance retained | Reconstruction MSE (mm/s)² | Numeric values stored including model |
| --- | --- | --- | --- |
| 1 | 90% | 0.25 | 8 |
| 2 | 100% | 1.23 × 10⁻³², effectively zero | 14 |

The raw example has eight readings. The one-component result stores four scores, two weights, and two means. It reduces per-window storage when the same model is reused beyond the four-window break-even point.

Executed the NumPy script with each component count. Both runs verified the covariance eigenpairs, orthonormality of eigenvectors, agreement with an independent SVD calculation, and the link between discarded variance and reconstruction error. Browser checks covered both component counts, the reading and reconstruction table, the manual derivation, the Python panel, and recovery after an API failure.

## Automated checks

- Backend pytest suite: **104 passed**.
- Microsoft Edge Playwright suite: **4 passed**, covering the two public views.
- TypeScript type check and Vite production build: **passed**.
- Built page and JavaScript asset served through FastAPI: **HTTP 200**.

The backend suite emitted its existing Starlette test client deprecation and Matplotlib figure-count warnings. The Docker image and classroom projector were outside this local run.

## Worked-solutions update

The updated suite passed **106 backend tests** and **5 Microsoft Edge browser tests**. The TypeScript check and Vite production build passed. The new checks cover exact determinant factoring, row reduction, null-space eigenvectors and their products, numerical Schur working, PCA intermediate matrices for custom data, variance-target selection, and transferring the computed covariance to the matrix solver. The app was restarted and served the updated workflow on port 5173.

## Live presentation update

Passed **107 backend tests**, **6 Microsoft Edge browser tests**, the TypeScript check, and the production build. The browser tests exercised slide controls and keyboard navigation at 375 px, custom standardized PCA results in the presentation, and live recalculation when the component count or sample size changes.

In the eight-window synthetic vibration example, retaining one component stores **12 values instead of 16**, including the PCA weights and means. The run preserves **96.4%** of sample variance with an MSE of **0.25 (mm/s)²**. The built app was verified on port 8010 because port 8000 was already occupied.

## Simplified workspace update

The standalone slides were removed. The TypeScript check, production build, and all five browser tests passed. The browser suite verified the two-view navigation, the PCA sample with one and two components, custom inputs, covariance transfer, and the mobile layout. Both runs of the updated eight-window NumPy sample passed all four mathematical checks.

## Academic lab redesign

The repository audit found two active workspaces, unused visualization and history code, duplicated four-window examples, and older reports that still attributed 90% retained variance to the active example. The redesign keeps one canonical eight-window dataset and archives the old report and inactive frontend experiments. Compatibility endpoints continue to cover earlier examples.

- Backend pytest suite passed **112 tests**. The remaining warning is the Starlette test client deprecation.
- Edge Playwright passed **9 tests**, including matrix editing and transformation, CSV and custom PCA, covariance transfer, the report download, theme persistence, and full-screen presentation.
- Installed from the npm lockfile, type-checked, and built the production app. Both standalone NumPy PCA runs passed their independent checks.
- Captured each of the five views at widths of 320, 1366, 1440, and 1920 pixels. The capture checks verified no horizontal page overflow, browser errors, or failed HTTP responses.

Local FastAPI request timings with one OpenBLAS thread, measured as the median of five requests per case:

| Input | Operation | Median |
| --- | --- | ---: |
| 2 × 2 | Eigenpairs with exact working | 15.2 ms |
| 256 × 256 | Dense eigenpairs | 872.3 ms |
| 512 × 512 | Dense eigenvalues | 1009.6 ms |
| 8 × 2 | Vibration PCA | 6.1 ms |

The first worked 2 × 2 request took 303.4 ms. Dense benchmarks include API serialization. The 256 × 256 eigenvector response was approximately 4.1 MB.

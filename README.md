# EigenLab AI

### Interactive Eigenvalue, Eigenvector and PCA Laboratory

![Python](https://img.shields.io/badge/Python-3.12-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB)
![Tests](https://img.shields.io/badge/tests-68%20backend%20%2B%2015%20browser-brightgreen)
![Offline](https://img.shields.io/badge/classroom-offline%20ready-orange)

> **Group 5 · Linear Algebra · BS Computer Science — Artificial Intelligence**
> Group leader: **Faizul Hasnain** · Written assignment **10 marks** · Class presentation **6 marks**

EigenLab AI automatically solves eigenvalue, eigenvector and PCA problems,
shows every mathematical step, visualizes transformations in 2D/3D, runs
real AI demonstrations, and generates academic reports and presentations —
all from **actual calculations**, never hardcoded answers.

## Highlights

- Eigenvalue/eigenvector solver with exact SymPy derivations and numerical verification
- Characteristic equation generation, diagonalization, Jordan form, matrix tools
- Complete PCA automation: datasets, covariance, explained variance, reconstruction, storage
- AI demos: image compression, Iris ML, handwritten digits, vibration regression
- Interactive 2D/3D visualization and automated mathematical animation
- 24-section academic PDF report + PPTX/CSV/JSON/PNG/SVG/Python/Jupyter exports
- 22-slide / 10-slide live classroom presentation with speaker notes
- One-click Windows launcher, Docker, offline classroom mode, local-only binding

## Verified example

Machine vibration data `[[1,2],[2,1],[4,5],[5,4]]` gives means `3, 3`,
covariance `[[10/3, 8/3], [8/3, 10/3]]`, eigenvalues **6** and **2/3**,
PC1 retaining **90%** variance with reconstruction MSE **0.25**.

Default matrix `A = [[4,2],[1,3]]` gives `λ² − 7λ + 10 = (λ−5)(λ−2)`.

## Quick start

Windows: run `setup.bat` once, then `start.bat`.
Linux/macOS: `./start.sh` · Docker: `docker compose up --build`

## Testing

Backend **68 tests passed** · Playwright **15 tests passed** · frontend build passed.
Independent verification against NumPy, SciPy, SymPy and scikit-learn.

---
## Architecture

Phase 2 architecture, confirmed stack versions and the centralized calculation record are documented in `docs/architecture.md`.

```text
React + TypeScript frontend (Vite, port 5173)
        │  /api proxy
        ▼
FastAPI backend (Uvicorn, port 8000)
        │
        ├── eigenpca/validation.py       safe parsing, no eval
        ├── eigenpca/symbolic_steps.py   exact SymPy derivation
        ├── eigenpca/eigenanalysis.py    numerical eigenanalysis
        ├── eigenpca/pca.py              PCA + verification
        ├── eigenpca/charts.py           report charts
        └── eigenpca/export.py           CSV / Markdown / PDF / PPTX
```

The supplied Group5 kit is preserved in `original-kit/`. The earlier
Streamlit version remains a separate package; this is the FastAPI + React
redesign requested in the master prompt.

## Quick start on Windows

Requirements: Python 3.12 and Node.js LTS.

1. Extract the ZIP.
2. Double-click `run-windows.bat`.
3. The launcher installs backend/frontend dependencies, starts both servers,
   and opens <http://127.0.0.1:5173>.

Manual start:

```powershell
py -3.12 -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd backend
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

API documentation is available at <http://127.0.0.1:8000/docs> while the
backend is running.

## Platform modules

### Dashboard

Project identity, marks, group leader, backend health, system workflow and
module navigation.

### Eigen Solver

- Editable matrix grid, paste input, CSV upload, samples and resizing.
- Integers, decimals, scientific notation and fractions such as `3/4`.
- Exact A − λI, determinant expansion, characteristic equation, factored
  form, roots, RREF, free variables, eigenspace basis and multiplicities for
  matrices up to 4 × 4.
- Symmetric/general solvers, complex eigenvalues, repeated/defective cases,
  singular/diagonal/triangular diagnosis and residual verification.
- PDP⁻¹ only for a verified complete, well-conditioned eigenbasis.
- Markdown report and CSV-array ZIP downloads.

### PCA Lab

- Observation grid/paste/CSV, feature names and units.
- Means, sample SD, centering, optional standardization, covariance,
  eigenvalues, explained/cumulative variance, target slider and manual k.
- Scores, reconstruction, residuals, MSE, RMSE and total squared error.
- Projection, scree and cumulative-variance visualizations.
- Verification by residuals, orthonormality, SVD spectrum and discarded
  variance identity.
- Arrays ZIP, Markdown report, PDF report and PPTX presentation downloads
  generated from the current calculation.

### Transformation Lab

- Real 2 × 2 matrix transformation of a vector, basis vectors, grid and unit
  circle.
- Determinant, trace and eigenvalues computed by the backend.
- Shows invariant directions, area scaling and rotation/reflection/projection
  behaviour.

### Learn

Ten examiner-ready lessons covering eigenvalues, eigenvectors, importance,
characteristic equations, solving systems, transformations, PCA feature
extraction, dimensionality reduction, compression and AI applications, plus
the manual derivation.

### Presentation

Ten slides, five-speaker allocation, keyboard navigation and full-screen
mode. The downloadable PPTX includes speaker notes.

## Verified manual example

Synthetic vibration-sensor observations:

```text
1,2
2,1
4,5
5,4
```

Computed results:

| Measurement | Result |
|---|---:|
| First eigenvalue | 6 |
| Second eigenvalue | 0.6667 |
| Retained variance with k = 1 | 90% |
| Dimensionality reduction | 50% |
| Reconstruction MSE | 0.25 |
| Total squared error | 2 |

Each member must still be able to reproduce the manual calculation and
explain one verification check independently.

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Project/backend status |
| `POST /api/eigen` | Exact + numerical eigenanalysis |
| `POST /api/pca` | PCA, verification and generated exports |
| `POST /api/transform` | 2D transformation geometry |

Invalid input returns HTTP 422 with an actionable message. Missing cells are
never imputed, zero denominators are rejected, and oversized inputs are
limited to 500 rows, 100 columns and 20,000 cells.

## Tests and build

```powershell
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
cd backend
.venv\Scripts\python.exe -m pytest -q
cd ..\frontend
npm run build
```

See `RUN_LOG.md` for actual commands and results from the build environment.

## Supported domain and limitations

Supported: finite real matrix eigenproblems and finite real PCA observation
tables. Exact symbolic steps are limited to 4 × 4 matrices for readability;
larger matrices use verified numerical results.

Not supported: nonlinear/differential equations, missing-value imputation,
label/ID columns as features, or treating retained variance as classification
accuracy. The classroom sensor dataset is synthetic and does not establish
real fault-detection performance.

## Final documentation
INSTALLATION.md · USER_GUIDE.md · ARCHITECTURE.md · MATHEMATICS.md · API.md ·
TEST_REPORT.md · PRESENTATION_GUIDE.md · VIVA_QUESTIONS.md (55 Q&A) ·
LIMITATIONS.md · CHANGELOG.md

## Startup
Windows: `setup.bat` once, then `start.bat`. Linux/macOS: `./start.sh`.
Docker: `docker compose up --build`. Local-only 127.0.0.1 binding; offline
classroom use after setup.

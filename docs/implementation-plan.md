# EigenLab AI — Implementation Plan

**Group:** 5  
**Group leader:** Faizul Hasnain  
**Course:** Linear Algebra — BS Computer Science (Artificial Intelligence)

## Objective

Redesign the supplied Group5 kit as a complete interactive learning and
computational platform while preserving its verified mathematics:

- eigenvalues 6 and 2/3 for the manual PCA example,
- 90% retained variance with one component,
- reconstruction MSE 0.25,
- total squared error 2,
- rotation eigenvalues ±i.

No result may be hardcoded. Sample inputs are editable starting values and all
displayed answers must come from backend computation.

## Architecture

```text
React + TypeScript frontend
  Dashboard | Eigen Solver | PCA Lab | Transformations | Learn | Presentation
                    │ JSON over /api
                    ▼
FastAPI backend
  /api/health | /api/eigen | /api/pca | /api/transform
                    │
                    ▼
Modular mathematical core
  validation → symbolic steps → eigenanalysis / PCA → charts → exports
```

### Backend modules

| Module | Responsibility |
|---|---|
| `backend/main.py` | FastAPI routes, serialization, CORS, actionable HTTP 422 errors |
| `backend/eigenpca/validation.py` | Safe parsing without eval; fractions, scientific notation, size limits |
| `backend/eigenpca/symbolic_steps.py` | Exact characteristic polynomial, roots, RREF, free variables, basis |
| `backend/eigenpca/eigenanalysis.py` | Symmetric/general eigensolvers, residuals, rank, condition, diagnosis |
| `backend/eigenpca/pca.py` | Centering, standardization, covariance/SVD, scores, reconstruction, checks |
| `backend/eigenpca/charts.py` | Report-grade projection, scree and cumulative charts |
| `backend/eigenpca/export.py` | CSV ZIP, Markdown, PDF and PPTX from the same calculation record |

### Frontend modules

The React application is organized by view:

1. **Dashboard** — identity, marks, workflow, health and navigation.
2. **Eigen Solver** — editable/paste/CSV matrix input, exact derivation,
   numerical eigenpairs, diagnosis and downloads.
3. **PCA Lab** — observation editor, names/units, target/manual k,
   standardization, tables, 2D/3D charts, verification and downloads.
4. **Transformation Lab** — 2D grid, unit circle, basis vectors, vector image,
   determinant, trace and eigenvalues.
5. **Learn** — ten concept lessons and manual derivation.
6. **Presentation** — ten slides, speaker allocation, keyboard and fullscreen.

## Implementation phases

### Phase 1 — Audit

- Recursively inspect supplied and current repositories.
- Execute original examples in an isolated pinned environment.
- Capture actual results and limitations.
- Produce audit, plan and checklist documents.
- Continue implementation without waiting for confirmation.

Status: **complete**.

### Phase 2 — Mathematical core

- Preserve original kit unchanged.
- Separate validation, symbolic, eigen, PCA, chart and export modules.
- Add exact multiplicity/geometric multiplicity.
- Add defective, complex, repeated, singular, diagonal and triangular handling.
- Add PCA wide-data SVD path and scale-aware tolerances.
- Verify residuals, orthogonality, SVD spectrum and discarded variance.

Status: **implemented and tested**.

### Phase 3 — API

- FastAPI health, eigen, PCA and transform endpoints.
- Structured JSON for tables, steps, charts and downloads.
- Base64 file payloads for PDF/PPTX/ZIP generated from current inputs.
- Actionable validation errors with row/column context.

Status: **implemented and tested**.

### Phase 4 — Interactive frontend

- React + TypeScript + Vite.
- Navy/mint/amber accessible classroom design.
- Editable grids, paste, CSV upload, samples and resizing.
- Dynamic SVG 2D charts and rotatable 3D PC score view.
- Reduced-motion, mobile and print rules.

Status: **implemented; production build passes**.

### Phase 5 — Reports and presentation

- Markdown and PDF reports.
- PPTX with speaker notes.
- CSV arrays ZIP.
- Offline HTML deck preserved.
- Five-speaker distribution.

Status: **implemented**.

### Phase 6 — Verification and packaging

- Named mathematical tests.
- API tests.
- Export validity tests.
- Frontend TypeScript/Vite production build.
- Live backend/frontend smoke checks.
- Windows launcher and README/run log.
- ZIP excluding virtual environments and `node_modules`.

Status: **implemented; Windows execution remains a user-machine check**.

## Mathematical rules

1. Never hardcode or simulate a successful calculation.
2. Never silently impute, drop or reorder observations.
3. Claim repeated-root multiplicity only from exact algebra.
4. Construct PDP⁻¹ only for a complete, well-conditioned eigenbasis.
5. Treat a general square matrix as a transformation, not a covariance matrix.
6. Use sample covariance denominator `n - 1` for PCA.
7. Explain zero variance, constant features, tied components, rank deficiency
   and sign ambiguity.
8. State that retained variance is not classification accuracy.
9. Label synthetic classroom data honestly.
10. Keep member names/roll numbers as placeholders until supplied.

## Remaining user-dependent items

- Actual member names and roll numbers.
- Windows launcher execution on the group laptop.
- Projector visual check.
- Optional public deployment decision; local classroom use is the default.

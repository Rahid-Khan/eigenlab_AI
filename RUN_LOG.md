EigenLab AI run log
Date: 2026-12-14

$ python --version && node --version && npm --version
Python 3.12.3
v24.22.1
10.9.4

$ cd backend && python -m pytest -q
......................                                                   [100%]
=============================== warnings summary ===============================
.venv/lib/python3.12/site-packages/fastapi/testclient.py:1
  /home/hatch/workspace/eigenlab-ai/backend/.venv/lib/python3.12/site-packages/fastapi/testclient.py:1: StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.
    from starlette.testclient import TestClient as TestClient  # noqa

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
22 passed, 1 warning in 9.69s

$ cd frontend && npm run build

> eigenlab-ai-frontend@1.0.0 build
> tsc -b && vite build

vite v8.4.2 building client environment for production...
transforming...
✓ 16 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.53 kB │ gzip:  0.33 kB
dist/assets/index-D4dFJUea.css    6.04 kB │ gzip:  2.02 kB
dist/assets/index-BXFuiGnv.js   248.52 kB │ gzip: 77.61 kB

✓ built in 312ms

Live smoke checks performed:
- GET /api/health returned status ok
- POST /api/pca through Vite proxy returned eigenvalues [6, 0.666666666666667], retained 90%, MSE 0.25, checks true
- POST /api/eigen for [[10,8],[8,10]] returned eigenvalues 18 and 2, factored (λ - 18)*(λ - 2)

Untested / limited paths:
- Windows .bat launcher was not executed on a Windows machine in this build environment.
- Human projector visual check still recommended.
- No public deployment performed; local classroom use by design.

Phase 1 audit continuation (14 Dec 2026)
- Recursively inspected supplied kit and current EigenLab AI repository.
- Executed original examples in isolated Python 3.12.3 / NumPy 2.3.5 / SymPy 1.14.0 environment; all five commands exited 0.
- Full original execution output: docs/phase1-execution-log.txt
- Generated docs/project-audit.md, docs/implementation-plan.md and docs/feature-checklist.md.
- Restored requirements.txt, sensors.csv and rotation.csv into original-kit/.
- Added rotatable 3D PC1-PC2-PC3 score view to PCA Lab.
- Re-ran backend tests and frontend production build after Phase 1 continuation.

Phase 2 professional architecture (14 Dec 2026)
- Confirmed/installed SciPy 1.18.1, scikit-learn 1.10.0, Tailwind CSS 4.3.5, Motion 15.0.2, Plotly.js 4.3.1, Three.js 0.187.0, KaTeX 0.19.1, Zustand 5.1.0 and Playwright 1.66.0.
- Restructured backend into app/api, app/core, app/engines, app/services, app/schemas and app/utils while preserving verified eigenpca core.
- Added centralized CalculationRecord shared by UI, verification, explanation, visualization, reports and presentation; GET /api/calculations/{id} retrieves it during local session.
- SciPy cross-checks eigen spectrum; scikit-learn independently verifies PCA eigenvalues/shares.
- Frontend integrates Tailwind, Motion, Plotly, Three.js, KaTeX and Zustand; architecture diagram saved to docs/architecture-diagram.png.
- Added datasets/, examples/, scripts/, tests/, start.bat, start.sh and Playwright e2e suite.

Phase 3 intelligent mathematical input (14 Dec 2026)
- Dynamic MatrixEditor component: dimensions, add/delete rows/columns, clear/reset, undo/redo, copy, Excel paste, CSV/Excel import, CSV export, keyboard navigation, cell validation.
- Generators: random, identity, symmetric, diagonal, triangular, singular, zero. Default A=[[4,2],[1,3]].
- Restricted AST parser (no eval): fractions, scientific notation, sqrt(), pi/e/tau, complex 2+3i, (3+5)/2; complexity/nesting/magnitude limits.
- Automatic matrix property identification endpoint /api/matrix/properties with rtol=1e-9, atol=1e-10; dynamic property chips in Eigen Solver.

Phase 4 eigenvalue engine (14 Dec 2026)
- Av=lambda v foundation, symbol table and derivation to det(A-lambda I)=0 with KaTeX.
- Automatic characteristic stages 1-11; explicit 2x2 expansion; default example yields lambda^2-7lambda+10=(lambda-5)(lambda-2), boxed roots.
- Educational/performance modes, configurable precision, stability warnings, SciPy sparse Arnoldi subset solver.
- Backend 28 tests passed; Playwright 4 passed; frontend build passed.

Phase 5 eigenvector engine (14 Dec 2026)
- Per-eigenvalue homogeneous system, augmented matrix, Gaussian elimination/RREF, pivot/free variables, parametric solution, basis, normalization.
- Av=lambda v verification with absolute and scale-aware relative residuals; default lambda=5 and lambda=2 examples verified exactly.
- Advanced-case classification and Jordan form/generalized eigenvectors for exact small matrices.
- Backend 30 tests passed; Playwright 5 passed; frontend build passed.

Phase 6 diagonalization/tools (14 Dec 2026)
- A=PDP^-1 display with P/D/P^-1/PD/reconstruction/error/conditioning; defective gating.
- Matrix tools endpoint: determinant, trace, rank, inverse, transpose, power, null space, characteristic polynomial, SVD, spectral radius; validity gating.
- Backend 32 tests passed; Playwright 6 passed; frontend build passed.

Phase 7 PCA automation (14 Dec 2026)
- Built-in datasets with provenance: Iris/digits real; vibration/student/sensor/image/customer synthetic.
- Dataset management: feature selection, labels, missing strategies, duplicates/constant/statistics, retention presets.
- Full pipeline display, covariance heatmap, centering animation, storage accounting.
- Backend 34 tests passed; Playwright 7 passed; frontend build passed.

Phase 8 AI demonstrations (14 Dec 2026)
- Vibration permanent regression; image compression lab; Iris ML before/after; digits extraction.
- Iris measured: before 91.11%, after 88.89% on seed-42 split (PCA did not improve accuracy here).
- Backend 36 tests passed; Playwright 8 passed; frontend build passed.

Phase 9 visualization (14 Dec 2026)
- 2D eigenvector viz zoom/pan/reset/animation/effects/complex plane; auto-update.
- 3D Three.js sphere-to-ellipsoid for 3x3 matrices.
- PCA chart set completed from actual results.
- Backend 37 tests passed; Playwright 9 passed; frontend build passed.

Phase 10 animation (14 Dec 2026)
- Centralized AnimationController state machine, controls, speeds, continuous, reduced motion, visibility pause.
- Eigenvalue + PCA synchronized sequences from actual results.
- Backend 37 tests passed; Playwright 10 passed; frontend build passed.

Phase 11 UI/UX (14 Dec 2026)
- Scientific theme colors, dark/light modes, locally bundled Manrope/Inter/JetBrains Mono.
- 16-item sidebar; dashboard shortcuts/recent/examples; history/examples/reports/settings views.
- Responsive viewport test at 10 resolutions, no horizontal overflow.
- Backend 37 tests passed; Playwright 11 passed; frontend build passed.

Phase 12 explanation engine (14 Dec 2026)
- Deterministic structured steps from calculation records; Beginner/Academic/Expert.
- Backend 38 tests passed; Playwright 12 passed; frontend build passed.

Phase 13 backend API (14 Dec 2026)
- All documented endpoints, consistent schema, structured errors, limits/timeouts/cancellation, safe upload.
- Backend 39 tests passed; frontend build passed.

Phase 14 reports (14 Dec 2026)
- 24-section dynamic PDF, all exports, sample report generated.
- Backend 40 tests passed; Playwright phase14 passed; frontend build passed.

Phase 15 presentation (14 Dec 2026)
- 22/10-slide live presentation, controls, notes, speakers, offline fallback.
- Backend 40 tests passed; Playwright phase15 passed; frontend build passed.

Phase 16 testing (14 Dec 2026)
- 10 mandatory cases, validation, independent verification.
- Single-feature PCA chart bug found and fixed.
- Backend 68 tests passed; Playwright 15 tests (14 full + phase16 rerun); build passed.

Phases 17-18 performance/installation (14 Dec 2026)
- Reliability utilities, error boundary, benchmark measured, launchers/Docker local-only.
- Backend 68 tests passed; frontend build passed; Playwright phase16 passed.

Phases 19-20 final (14 Dec 2026)
- 11 docs, 55 viva Q&A, screenshots, QA checklist all checked.
- Backend 68 passed; Playwright 15 passed; build passed.

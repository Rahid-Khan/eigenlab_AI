# EigenLab AI — Feature Checklist

Legend: ✅ implemented and verified · ◐ implemented with stated limit · ⏳ needs user/machine input

## Phase 1 audit

- ✅ Recursively inspected supplied repository
- ✅ Read all Python, HTML/JavaScript, Markdown, CSV, dependency and test files
- ✅ Preserved original mathematical functionality in `original-kit/`
- ✅ Created isolated environment with pinned NumPy 2.3.5 and SymPy 1.14.0
- ✅ Executed `python eigenlab.py`
- ✅ Executed `python eigenlab.py demo -k 2`
- ✅ Executed `python eigenlab.py eigen rotation.csv`
- ✅ Executed `python eigenlab.py pca sensors.csv -k 1`
- ✅ Executed `python test_lab.py`
- ✅ Captured actual results in `docs/phase1-execution-log.txt`
- ✅ Generated `docs/project-audit.md`
- ✅ Generated `docs/implementation-plan.md`
- ✅ Generated `docs/feature-checklist.md`
- ✅ Continued implementation automatically after audit

## Eigenvalue and eigenvector engine

- ✅ Square-matrix validation
- ✅ Editable grid, paste input and CSV upload
- ✅ Integers, decimals, scientific notation and fractions
- ✅ Safe parsing without `eval`
- ✅ A − λI display
- ✅ Determinant/characteristic equation
- ✅ Factored characteristic equation
- ✅ Exact roots for readable small matrices
- ✅ RREF for each exact root
- ✅ Free variables
- ✅ Eigenspace basis
- ✅ Algebraic multiplicity
- ✅ Geometric multiplicity
- ✅ Unit eigenvectors
- ✅ Symmetric solver (`eigh`)
- ✅ General solver (`eig`) with imaginary parts
- ✅ Complex eigenvalues
- ✅ Repeated eigenvalues
- ✅ Defective matrix diagnosis
- ✅ Singular, zero, diagonal and triangular diagnosis
- ✅ Eigenpair residuals
- ✅ Eigenvector rank and condition number
- ✅ PDP⁻¹ only when verified reliable
- ◐ Exact symbolic steps limited to 4×4 for readability; larger matrices use verified numerical results

## PCA engine

- ✅ Observation table editor, paste and CSV upload
- ✅ Feature names and units
- ✅ Means and sample standard deviations
- ✅ Centering
- ✅ Optional standardization
- ✅ Sample covariance with denominator n − 1
- ✅ Sorted eigenvalues/eigenvectors
- ✅ Explained and cumulative variance
- ✅ Variance-target slider
- ✅ Manual k
- ✅ Scores Z = XW
- ✅ Reconstruction in original units
- ✅ Residuals, MSE, RMSE and total squared error
- ✅ Wide-data SVD path
- ✅ Zero-variance explanation/rejection
- ✅ Constant-feature handling
- ✅ Tied-component warning
- ✅ Rank-deficiency explanation
- ✅ Sign-ambiguity explanation
- ✅ Residual, orthogonality, SVD and discarded-variance verification

## Visualization

- ✅ Dynamic original-vs-reconstructed projection
- ✅ Perpendicular projection error lines
- ✅ Scree plot
- ✅ Cumulative variance chart
- ✅ PC1–PC2 score plot for more than two features
- ✅ Rotatable 3D PC1–PC2–PC3 score view
- ✅ Matrix transformation grid
- ✅ Transformed unit circle/ellipse
- ✅ Basis-vector and input/output vector arrows
- ✅ Accessible chart titles/labels and text explanations
- ✅ Reduced-motion support
- ✅ Mobile layout
- ✅ Print rules

## Learning and presentation

- ✅ What eigenvalues are
- ✅ What eigenvectors are
- ✅ Why they are important
- ✅ Characteristic equation generation
- ✅ Solving eigen systems
- ✅ Matrix transformations
- ✅ PCA feature extraction
- ✅ Dimensionality reduction
- ✅ Data compression
- ✅ AI/ML applications
- ✅ Manual derivation
- ✅ Ten-slide presentation mode
- ✅ Five-speaker allocation
- ✅ Keyboard navigation
- ✅ Full-screen presentation
- ✅ Offline HTML deck preserved
- ⏳ Actual member names and roll numbers

## Reports and exports

- ✅ Eigen report Markdown
- ✅ Eigen arrays CSV ZIP
- ✅ PCA report Markdown
- ✅ PCA report PDF
- ✅ PCA arrays CSV ZIP
- ✅ Ten-slide PPTX with speaker notes
- ✅ Exports generated from current calculation, not fixed answers
- ✅ Current case study report download in the AI application. The historical report is in `docs/archive/`.

## Testing and packaging

- ✅ Named mathematical tests
- ✅ API tests
- ✅ Export validity tests
- ✅ Invalid-input tests
- ✅ Frontend TypeScript check
- ✅ Frontend Vite production build
- ✅ Live health, PCA and eigen smoke checks
- ✅ README and run log
- ✅ Windows launcher
- ✅ ZIP excludes virtual environments and `node_modules`
- ⏳ Windows launcher execution on group laptop
- ⏳ Projector visual check
- ⏳ Optional public deployment decision


## Phase 2 professional architecture

- ✅ Confirmed compatible backend/frontend versions
- ✅ SciPy eigenvalue spectrum cross-check
- ✅ Scikit-learn independent PCA verification
- ✅ Tailwind CSS responsive styling
- ✅ Motion interface animation
- ✅ Plotly.js interactive graphs
- ✅ Three.js 3D score cloud
- ✅ KaTeX equation rendering
- ✅ Zustand application state
- ✅ Centralized calculation record shared by outputs
- ✅ Backend app/api/core/engines/services/schemas structure
- ✅ Frontend components/hooks/services/store/types structure
- ✅ Datasets, examples, scripts, tests, and terminal startup commands
- ✅ Playwright browser test suite
- ✅ Local operation without paid APIs or cloud AI after installation

## Phase 3 intelligent mathematical input

- ✅ Dynamic matrix editor with dimension selection and automatic generation
- ✅ Add/delete rows and columns, clear, reset, undo and redo
- ✅ Random, identity, symmetric, diagonal, triangular, singular and zero generators
- ✅ Copy matrix, paste from Excel, import CSV/Excel, export matrix CSV
- ✅ Keyboard navigation and automatic cell validation
- ✅ Default matrix A = [[4,2],[1,3]]
- ✅ Space, comma and bracket input formats
- ✅ Restricted AST expression parser — no eval or unrestricted symbolic parsing
- ✅ Integers, decimals, fractions, scientific notation, sqrt(), pi/e/tau, complex numbers and restricted expressions
- ✅ Expression complexity, nesting, dimension and magnitude limits
- ✅ Automatic square/rectangular/symmetric/Hermitian/identity/singular/diagonal/triangular/orthogonal/positive-definite/zero identification
- ✅ Documented tolerances rtol=1e-9, atol=1e-10, displayed dynamically

## Phase 4 eigenvalue calculation engine

- ✅ Av = λv foundation with symbol explanations and full derivation
- ✅ Automatic characteristic-equation stages 1–11 from the input matrix
- ✅ Explicit 2×2 determinant expansion, simplification, factorization, boxed roots
- ✅ Linear/quadratic/cubic/quartic/higher-degree solving coverage labels
- ✅ Repeated, complex and irrational root handling
- ✅ Educational mode with exact/symbolic detail
- ✅ Performance mode with precision, stability warnings and sparse subset solver
- ✅ No promise of exact radicals for arbitrary higher-degree polynomials

## Phase 5 eigenvector calculation engine

- ✅ Each eigenvalue solved independently through homogeneous system, augmented matrix, Gaussian elimination and RREF
- ✅ Pivot/free variables, parametric solution, basis and normalization
- ✅ Av=λv verification with absolute and scale-aware relative residuals
- ✅ Distinct/repeated/zero/negative/complex/conjugate/multiple cases
- ✅ Algebraic/geometric multiplicity, defective/diagonalizable/non-diagonalizable/nearly defective/singular/orthogonal classification
- ✅ Jordan form and generalized eigenvectors for exact small matrices when supported
- ✅ Clear explanation when a complete eigenvector basis does not exist

## Phase 6 diagonalization and matrix tools

- ✅ A=PDP^-1 with P, D, P^-1, PD stage, reconstruction and error
- ✅ Conditioning warnings and defective-matrix gating
- ✅ Determinant, trace, rank, inverse, transpose, power, null space
- ✅ Characteristic polynomial det(λI−A), SVD and spectral radius
- ✅ Validity gating by matrix shape and rank

## Phase 7 PCA automation

- ✅ Dataset management, provenance, real vs synthetic labels
- ✅ Feature selection, labels, missing/duplicates/constant/statistics
- ✅ Explicit missing-value strategies and retention presets
- ✅ Full pipeline stages, covariance heatmap, centering animation
- ✅ Dimensionality, reconstruction quality and actual storage accounting

## Phase 8 AI demonstrations

- ✅ Vibration permanent regression test
- ✅ Image compression lab with PSNR/storage/export size
- ✅ Iris before/after PCA classification without leakage
- ✅ Handwritten digit extraction with interactive k

## Phase 9 visualization

- ✅ 2D eigenvector viz with zoom/pan/reset/animation/complex plane
- ✅ 3D sphere-to-ellipsoid transformation for 3x3 matrices
- ✅ Complete PCA chart set from actual results

## Phase 10 animation

- ✅ Centralized controller, state machine, all controls and speeds
- ✅ Eigenvalue and PCA synchronized sequences
- ✅ Continuous mode, reduced motion, visibility pause/resume

## Phase 11 UI/UX

- ✅ Scientific theme, dark/light modes, locally bundled fonts
- ✅ 16-item sidebar, dashboard, history/examples/reports/settings
- ✅ Responsive workspace and viewport tests

## Phase 12 explanation engine

- ✅ Structured deterministic steps from calculation records
- ✅ Beginner/Academic/Expert levels, no external LLM required

## Phase 13 backend API

- ✅ All documented endpoints with consistent schema and calculation IDs
- ✅ Structured errors, limits, timeouts, job cancellation, safe upload
- ✅ Complex/fraction serialization, no NaN/Infinity invalid JSON

## Phase 14 reports

- ✅ 24-section dynamic PDF with page numbers and snapshots
- ✅ PDF/PPTX/CSV/JSON/PNG/SVG/Python/Jupyter exports

## Phase 15 presentation

- ✅ 22-slide and 10-slide live presentation modes
- ✅ Timer, autoplay, laser, drawing, notes, speaker assignment, offline fallback

## Phase 16 testing

- ✅ 10 mandatory mathematical cases, validation edge cases, independent verification

## Phases 17-18 performance and installation

- ✅ Debounce, cancellation, stale-response guard, limits, error boundary, offline cache
- ✅ Measured benchmark and supported sizes documented
- ✅ Terminal installation and startup, Dockerfile, docker-compose.yml, and local-only binding

## Phases 19-20 final delivery

- ✅ 11 documentation files, 55 viva Q&A, screenshots, final QA checklist

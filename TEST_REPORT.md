# Test Report

Actual executed results, 14 Dec 2026:
- Backend Pytest: 68 passed (including 10 mandatory mathematical cases, validation edge cases, independent verification vs NumPy/SciPy/SymPy/scikit-learn).
- Frontend production build: passed.
- Playwright browser tests: 15 passed (dashboard, eigen, editor, derivation, eigenvectors, diagonalization, PCA, demos, visualization, animation, responsive 10 resolutions, explanation, reports, presentation, refresh/health).
- Benchmark: eigen 100x100 35.7ms, PCA 5000x50 95.3ms (scripts/benchmark.py).
Known warnings: Starlette TestClient deprecation; matplotlib figure-count warning in PCA tests (non-failing).
Windows launcher execution on the group laptop and projector visual check remain to be verified there.

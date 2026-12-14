# Architecture

React + TypeScript + Vite frontend (127.0.0.1:5173) → /api proxy → FastAPI backend (127.0.0.1:8000).
Backend: app/api routes, app/engines, app/services (centralized CalculationRecord, computation, explanation, dataset, demo, report generator), app/schemas (Pydantic), eigenpca mathematical core (validation, symbolic steps, eigenanalysis, PCA, properties, matrix tools, charts, export).
Stack: Python, FastAPI, NumPy, SciPy, SymPy, Pandas, scikit-learn, React, TypeScript, Tailwind, Motion, Plotly, Three.js, KaTeX, Zustand, ReportLab, python-pptx, Pytest, Playwright.
One centralized calculation record is shared by UI, graphs, explanations, reports and presentation. Local-only, no paid APIs, offline after installation.
See docs/architecture.md and docs/architecture-diagram.png for detail.

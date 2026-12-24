# EigenLab AI

**Eigenvalues, eigenvectors and PCA — solved live, step by step.**

🌐 **Live demo:** https://eigenlab-ai.vercel.app
*(Free hosting sleeps when idle — the first load can take up to a minute, then it is fast.)*

A linear algebra laboratory built for a university group project (Group 5, leader: Faizul Hasnain).
Every result is computed live by the backend — nothing is hard-coded or simulated.

## What it does

| Section | What you get |
|---|---|
| **Matrix solver** | Eigenvalues and unit eigenvectors for square matrices, with clear step-by-step working: set up `det(A − λI) = 0`, solve, find eigenvectors, verify `Av = λv`. Exact answers when supported (e.g. `4 + √3`), readable decimals otherwise, plus an animated 2×2 transformation. |
| **PCA laboratory** | Full PCA pipeline on built-in or your own data: means, centering, covariance, eigen-decomposition, variance retained, projection scores, reconstruction and MSE. |
| **AI application** | Vibration-sensor compression case study: 8 windows, 2 sensors. One component keeps **96.4%** of variance at MSE **0.25 (mm/s)²**, storing 12 values instead of 16 including the model. |

## Try these

- Default matrix `[[4, 2], [1, 3]]` → λ = **5** and **2**
- Change the 4 to 5 → exact roots **4 + √3** and **4 − √3**
- Rotation `[[0, −1], [1, 0]]` → complex pair **±i**, no real eigenvector
- PCA classroom data `(1,2), (2,1), (4,5), (5,4)` → λ = 6 and 2/3, **90%** variance, MSE **0.25**

## Run locally

Requires Python 3.12 and Node.js LTS.

```powershell
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\backend\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8010
```

Open http://127.0.0.1:8010/ — to restart later, run only the last command. **Ctrl+C** stops it.
macOS, Linux and Docker instructions: [INSTALLATION.md](INSTALLATION.md)

## Project structure

```
backend/     FastAPI service — eigen/PCA engines, reports, API
frontend/    React + TypeScript interface (3 sections)
docs/        Design, mathematics, testing and presentation notes
datasets/    Built-in datasets with provenance
examples/    Worked example inputs
original-kit/ Original Group 5 assignment material (preserved)
Dockerfile   Single-container deployment (used by the live site)
```

## Documentation

- [User guide](USER_GUIDE.md) — how to use each section
- [Mathematics](MATHEMATICS.md) — the theory behind the solver and PCA
- [Architecture](ARCHITECTURE.md) — how the system is built
- [API](API.md) — backend endpoints
- [Installation](INSTALLATION.md) — local, Docker and deployment setup
- [Viva questions](VIVA_QUESTIONS.md) — likely questions with answers
- [Limitations](LIMITATIONS.md) — honest scope and limits
- [All docs index](docs/README.md)

## Checks

```powershell
# backend (from backend/, with requirements-dev.txt installed)
python -m pytest -q
# frontend (from frontend/)
npm run build
npm run test:e2e
```

## Honesty notes

- Exact symbolic answers only where supported (small rational matrices); everything else is labelled numerical.
- Retained variance is not accuracy; synthetic demo data proves the mathematics, not real-world performance.
- PCA is always fit on training data only in the ML demos.

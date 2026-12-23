# EigenLab AI

**Eigenvalues and Eigenvectors and Their Applications.** A local linear algebra lab for calculating eigenpairs and exploring how PCA extracts features, reduces dimensions, and compresses paired vibration readings.

## Run locally

Install Python 3.12 and Node.js LTS. Run these commands in PowerShell from the project root. The first four commands install dependencies and build the interface.

```powershell
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\backend\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8010
```

Open [the local app](http://127.0.0.1:8010/). To start it again, run only the last command. Press **Ctrl+C** to stop it. [macOS, Linux, Docker, and development commands](INSTALLATION.md)

## Demonstrate the project

1. Open **Matrix solver** for numerical eigenpairs, exact working when supported, and an interactive 2×2 transformation.
2. Open **PCA laboratory** for intermediate matrices, projection and reconstruction charts, and custom data. The **AI application** shows the eight-window sample. One component retains 96.4% of the variance and stores 12 values instead of 16 including the PCA model. The reconstruction MSE is 0.25 (mm/s)².
3. Use **Presentation** for a short classroom walkthrough. Run the sample's independent NumPy verification from the project root.

```powershell
backend\.venv\Scripts\python.exe frontend\src\lessons\vibration_pca.py
backend\.venv\Scripts\python.exe frontend\src\lessons\vibration_pca.py --components 2
```

On Linux or macOS, use `backend/.venv/bin/python frontend/src/lessons/vibration_pca.py` with the same options.

[User guide](USER_GUIDE.md) · [Project report](docs/PROJECT_REPORT.md) · [Limits](LIMITATIONS.md) · [API](API.md)

## Development checks

Install `backend/requirements-dev.txt` for the backend checks. Run `python -m pytest -q` from `backend` with the project environment active. From `frontend`, run `npm run build`, `npx playwright install chromium`, then `npm run test:e2e`. To use installed Microsoft Edge instead of downloading Chromium, set `EIGENLAB_BROWSER_CHANNEL=msedge` before the browser tests.

# Eigenvalues and Eigenvectors and Their Applications

An algebra project on principal component analysis (PCA). The matrix solver computes and verifies eigenpairs. The case study uses PCA to extract features and compress paired vibration-sensor readings from a machine.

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

1. Use **Matrix solver** to enter a real or complex square matrix. Eigenvalues repeat according to algebraic multiplicity. Selecting an eigenvalue displays its unit right eigenvector and relative residual when vectors are enabled. Uncheck **Include eigenvectors** when only the full spectrum is needed.
2. Use **PCA case study** to compare one or two scores per vibration window. With one component, the eight-window sample retains 96.4% of the variance and stores 12 values instead of 16, including the PCA model. The reconstruction MSE is 0.25 (mm/s)². The app includes the hand calculation, NumPy implementation, and verification.
3. Execute the same Python code shown in the app from the project root.

```powershell
backend\.venv\Scripts\python.exe frontend\src\lessons\vibration_pca.py
backend\.venv\Scripts\python.exe frontend\src\lessons\vibration_pca.py --components 2
```

On Linux or macOS, use `backend/.venv/bin/python frontend/src/lessons/vibration_pca.py` with the same options.

[User guide](USER_GUIDE.md) · [Limits](LIMITATIONS.md) · [API](API.md)

## Development checks

Install `backend/requirements-dev.txt` for the backend checks. Run `python -m pytest -q` from `backend` with the project environment active. From `frontend`, run `npm run build`, `npx playwright install chromium`, then `npm run test:e2e`. To use installed Microsoft Edge instead of downloading Chromium, set `EIGENLAB_BROWSER_CHANNEL=msedge` before the browser tests.

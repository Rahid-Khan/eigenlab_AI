# EigenLab AI

Group 5 · Linear Algebra · BS Computer Science (AI)

Solve a square matrix, follow the derivation and use principal component analysis (PCA) to compress sensor readings. The app opens with a solved example. Expand a step to inspect the calculations.

## Start locally

Install Python 3.12 and a current Node.js LTS release with npm. The first installation needs internet access.

- On Windows, run `setup.bat` once, then `start.bat`.
- On Linux or macOS, run `bash start.sh`.
- With Docker, use `docker compose up --build`. See [installation](INSTALLATION.md) for details.

Open [EigenLab](http://127.0.0.1:5173). The React frontend uses a local FastAPI service on port 8000.

## Try two problems

1. In **Eigenvalue Solver**, the rows (4, 2) and (1, 3) give the characteristic polynomial λ² − 7λ + 10. Its roots are 5 and 2. Open **Solve for the eigenvectors** to see why (2, 1) and (−1, 1) work. Unit vectors may have opposite signs.
2. In **PCA Laboratory**, four synthetic vibration readings give eigenvalues 6 and 2/3. One component retains 90% of the variance with a mean squared reconstruction error of 0.25. Select two components manually and run PCA again to see the error approach zero.

[User guide](USER_GUIDE.md) · [Presentation](PRESENTATION_GUIDE.md) · [Mathematics](MATHEMATICS.md) · [Limitations](LIMITATIONS.md) · [Viva practice](VIVA_QUESTIONS.md)

## Development

Run backend tests from the backend folder with the project environment activated. Install pytest and httpx if needed.

```sh
python -m pytest -q
```

Run frontend checks from the frontend folder. Start the local servers first on Windows.

```sh
npm ci
npm run build
npx playwright install chromium
npm run test:e2e
```

See the [API](API.md) and [architecture](ARCHITECTURE.md) for implementation details.

# EigenLab AI — Phase 2 Professional Software Architecture

## Technology stack and confirmed versions

Versions below were installed and verified in the build environment on
14 December 2026. Dependency files use compatible ranges so the project can be
installed locally without paid APIs or cloud AI services.

| Technology | Purpose | Verified version |
|---|---|---:|
| Python | Mathematical computation | 3.12.3 |
| FastAPI | Backend API | 0.168.0 |
| NumPy | Numerical matrix operations | 2.5.5 |
| SciPy | Advanced linear algebra cross-checks | 1.18.1 |
| SymPy | Symbolic mathematical calculations | 1.14.0 |
| Pandas | Dataset/report processing | 2.3.3 |
| Scikit-learn | Independent PCA verification | 1.10.0 |
| React | Frontend application | 19.3.1 |
| TypeScript | Type-safe frontend | 7.0.2 |
| Vite | Frontend development/build | 8.4.2 |
| Tailwind CSS | Responsive utility styling | 4.3.5 |
| Motion | Interface animations | 15.0.2 |
| Plotly.js | Interactive mathematical graphs | 4.3.1 |
| Three.js | 3D score-cloud visualization | 0.187.0 |
| KaTeX | Mathematical equation rendering | 0.19.1 |
| Zustand | Application state management | 5.1.0 |
| Pydantic | Input validation through FastAPI schemas | bundled with FastAPI |
| ReportLab | PDF generation | installed via backend requirements |
| python-pptx | PowerPoint generation | installed via backend requirements |
| Pytest | Backend testing | 8.4.2 |
| Playwright | Browser testing | 1.66.0 |

After installation, the core application operates locally. The browser talks
only to the local Vite/FastAPI servers; no paid API, cloud AI service or
internet access is required for calculations.

## Overall architecture

![EigenLab AI architecture](architecture-diagram.png)

```text
User Interface
  → Input Controller
  → FastAPI Backend
  → Validation Service
  → Calculation Type
      ├── Symbolic Engine
      ├── Numerical Engine
      └── PCA Engine
  → Calculation Record
  → Verification Engine
  → Explanation Engine
      ├── Visualization Engine
      ├── Report Generator
      └── Presentation Mode
```

## Centralized calculation record

Every eigen, PCA and transformation request creates exactly one
`CalculationRecord` containing:

- unique ID and creation time,
- calculation type,
- original input,
- computed result,
- verification checks,
- plain-English explanation,
- output types generated from that result.

The API returns the record with the calculation. Zustand stores the current
record in the frontend, and the sidebar shows its type and short ID. Graphs,
explanations, PDF reports and presentations are generated from the same
underlying payload, preventing divergent copies of a result.

Records can be retrieved during the local backend session:

```text
GET /api/calculations
GET /api/calculations/{record_id}
```

Binary report/presentation payloads are not duplicated inside the stored
record result; the record lists those outputs and retains the numerical result
from which they were generated.

## Independent verification

- **SciPy** cross-checks the eigenvalue spectrum.
- **Scikit-learn PCA** independently verifies PCA eigenvalues and variance
  shares.
- Existing checks verify residuals, orthonormality, SVD spectrum and
  discarded-variance identity.

## Project structure

```text
EigenLab-AI/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── eigen.py
│   │   │   ├── pca.py
│   │   │   ├── matrix.py
│   │   │   ├── datasets.py
│   │   │   └── reports.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── exceptions.py
│   │   ├── engines/
│   │   │   ├── eigen_engine.py
│   │   │   ├── symbolic_engine.py
│   │   │   ├── numerical_engine.py
│   │   │   ├── pca_engine.py
│   │   │   ├── matrix_engine.py
│   │   │   └── verification_engine.py
│   │   ├── services/
│   │   │   ├── calculation_record.py
│   │   │   ├── computation.py
│   │   │   ├── explanation_service.py
│   │   │   ├── dataset_service.py
│   │   │   ├── report_service.py
│   │   │   └── presentation_service.py
│   │   ├── schemas/
│   │   └── utils/
│   ├── eigenpca/          verified mathematical core
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── matrix/
│   │   │   ├── equations/
│   │   │   ├── visualizations/
│   │   │   ├── animations/
│   │   │   └── layout/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── store/
│   │   ├── types/
│   │   └── styles/
│   ├── e2e/
│   └── package.json
├── datasets/
├── examples/
├── docs/
├── scripts/
├── tests/
└── README.md
```

The existing verified `eigenpca` package is retained as the mathematical core,
while `backend/app` provides the professional API, engine, service and schema
separation requested in Phase 2. This avoids rewriting correct mathematics
only to satisfy folder names.

## Local operation

Run the [terminal startup commands](../INSTALLATION.md). FastAPI serves the built frontend and API from the same port. Open the [app](http://127.0.0.1:8010/) or the [API documentation](http://127.0.0.1:8010/api/docs).

# API

Base: http://127.0.0.1:8000 — OpenAPI docs at /api/docs.

`POST /api/eigenvalues` accepts `{"text":"4,2\n1,3"}` and returns `{"order":2,"eigenvalues":[{"real":5,"imaginary":0},{"real":2,"imaginary":0}]}`. It returns the full numerical spectrum, including repeated and complex eigenvalues. Pass `"include_vectors":true` to add an aligned `eigenvectors` array. Each entry contains a unit right eigenvector as complex components and a relative residual. Invalid input returns HTTP 422 with a `detail` message.

`GET /api/demos/vibration?k=1` runs the PCA case study. Use `k=1` or `k=2` to compare scores, variance retained, reconstruction, storage, and verification checks.

Pass `"include_working":true` to `POST /api/eigenvalues` for the derivation, exact polynomial and row operations when available, and numerical verification for requested eigenvectors.

`POST /api/pca/working` accepts observations as `text`, an optional component count `k`, a `target_percent`, and a `standardize` flag. It returns intermediate matrices and verification checks for the walkthrough.

Envelope: {"calculation_id": ..., "data": {...}}; structured errors {"error": {"code", "message"}}. NaN/Infinity never returned as invalid JSON.

GET /api/health · POST /api/matrix/analyze · POST /api/matrix/determinant · POST /api/matrix/rref · POST /api/eigen/solve · POST /api/eigen/verify · POST /api/eigen/diagonalize · POST /api/pca/analyze · POST /api/pca/reconstruct · POST /api/pca/compare · POST /api/images/compress · POST /api/datasets/upload · GET /api/examples · POST /api/reports/pdf · POST /api/reports/pptx · POST /api/reports/csv · POST /api/reports/full · POST /api/jobs/eigen · GET/DELETE /api/jobs/{id}
Legacy frontend endpoints: /api/eigen, /api/pca, /api/transform, /api/matrix/properties, /api/matrix/tools, /api/datasets, /api/calculations, /api/demos/*.
Limits configurable via EIGENLAB_MAX_INPUT_CHARS, EIGENLAB_MAX_UPLOAD_BYTES, EIGENLAB_COMPUTE_TIMEOUT_SECONDS, EIGENLAB_SYMBOLIC_MAX_SIZE.

# API

Base: http://127.0.0.1:8000 — OpenAPI docs at /api/docs.
Envelope: {"calculation_id": ..., "data": {...}}; structured errors {"error": {"code", "message"}}. NaN/Infinity never returned as invalid JSON.

GET /api/health · POST /api/matrix/analyze · POST /api/matrix/determinant · POST /api/matrix/rref · POST /api/eigen/solve · POST /api/eigen/verify · POST /api/eigen/diagonalize · POST /api/pca/analyze · POST /api/pca/reconstruct · POST /api/pca/compare · POST /api/images/compress · POST /api/datasets/upload · GET /api/examples · POST /api/reports/pdf · POST /api/reports/pptx · POST /api/reports/csv · POST /api/reports/full · POST /api/jobs/eigen · GET/DELETE /api/jobs/{id}
Legacy frontend endpoints: /api/eigen, /api/pca, /api/transform, /api/matrix/properties, /api/matrix/tools, /api/datasets, /api/calculations, /api/demos/*.
Limits configurable via EIGENLAB_MAX_INPUT_CHARS, EIGENLAB_MAX_UPLOAD_BYTES, EIGENLAB_COMPUTE_TIMEOUT_SECONDS, EIGENLAB_SYMBOLIC_MAX_SIZE.

# EigenLab AI — Phase 13 Backend API

Automatic documentation: /api/docs and /api/openapi.json.

Endpoints: GET /api/health; POST /api/matrix/analyze, /api/matrix/determinant,
/api/matrix/rref; POST /api/eigen/solve, /api/eigen/verify,
/api/eigen/diagonalize; POST /api/pca/analyze, /api/pca/reconstruct,
/api/pca/compare; POST /api/images/compress; POST /api/datasets/upload;
GET /api/examples; POST /api/reports/pdf, /api/reports/pptx, /api/reports/csv.
Expensive jobs: POST /api/jobs/eigen, GET /api/jobs/{id}, DELETE /api/jobs/{id}
(cancellation; a job already running may complete).

Consistent response schema: {"calculation_id": ..., "data": {...}}.
Structured errors: {"error": {"code": ..., "message": ...}} with proper HTTP
codes (404, 408 timeout, 413 too large, 415 unsupported file, 422 invalid).
Pydantic validation on all inputs. Configurable limits via environment:
EIGENLAB_MAX_INPUT_CHARS, EIGENLAB_MAX_UPLOAD_BYTES,
EIGENLAB_COMPUTE_TIMEOUT_SECONDS. Safe upload handling: extension allowlist,
size cap, strict UTF-8 CSV parsing, Excel via pandas, no file execution.
Complex numbers serialize as {"real","imaginary"}; exact fractions as
strings; NaN becomes null and Infinity becomes a string — never invalid JSON.

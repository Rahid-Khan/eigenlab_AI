# EigenLab AI — Phases 17-18 Performance, Reliability, Installation

## Phase 17 performance and reliability
Debounced calculations (transform auto-solve + debounce utility), background
computation with cancellation (jobs API), stale-response prevention
(LatestRequest), configurable symbolic limits
(EIGENLAB_SYMBOLIC_MAX_SIZE, default 4; input/timeout limits), efficient
numerical fallbacks (performance mode, sparse subset), lazy/heavy component
utilities, efficient React rendering, controlled animation frame rates
(frameLimiter, single-timer animation controller), large dataset previews,
chart downsampling for display only, memory cleanup (timer/listener cleanup,
capped local history), local calculation history, error boundaries, offline
example access with cached fallback.

Numerical approximations are never silently substituted for exact results:
eigen payloads carry result_kind labelling exact symbolic vs numerical
approximation.

Measured performance (scripts/benchmark.py, 14 Dec 2026, this VM):
eigen 2x2 1.9ms, 5x5 0.8ms, 10x10 0.8ms, 30x30 1.8ms, 50x50 13.1ms,
100x100 35.7ms; PCA 4x2 0.8ms, 150x4 0.7ms, 1000x20 3.2ms, 5000x50 95.3ms.
Supported input sizes: parser rows 500, cols 100, cells 20000; exact symbolic
steps up to 4x4 rational; numerical eigen tested to 100x100; PCA tested to
5000x50. Larger inputs remain bounded by configurable limits/timeouts.

## Phase 18 one-click installation (non-web)
Windows: setup.bat checks Python/Node, creates venv, installs backend and
frontend dependencies, builds frontend. start.bat checks installations,
installs missing dependencies, starts FastAPI on 127.0.0.1:8000, checks
backend health, starts frontend on 127.0.0.1:5173, opens default browser,
shows meaningful errors. stop.bat stops local servers. start.sh provides the
same flow on Linux/macOS. Dockerfile and docker-compose.yml provided;
compose publishes only on 127.0.0.1. Local-only network binding by default.

Offline classroom version: after setup.bat installs dependencies and assets
(fonts bundled locally), start.bat runs without internet; examples and
presentation fall back to cached data if backend is unreachable.
Windows launcher execution on Rahid's laptop remains to be verified there.

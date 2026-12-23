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

## Command-line installation

Use the [installation commands](../INSTALLATION.md) on Windows, Linux, or macOS. After dependency installation and the frontend build, FastAPI serves the offline classroom app and its local assets on the same port. Docker is also available.

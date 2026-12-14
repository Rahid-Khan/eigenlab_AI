# Limitations

Supported scope: finite-dimensional matrix eigenproblems and PCA.
- Exact symbolic steps: rational matrices up to 4x4 (configurable); larger/irrational/complex entries use labelled numerical approximation.
- No exact radical promise for arbitrary higher-degree polynomials.
- Parser limits: 500 rows, 100 cols, 20,000 cells, magnitude 1e12; restricted AST parser, no eval.
- PCA needs at least 2 observations and nonzero total variance; missing values never silently imputed.
- Retained variance is not classification accuracy; synthetic data does not prove real-world performance; discarded components can hide signals.
- Job cancellation cannot stop a computation already running in a thread.
- Member names/roll numbers are placeholders until supplied; Windows/projector verification pending on group laptop.

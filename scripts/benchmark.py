"""Phase 17 measured performance benchmark (actual timings)."""
import time
import numpy as np
import sys
sys.path.insert(0, 'backend')
from eigenpca.eigenanalysis import analyze_eigen
from eigenpca.pca import analyze_pca

rng = np.random.default_rng(42)
for n in (2, 5, 10, 30, 50, 100):
    matrix = rng.normal(size=(n, n)); matrix = matrix + matrix.T
    start = time.perf_counter(); analyze_eigen(matrix); elapsed = time.perf_counter() - start
    print(f"eigen {n}x{n}: {elapsed*1000:.1f} ms")
for rows, cols in ((4, 2), (150, 4), (1000, 20), (5000, 50)):
    data = rng.normal(size=(rows, cols))
    start = time.perf_counter(); analyze_pca(data, k=min(2, cols)); elapsed = time.perf_counter() - start
    print(f"pca {rows}x{cols}: {elapsed*1000:.1f} ms")

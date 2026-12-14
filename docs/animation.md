# EigenLab AI — Phase 10 Fully Automated Mathematical Animation

Centralized AnimationController synchronizes formulas (KaTeX), progress graph,
highlighted matrix cells and explanations from one step sequence.

State machine: Ready -> Playing -> Paused / NextStep -> Completed ->
Replay / Reset, matching the supplied state diagram
(docs/animation-state-diagram.png).

Controls: Play, Pause, Previous step, Next step, Restart, Replay,
Continuous demonstration with configurable restart delay, playback speeds
0.25x/0.5x/1x/1.5x/2x/3x, Fullscreen and Reduced motion (defaults from
prefers-reduced-motion; manual stepping only when on).

Eigenvalue sequence: highlight input matrix, identity, subtract λ,
determinant terms, characteristic expansion/simplification from actual
backend steps, reveal eigenvalues, substitute each eigenvalue, row
operations/RREF, reveal eigenvectors, transform grid, verification residuals.

PCA sequence: original points, mean, centering, covariance, principal axes,
maximum variance, projection, remove discarded dimension, reconstruction,
information loss — all values from the actual calculation.

Reliability: single timer with cleanup on pause/unmount, no duplicate
timers, visibilitychange pauses background playback and resumes correctly.

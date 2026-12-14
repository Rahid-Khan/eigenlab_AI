# EigenLab AI — Phase 3 Intelligent Mathematical Input System

## Dynamic matrix editor

The React `MatrixEditor` component supports:

- dimension selection and automatic grid generation
- add/delete rows and columns
- clear and reset
- random, identity, symmetric, diagonal, triangular, singular and zero generators
- copy matrix
- paste from Excel (tab-separated values)
- import CSV and Excel (`.csv`, `.txt`, `.xlsx`, `.xls`)
- export matrix as CSV
- undo and redo
- arrow-key/Enter keyboard navigation
- automatic cell validation with invalid-cell highlighting

Default matrix:

\[
A=\begin{bmatrix}4&2\\1&3\end{bmatrix}
\]

Accepted formats include:

```text
4 2
1 3
```

```text
4,2
1,3
```

```text
[[4, 2], [1, 3]]
```

## Restricted expression parser

Supported where mathematically applicable:

| Input type | Example |
|---|---|
| Positive integer | `10` |
| Negative integer | `-5` |
| Decimal | `2.75` |
| Fraction | `3/4` |
| Scientific notation | `1.5e-3` |
| Square root | `sqrt(2)` |
| Mathematical constants | `pi`, `e`, `tau` |
| Complex number | `2+3i` |
| Restricted expression | `(3+5)/2` |

Security rules:

- Python `eval()` is never used.
- Unrestricted symbolic parsing is never used.
- Input is parsed as an AST and evaluated by a whitelist interpreter.
- Only `+ - * / **`, unary signs, parentheses, `sqrt()`, and constants
  `pi/e/tau/i/j` are allowed.
- Expression length limit: 100 characters.
- Expression node limit: 50.
- Nesting limit: 10 levels.
- Matrix dimension/cell limits and numeric magnitude limit `1e12` are enforced.
- Division by zero, unknown names, arbitrary function calls and oversized
  powers are rejected with student-readable messages.

Rational entries remain exact fractions for symbolic steps. Entries involving
`sqrt`, `pi`, complex numbers or general expressions use verified numerical
results and the UI states why exact steps are unavailable.

## Automatic matrix identification

Endpoint:

```text
POST /api/matrix/properties
```

Detected dynamically in the Eigen Solver:

- Square / Rectangular
- Symmetric \(A=A^T\)
- Hermitian \(A=A^*\)
- Identity \(A=I\)
- Singular / Non-singular
- Diagonal
- Upper triangular
- Lower triangular
- Orthogonal / Unitary \(A^*A=I\)
- Positive definite / Positive semidefinite
- Zero matrix

Floating-point comparisons use documented tolerances:

```text
rtol = 1e-9
atol = 1e-10
```

The response also includes dimensions, rank, determinant and trace where
applicable, and creates a centralized calculation record.

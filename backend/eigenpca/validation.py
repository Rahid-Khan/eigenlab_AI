"""Safe parsing and validation for matrix / observation input.

No eval() or unrestricted symbolic parsing is used. Tokens are parsed with
Python's AST and evaluated by a whitelist interpreter supporting integers,
decimals, fractions, scientific notation, sqrt(), pi/e/tau, complex numbers
such as 2+3i, and restricted arithmetic expressions such as (3+5)/2.
Complexity, nesting and magnitude limits are enforced.
"""
from __future__ import annotations

import ast
import cmath
import csv
import io
import math
import re
from fractions import Fraction

import numpy as np

MAX_ROWS = 500
MAX_COLS = 100
MAX_CELLS = 20_000
MAX_ABS = 1e12

_NUMBER = re.compile(r"^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$")
_RATIONAL = re.compile(r"^([+-]?\d+)\s*/\s*([+-]?\d+)$")


class InputError(ValueError):
    """Raised with a message that can be shown directly to a student."""


MAX_EXPRESSION_LENGTH = 100
MAX_EXPRESSION_NODES = 50
MAX_EXPRESSION_DEPTH = 10
_CONSTANTS = {"pi": math.pi, "e": math.e, "tau": math.tau, "i": 1j, "j": 1j}

def _depth(node: ast.AST) -> int:
    children = list(ast.iter_child_nodes(node))
    return 1 + max((_depth(child) for child in children), default=0)

def _eval_node(node: ast.AST, where: str, max_abs: float | None) -> complex:
    if isinstance(node, ast.Expression):
        return _eval_node(node.body, where, max_abs)
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool) or not isinstance(node.value, (int, float, complex)):
            raise InputError(f"Invalid value at {where}.")
        return complex(node.value)
    if isinstance(node, ast.Name):
        if node.id.lower() in _CONSTANTS:
            return complex(_CONSTANTS[node.id.lower()])
        raise InputError(f"Invalid number/expression: unknown name {node.id!r} at {where}. Allowed constants: pi, e, tau, i.")
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
        value = _eval_node(node.operand, where, max_abs)
        return value if isinstance(node.op, ast.UAdd) else -value
    if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.Add, ast.Sub, ast.Mult, ast.Div, ast.Pow)):
        left = _eval_node(node.left, where, max_abs)
        right = _eval_node(node.right, where, max_abs)
        if isinstance(node.op, ast.Pow) and (abs(right) > 10 or abs(left) > 1e6):
            raise InputError(f"Exponent too large at {where}. Keep powers small and classroom-sized.")
        try:
            if isinstance(node.op, ast.Add): result = left + right
            elif isinstance(node.op, ast.Sub): result = left - right
            elif isinstance(node.op, ast.Mult): result = left * right
            elif isinstance(node.op, ast.Div):
                if right == 0:
                    raise InputError(f"Division by zero at {where}.")
                result = left / right
            else: result = left ** right
        except OverflowError as exc:
            raise InputError(f"Value too large at {where}. Rescale the data.") from exc
        if max_abs is not None and abs(result) > max_abs:
            raise InputError(f"Value larger than {max_abs:g} in magnitude at {where}. Rescale the data.")
        return result
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id.lower() == "sqrt" and len(node.args) == 1 and not node.keywords:
        return cmath.sqrt(_eval_node(node.args[0], where, max_abs))
    raise InputError(
        f"Unsupported expression at {where}. Allowed: numbers, fractions, sqrt(), pi, e, tau, i, "
        "parentheses and + - * / ** only."
    )

def parse_token(token: str, where: str = "value", *, max_abs: float | None = MAX_ABS, exact: bool = True):
    """Keep rational literals exact when requested and evaluate other entries safely."""
    token = token.strip().replace("−", "-")
    if not token:
        raise InputError(f"Missing cell at {where}. Fill every cell; values are never imputed.")
    if len(token) > MAX_EXPRESSION_LENGTH:
        raise InputError(f"Expression too long at {where} (limit {MAX_EXPRESSION_LENGTH} characters).")
    rational = _RATIONAL.match(token)
    if rational:
        numerator, denominator = int(rational.group(1)), int(rational.group(2))
        if denominator == 0:
            raise InputError(f"Zero denominator at {where}: {token!r}.")
        return Fraction(numerator, denominator)
    if _NUMBER.match(token):
        mantissa, marker, exponent = token.lower().partition("e")
        if marker and abs(int(exponent)) > 1000:
            raise InputError(f"Scientific exponent is outside the supported range at {where}. Rescale the data.")
        if exact:
            return Fraction(token)
        value = float(token)
        if not math.isfinite(value) or (value == 0 and re.search(r"[1-9]", mantissa)):
            raise InputError(f"Number outside the floating-point range at {where}. Rescale the data.")
        return value
    # Complex literal sugar: 2+3i, 3i, -i  ->  Python complex syntax for AST.
    expression = re.sub(r"(?<![A-Za-z0-9_])(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)[ij](?![A-Za-z0-9_])", r"\1j", token)
    expression = re.sub(r"(?<![A-Za-z0-9_])[ij](?![A-Za-z0-9_])", "1j", expression)
    try:
        tree = ast.parse(expression, mode="eval")
    except SyntaxError as exc:
        raise InputError(
            f"Invalid number/expression at {where}: {token!r}. Examples: 10, -5, 2.75, 3/4, "
            "1.5e-3, sqrt(2), pi, 2+3i, (3+5)/2."
        ) from exc
    if len(list(ast.walk(tree))) > MAX_EXPRESSION_NODES:
        raise InputError(f"Expression too complex at {where} (limit {MAX_EXPRESSION_NODES} parts).")
    paren_depth = max_depth = 0
    for char in token:
        if char == "(": paren_depth += 1; max_depth = max(max_depth, paren_depth)
        elif char == ")": paren_depth -= 1
    if _depth(tree) > MAX_EXPRESSION_DEPTH or max_depth > MAX_EXPRESSION_DEPTH:
        raise InputError(f"Expression nested too deeply at {where} (limit {MAX_EXPRESSION_DEPTH} levels).")
    value = _eval_node(tree, where, max_abs)
    if not (math.isfinite(value.real) and math.isfinite(value.imag)):
        raise InputError(f"Non-finite value at {where}: {token!r}.")
    return value

def parse_matrix_text(
    text: str, *, enforce_classroom_limits: bool = True, preserve_exact: bool | None = None,
    max_order: int | None = None,
) -> tuple[np.ndarray, list[list[Fraction | float | complex]]]:
    """Parse comma/whitespace separated rows.

    Returns the numeric array and parsed rows. Blank lines are ignored;
    every non-blank row must have the same number of cells.
    """
    if text is None or not text.strip():
        raise InputError("Enter at least one row of numbers.")

    cleaned = text.strip(" \r\n").removeprefix("\ufeff").strip(" \r\n")
    # Python/MATLAB-style formats: [[4, 2], [1, 3]] or [4 2; 1 3]
    if re.match(r"^\[\s*\[", cleaned) and re.search(r"\]\s*\]$", cleaned):
        inner = cleaned[1:-1].strip()
        cleaned = re.sub(r"\]\s*,?\s*\[", "\n", inner[1:-1])
    elif cleaned.startswith("[") and cleaned.endswith("]"):
        cleaned = cleaned[1:-1].replace(";", "\n")
    elif not enforce_classroom_limits:
        cleaned = cleaned.replace(";", "\n")
    rows = []
    max_abs = MAX_ABS if enforce_classroom_limits else None
    exact = enforce_classroom_limits if preserve_exact is None else preserve_exact
    for line_no, raw_line in enumerate(cleaned.splitlines(), start=1):
        line = raw_line.strip(" \r")
        if not line.strip():
            continue
        # Accept commas, semicolons, tabs, or spaces as separators.  A trailing
        # comma creates an empty final token, which is reported as missing.
        if "," in line or ";" in line or "\t" in line:
            delimiter = "," if "," in line else "\t" if "\t" in line else ";"
            try:
                parts = next(csv.reader([line], delimiter=delimiter, skipinitialspace=True, strict=True))
            except csv.Error as exc:
                raise InputError(f"Invalid delimited input at row {line_no}: {exc}.") from exc
        else:
            parts = line.split()
        if max_order is not None and (len(rows) >= max_order or len(parts) > max_order):
            raise InputError(f"Matrix order must be at most {max_order}.")
        row = [
            parse_token(part, f"row {line_no}, column {i + 1}", max_abs=max_abs, exact=exact)
            for i, part in enumerate(parts)
        ]
        rows.append(row)

    if not rows:
        raise InputError("Enter at least one row of numbers.")
    width = len(rows[0])
    for i, row in enumerate(rows, start=1):
        if len(row) != width:
            raise InputError(
                f"Row {i} has {len(row)} value(s), but row 1 has {width}. "
                "Every row must contain the same number of values."
            )
    return fractions_to_array(rows, enforce_classroom_limits=enforce_classroom_limits), rows


def parse_csv_bytes(data: bytes) -> tuple[np.ndarray, list[list[Fraction]]]:
    """Parse an uploaded numeric CSV with no header row."""
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise InputError("The uploaded file is not UTF-8 text. Save it as a plain CSV file.") from exc
    if not text.strip():
        raise InputError("The uploaded CSV is empty.")
    # Use the csv module first so quoted cells / CRLF are handled, then reuse
    # the same token validation as pasted input.
    try:
        records = [row for row in csv.reader(io.StringIO(text)) if any(cell.strip() for cell in row)]
    except csv.Error as exc:
        raise InputError(f"Could not read the CSV file: {exc}") from exc
    if not records:
        raise InputError("The uploaded CSV contains no data rows.")
    rows = [
        [parse_token(cell, f"CSV row {i + 1}, column {j + 1}") for j, cell in enumerate(record)]
        for i, record in enumerate(records)
    ]
    width = len(rows[0])
    for i, row in enumerate(rows, start=1):
        if len(row) != width:
            raise InputError(f"CSV row {i} has {len(row)} value(s), but row 1 has {width}.")
    return fractions_to_array(rows), rows


def check_classroom_shape(rows: int, columns: int) -> None:
    if rows > MAX_ROWS:
        raise InputError(f"Too many rows ({rows}). The classroom limit is {MAX_ROWS} rows.")
    if columns > MAX_COLS:
        raise InputError(f"Too many columns ({columns}). The classroom limit is {MAX_COLS} columns.")
    if rows * columns > MAX_CELLS:
        raise InputError(f"Input is too large. The classroom limit is {MAX_CELLS:,} cells.")


def fractions_to_array(rows, *, enforce_classroom_limits: bool = True) -> np.ndarray:
    if enforce_classroom_limits:
        check_classroom_shape(len(rows), len(rows[0]) if rows else 0)
    try:
        is_complex = any(isinstance(value, complex) and abs(value.imag) > 0 for row in rows for value in row)
        array = (np.array([[complex(value) for value in row] for row in rows], dtype=complex) if is_complex else np.array([[float(complex(value).real) for value in row] for row in rows], dtype=float))
    except OverflowError as exc:
        raise InputError("A value is too large to represent safely. Rescale the data and retry.") from exc
    return validate_array(array, max_abs=MAX_ABS if enforce_classroom_limits else None)


def validate_array(array, *, max_abs: float | None = MAX_ABS) -> np.ndarray:
    array = np.asarray(array)
    if not np.iscomplexobj(array):
        array = array.astype(float, copy=False)
    if array.ndim != 2 or array.size == 0:
        raise InputError("Expected a non-empty rectangular table of numbers.")
    if not np.isfinite(array).all():
        raise InputError("All values must be finite. Remove NaN or infinity values.")
    if max_abs is not None and np.max(np.abs(array)) > max_abs:
        raise InputError(f"Values larger than {max_abs:g} in magnitude are not supported. Rescale the data.")
    return array


def validate_square(array: np.ndarray, *, max_abs: float | None = MAX_ABS) -> np.ndarray:
    array = validate_array(array, max_abs=max_abs)
    if array.shape[0] != array.shape[1]:
        raise InputError(
            f"Eigenanalysis needs a square matrix, but this input is {array.shape[0]} x {array.shape[1]}. "
            "Use PCA mode for an observation table."
        )
    return array


def validate_observations(array: np.ndarray) -> np.ndarray:
    array = validate_array(array)
    if np.iscomplexobj(array):
        raise InputError("PCA needs real-valued observations. Complex entries are supported in Eigen Solver, not PCA.")
    if array.shape[0] < 2:
        raise InputError("PCA needs at least two observations (rows) for sample covariance.")
    return array

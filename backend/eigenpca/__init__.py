"""Group 5 Intelligent Eigenvalue and PCA Solver."""

from .eigenanalysis import EigenResult, analyze_eigen
from .pca import PCAResult, analyze_pca
from .matrix_tools import matrix_tools
from .properties import identify_properties
from .validation import InputError, parse_csv_bytes, parse_matrix_text

__all__ = [
    "EigenResult",
    "PCAResult",
    "InputError",
    "analyze_eigen",
    "analyze_pca", "identify_properties", "matrix_tools",
    "parse_csv_bytes",
    "parse_matrix_text",
]

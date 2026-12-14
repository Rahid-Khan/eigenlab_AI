"""Each test states what it establishes for the classroom demonstration."""
import io
import zipfile

import numpy as np
import pytest

from eigenpca import InputError, analyze_eigen, analyze_pca, parse_csv_bytes, parse_matrix_text
from eigenpca.export import pca_arrays_zip, pca_pdf_report, pca_report_markdown, presentation_pptx

SENSORS = np.array([[1, 2], [2, 1], [4, 5], [5, 4]], dtype=float)


def test_manual_pca_example_exact_values():
    """Establishes eigenvalues 6 and 2/3, 90% retention, MSE 0.25, SSE 2."""
    result = analyze_pca(SENSORS)
    assert result.k == 1
    assert np.allclose(result.eigenvalues, [6, 2 / 3])
    assert np.isclose(result.retained_share, 0.9)
    assert np.isclose(result.mse, 0.25)
    assert np.isclose(result.total_squared_error, 2)
    assert all(result.checks.values())


def test_full_pca_reconstruction():
    """Establishes that keeping every component reconstructs the data."""
    result = analyze_pca(SENSORS, k=2)
    assert np.allclose(result.reconstruction, SENSORS, atol=1e-12)
    assert result.mse < 1e-24


def test_identity_repeated_eigenvalue_exact_multiplicity():
    """Establishes exact algebraic/geometric multiplicity for a repeated root."""
    array, fractions = parse_matrix_text("1,0\n0,1")
    result = analyze_eigen(array, fractions)
    assert np.allclose(result.eigenvalues, [1, 1])
    assert result.exact.steps[0].algebraic_multiplicity == 2
    assert result.exact.steps[0].geometric_multiplicity == 2
    assert result.diagonalizable


def test_zero_matrix():
    """Establishes the zero spectrum and a complete eigenbasis."""
    result = analyze_eigen(np.zeros((2, 2)))
    assert np.allclose(result.eigenvalues, [0, 0])
    assert result.eigenvector_rank == 2


def test_rotation_complex_eigenvalues():
    """Establishes conjugate complex eigenvalues +/- i for a rotation."""
    array, fractions = parse_matrix_text("0,-1\n1,0")
    result = analyze_eigen(array, fractions)
    assert np.allclose(sorted(result.eigenvalues, key=lambda z: z.imag), [-1j, 1j])
    assert np.max(result.residuals) < 1e-12


def test_jordan_block_is_defective():
    """Establishes that a Jordan block has no complete eigenbasis."""
    array, fractions = parse_matrix_text("1,1\n0,1")
    result = analyze_eigen(array, fractions)
    assert result.exact.steps[0].algebraic_multiplicity == 2
    assert result.exact.steps[0].geometric_multiplicity == 1
    assert not result.diagonalizable


def test_rank_one_matrix():
    """Establishes eigenvalues 5 and 0 for [[1,2],[2,4]]."""
    result = analyze_eigen(np.array([[1, 2], [2, 4]], dtype=float))
    assert np.allclose(result.eigenvalues, [5, 0])


def test_rectangular_observations_and_wide_data():
    """Establishes PCA on rectangular and wide (d > n) observation tables."""
    rectangular = analyze_pca(np.arange(15, dtype=float).reshape(3, 5), k=2)
    assert rectangular.scores.shape == (3, 2)
    assert "SVD" in rectangular.method
    assert all(rectangular.checks.values())


def test_one_feature_pca():
    """Establishes the one-feature boundary case."""
    result = analyze_pca(np.array([[1.0], [2.0], [4.0]]))
    assert result.k == 1
    assert np.isclose(result.retained_share, 1)
    assert np.allclose(result.reconstruction, [[1], [2], [4]])


def test_constant_data_rejected():
    """Establishes that zero total variance has undefined percentages."""
    with pytest.raises(InputError, match="Total variance is zero"):
        analyze_pca(np.ones((3, 2)))


def test_constant_feature_standardization_rejected():
    """Establishes that standardization never divides by a zero SD."""
    with pytest.raises(InputError, match="constant"):
        analyze_pca(np.array([[1.0, 2.0], [1.0, 3.0], [1.0, 5.0]]), standardize=True)


def test_bad_k_rejected():
    """Establishes k bounds checking."""
    with pytest.raises(InputError, match="k must be between"):
        analyze_pca(SENSORS, k=3)


def test_missing_cell_and_bad_tokens_rejected():
    """Establishes actionable errors for missing/malformed cells and 1/0."""
    with pytest.raises(InputError, match="Missing cell"):
        parse_matrix_text("1,\n2,3")
    with pytest.raises(InputError, match="Zero denominator"):
        parse_matrix_text("1/0,2\n3,4")
    with pytest.raises(InputError, match="Invalid number"):
        parse_matrix_text("hello,2\n3,4")


def test_rational_and_scientific_input():
    """Establishes safe parsing without eval for fractions/scientific notation."""
    array, fractions = parse_matrix_text("1/2, 1.2e1\n-3, .5")
    assert np.allclose(array, [[0.5, 12], [-3, 0.5]])
    assert str(fractions[0][0]) == "1/2"


def test_csv_upload_parsing():
    """Establishes headerless CSV parsing and ragged-row rejection."""
    array, _ = parse_csv_bytes(b"1,2\r\n3,4\r\n")
    assert np.allclose(array, [[1, 2], [3, 4]])
    with pytest.raises(InputError, match="CSV row 2"):
        parse_csv_bytes(b"1,2\n3\n")


def test_mixed_units_standardization():
    """Establishes that standardization is available for mixed-scale features."""
    data = np.array([[10, 0.2], [12, 0.4], [20, 0.9], [22, 1.1], [30, 1.6]])
    result = analyze_pca(data, standardize=True)
    assert np.allclose(result.transformed_input.std(axis=0, ddof=1), [1, 1])
    assert all(result.checks.values())


def test_exports_are_valid_files():
    """Establishes CSV ZIP, Markdown, PDF and PPTX export generation."""
    result = analyze_pca(SENSORS, k=1)
    names = ["Sensor A", "Sensor B"]
    archive = zipfile.ZipFile(io.BytesIO(pca_arrays_zip(result, names)))
    assert "scores.csv" in archive.namelist()
    assert "90.0000%" in pca_report_markdown(result, names, "mm/s")
    assert pca_pdf_report(result, names, "mm/s").startswith(b"%PDF")
    assert presentation_pptx(result, names).startswith(b"PK")

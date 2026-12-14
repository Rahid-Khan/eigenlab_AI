"""Phase 16 comprehensive mathematical and validation tests."""
import math
import numpy as np
import pytest
import sympy as sp
from scipy import linalg as scipy_linalg
from sklearn.decomposition import PCA as SklearnPCA
from fastapi.testclient import TestClient

from main import app
from eigenpca.eigenanalysis import analyze_eigen
from eigenpca.pca import analyze_pca
from eigenpca.validation import InputError, parse_matrix_text

client = TestClient(app, raise_server_exceptions=False)

def eigenvalues(text):
    response = client.post('/api/eigen', json={'text': text})
    assert response.status_code == 200, response.text
    return response.json()

def sorted_real(data):
    return sorted(item['real'] for item in data['eigenvalues'])

# Mandatory tests 1-9
def test_1_distinct_real():
    assert sorted_real(eigenvalues('4,2\n1,3')) == pytest.approx([2, 5])

def test_2_complex():
    data = eigenvalues('0,-1\n1,0')
    assert sorted(item['imaginary'] for item in data['eigenvalues']) == pytest.approx([-1, 1])
    assert 'Complex eigenvalues' in data['advanced_cases']

def test_3_repeated_two_independent():
    data = eigenvalues('3,0\n0,3')
    assert sorted_real(data) == pytest.approx([3, 3])
    assert data['diagonalization']['available'] is True

def test_4_defective():
    data = eigenvalues('1,1\n0,1')
    assert 'Defective matrix' in data['advanced_cases']
    assert 'Non-diagonalizable matrix' in data['advanced_cases']
    step = data['exact']['steps'][0]
    assert step['algebraic_multiplicity'] == 2
    assert step['geometric_multiplicity'] == 1

def test_5_singular():
    assert sorted_real(eigenvalues('1,2\n2,4')) == pytest.approx([0, 5])

def test_6_negative():
    assert sorted_real(eigenvalues('-2,0\n0,-5')) == pytest.approx([-5, -2])

def test_7_irrational():
    data = eigenvalues('1,1\n1,0')
    expected = sorted([(1 - math.sqrt(5)) / 2, (1 + math.sqrt(5)) / 2])
    assert sorted_real(data) == pytest.approx(expected)
    assert 'sqrt(5)' in str(data['exact'])

def test_8_zero_matrix():
    data = eigenvalues('0,0\n0,0')
    assert sorted_real(data) == pytest.approx([0, 0])
    assert data['diagonalization']['available'] is True

def test_9_triangular_3x3():
    assert sorted_real(eigenvalues('2,1,4\n0,3,2\n0,0,5')) == pytest.approx([2, 3, 5])

def test_10_pca_regression_full_reconstruction():
    data = np.array([[1., 2.], [2., 1.], [4., 5.], [5., 4.]])
    result = analyze_pca(data, k=1)
    assert result.eigenvalues == pytest.approx([6, 2 / 3])
    assert result.shares[0] == pytest.approx(0.90)
    assert result.mse == pytest.approx(0.25)
    full = analyze_pca(data, k=2)
    assert full.mse == pytest.approx(0, abs=1e-24)

# Additional validation
@pytest.mark.parametrize('text', ['', 'a,b\nc,d', '1/0,2\n3,4', '1,,2\n3,4,5'])
def test_invalid_eigen_inputs(text):
    assert client.post('/api/eigen', json={'text': text}).status_code == 422

def test_non_square_and_incorrect_fraction():
    assert client.post('/api/eigen', json={'text': '1,2,3\n4,5,6'}).status_code == 422
    with pytest.raises(InputError):
        parse_matrix_text('1//2,4')

@pytest.mark.parametrize('body', [
    {'text': '1,\n2,3\n4,5'},                 # missing
    {'text': '1,1\n1,1\n1,1'},               # constant
    {'text': '1,2'},                          # single observation
    {'text': '1,2\n3,4', 'k': 5},             # invalid component count
    {'text': '1,2\n3,4', 'k': 0},
])
def test_invalid_pca_inputs(body):
    assert client.post('/api/pca', json=body).status_code == 422

def test_single_feature_and_wide_data():
    assert client.post('/api/pca', json={'text': '1\n2\n3'}).status_code == 200
    wide = client.post('/api/pca', json={'text': '1,2,3,4\n5,6,7,8'})
    assert wide.status_code == 200
    assert len(wide.json()['eigenvalues']) == 4

def test_large_small_and_ill_conditioned():
    rng = np.random.default_rng(42)
    large = rng.normal(size=(30, 30))
    large = large + large.T
    text = '\n'.join(','.join(f'{v:.6f}' for v in row) for row in large)
    assert client.post('/api/eigen', json={'text': text, 'mode': 'performance'}).status_code == 200
    small = client.post('/api/eigen', json={'text': '0.000000001,0\n0,0.000000002', 'precision': 12}).json()
    assert sorted_real(small) == pytest.approx([1e-9, 2e-9])
    assert sorted_real(eigenvalues('1000000,0\n0,2000000')) == pytest.approx([1e6, 2e6])
    hilbert = '\n'.join(','.join(f'1/{i+j+1}' for j in range(5)) for i in range(5))
    response = client.post('/api/eigen', json={'text': hilbert})
    assert response.status_code == 200

def test_invalid_upload_repeated_cancellation_export_failure():
    bad = client.post('/api/datasets/upload', files={'file': ('x.exe', b'MZ', 'application/octet-stream')})
    assert bad.status_code == 415
    first = eigenvalues('4,2\n1,3')
    second = eigenvalues('4,2\n1,3')
    assert sorted_real(first) == sorted_real(second)
    job = client.post('/api/jobs/eigen', json={'text': '4,2\n1,3'}).json()['data']
    cancelled = client.delete(f"/api/jobs/{job['job_id']}")
    assert cancelled.status_code == 200
    # Export failure path: invalid PCA input to report generator is structured.
    failed = client.post('/api/reports/full', json={'text': '1,1\n1,1'})
    assert failed.status_code == 422

# Independent verification
@pytest.mark.parametrize('matrix', [
    np.array([[4., 2.], [1., 3.]]),
    np.array([[0., -1.], [1., 0.]]),
    np.array([[2., 1., 4.], [0., 3., 2.], [0., 0., 5.]]),
    np.array([[1., 1.], [1., 0.]]),
])
def test_independent_eigen_verification(matrix):
    result = analyze_eigen(matrix)
    values = np.array([complex(v) for v in result.eigenvalues])
    assert values.sum() == pytest.approx(np.trace(matrix))
    assert np.prod(values) == pytest.approx(np.linalg.det(matrix))
    numpy_values = np.linalg.eigvals(matrix)
    scipy_values = scipy_linalg.eigvals(matrix)
    sympy_values = [complex(v) for v, mult in sp.Matrix(matrix).eigenvals().items() for _ in range(mult)]
    for reference in (numpy_values, scipy_values, sympy_values):
        assert sorted(values, key=lambda z: (z.real, z.imag)) == pytest.approx(
            sorted(reference, key=lambda z: (z.real, z.imag)))
    # Av = lambda v, allowing sign/phase differences in vectors.
    for value, vector in zip(result.eigenvalues, result.eigenvectors.T):
        assert np.linalg.norm(matrix @ vector - value * vector) < 1e-8

def test_independent_pca_verification():
    data = np.array([[1., 2.], [2., 1.], [4., 5.], [5., 4.]])
    result = analyze_pca(data, k=1)
    assert result.components.T @ result.components == pytest.approx(np.eye(2))
    centered = data - data.mean(axis=0)
    singular = np.linalg.svd(centered, compute_uv=False)
    assert result.eigenvalues == pytest.approx(singular**2 / (len(data) - 1))
    sklearn = SklearnPCA().fit(data)
    assert result.eigenvalues == pytest.approx(sklearn.explained_variance_)
    assert result.shares == pytest.approx(sklearn.explained_variance_ratio_)
    # Sign-independent component comparison.
    assert np.abs(result.components) == pytest.approx(np.abs(sklearn.components_.T))

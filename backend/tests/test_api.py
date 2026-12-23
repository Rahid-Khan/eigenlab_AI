from fastapi.testclient import TestClient
from pathlib import Path
import numpy as np
import pytest
from main import app

client = TestClient(app)


@pytest.mark.parametrize(("matrix", "expected"), [
    ("1/2", [0.5]),
    ("0,0\n0,0", [0, 0]),
    ("2,1\n1,2", [3, 1]),
    ("4,2\n1,3", [5, 2]),
    ("1,2\n2,4", [5, 0]),
    ("1,1\n0,1", [1, 1]),
    ("[0 -1; 1 0]", [1j, -1j]),
    ("[[2, i],\n [-i, 2]]", [3, 1]),
    ("1+2i,0\n3,-i", [1 + 2j, -1j]),
    ("0,-1e-13\n1e-13,0", [1e-13j, -1e-13j]),
    ("4 2; 1 3", [5, 2]),
    ("4 2;\n1 3", [5, 2]),
    ("1, −2\n2, 1", [1 + 2j, 1 - 2j]),
    ('\ufeff"4","2"\r\n"1","3"', [5, 2]),
    ("[ [4 2]\n [1 3] ]", [5, 2]),
    ("1e290,0\n0,2e-290", [1e290, 2e-290]),
    ("1e14+2i,0\n0,-i", [1e14 + 2j, -1j]),
])
def test_full_spectrum(matrix, expected):
    response = client.post('/api/eigenvalues', json={'text': matrix})
    assert response.status_code == 200, response.text
    data = response.json()
    assert data['order'] == len(expected)
    values = [complex(z['real'], z['imaginary']) for z in data['eigenvalues']]
    assert values == pytest.approx(expected, rel=1e-12, abs=0)


def test_full_spectrum_above_classroom_limits():
    order = 160
    matrix = '\n'.join(','.join(str(row) if row == col else '0' for col in range(order)) for row in range(order))
    response = client.post('/api/eigenvalues', json={'text': matrix})
    assert response.status_code == 200
    assert [z['real'] for z in response.json()['eigenvalues']] == list(reversed(range(order)))


@pytest.mark.parametrize("matrix", [
    "1,2,3\n4,5,6", "1,2\n3", "1e99999999", "1e309", "1e-400", "NaN",
    "1,\n2,3", "1\t\n2\t3", "[1,2\n3,4",
    "1e308,1e308\n1e308,1e308",
])
def test_full_spectrum_rejects_invalid_matrices(matrix):
    response = client.post('/api/eigenvalues', json={'text': matrix})
    assert response.status_code == 422
    assert response.json()['detail']


@pytest.mark.parametrize("matrix", [
    np.array([[0]]),
    np.array([[1, 1], [0, 1]]),
    np.array([[1, -2], [2, 1]]),
    np.array([[2, 1j], [-1j, 2]]),
    np.array([[1 + 2j, 3], [1j, -2j]]),
    np.array([[1e290, 1e290], [1e290, -1e290]]),
    np.roll(np.eye(31), 1, axis=0),
])
def test_full_spectrum_returns_aligned_right_eigenvectors(matrix):
    text = '\n'.join(','.join(str(entry) for entry in row) for row in matrix)
    response = client.post('/api/eigenvalues', json={'text': text, 'include_vectors': True})
    assert response.status_code == 200, response.text
    result = response.json()
    values = [complex(z['real'], z['imaginary']) for z in result['eigenvalues']]
    vectors = result['eigenvectors']
    assert len(values) == len(vectors) == len(matrix)
    scale = max(np.max(np.abs(matrix)), 1)
    for value, item in zip(values, vectors):
        vector = np.array([complex(z['real'], z['imaginary']) for z in item['entries']])
        assert np.linalg.norm(vector) == pytest.approx(1)
        assert item['relative_residual'] < 1e-12
        np.testing.assert_allclose((matrix / scale) @ vector, (value / scale) * vector, atol=1e-12)
    assert sum(z / scale for z in values) == pytest.approx(np.trace(matrix / scale), abs=1e-12)


def test_vibration_case_study_both_component_counts():
    for k, retained, mse, stored in [(1, 90, .25, 8), (2, 100, 0, 14)]:
        response = client.get(f'/api/demos/vibration?k={k}')
        assert response.status_code == 200
        result = response.json()
        assert result['retained_percent'] == pytest.approx(retained)
        assert result['mse'] == pytest.approx(mse, abs=1e-14)
        assert result['stored_values'] == stored
        assert all(result['checks'].values())
        assert np.asarray(result['scores']).shape == (4, k)
    assert client.get('/api/demos/vibration?k=3').status_code == 422


@pytest.mark.parametrize(('k', 'retained', 'mse', 'stored'), [
    (1, 107 / 111 * 100, 0.25, 12),
    (2, 100, 0, 22),
])
def test_active_vibration_case_study(k, retained, mse, stored):
    dataset = Path(__file__).resolve().parents[2] / 'datasets' / 'vibration-eight.csv'
    response = client.post('/api/pca/working', json={'text': dataset.read_text(), 'k': k})
    assert response.status_code == 200, response.text
    result = response.json()
    arrays = {name: np.asarray(result[name]) for name in (
        'observations', 'covariance', 'components', 'scores', 'reconstruction',
    )}
    assert arrays['observations'].shape == (8, 2)
    np.testing.assert_allclose(result['mean'], [5.25, 5.25])
    np.testing.assert_allclose(arrays['covariance'], np.array([[55.5, 51.5], [51.5, 55.5]]) / 7)
    values = np.array([107, 4]) / 7
    np.testing.assert_allclose(result['eigenvalues'], values)
    directions = arrays['components']
    np.testing.assert_allclose(np.abs(directions[:, 0]), [2**-0.5, 2**-0.5])
    np.testing.assert_allclose(directions.T @ directions, np.eye(2), atol=1e-14)
    np.testing.assert_allclose(arrays['covariance'] @ directions, directions * values)
    assert arrays['scores'].shape == (8, k)
    assert result['retained_percent'] == pytest.approx(retained)
    assert result['mse'] == pytest.approx(mse, abs=1e-14)
    assert result['rmse'] == pytest.approx(mse**0.5, abs=1e-14)
    assert result['total_squared_error'] == pytest.approx(mse * 16, abs=1e-14)
    assert result['pipeline']['storage']['total_stored_values'] == stored
    assert result['pipeline']['storage']['original_values'] == 16
    assert all(passed for passed in result['checks'].values() if isinstance(passed, bool))
    if k == 1:
        midpoints = arrays['observations'].mean(axis=1)
        np.testing.assert_allclose(arrays['reconstruction'], np.column_stack((midpoints, midpoints)))
        assert result['pipeline']['storage']['storage_saving_percent'] == pytest.approx(25)
    else:
        np.testing.assert_allclose(arrays['reconstruction'], arrays['observations'])

    report = client.get(f'/api/reports/vibration.md?k={k}')
    assert report.status_code == 200
    assert report.headers['content-disposition'].startswith('attachment')
    assert f'{stored} vs 16 raw' in report.text


def test_active_matrix_limits_and_plot_metadata(monkeypatch):
    import app.api.eigen as endpoint

    monkeypatch.setattr(endpoint, 'MAX_MATRIX_ORDER', 3)
    monkeypatch.setattr(endpoint, 'MAX_EIGENVECTOR_ORDER', 2)
    monkeypatch.setattr(endpoint, 'MAX_MATRIX_TEXT_CHARS', 36)
    small = client.post('/api/eigenvalues', json={'text': '4 2;1 3'}).json()
    assert small['matrix_2d'] == [[4, 2], [1, 3]]
    complex_matrix = client.post('/api/eigenvalues', json={'text': 'i,0\n0,-i'}).json()
    assert 'matrix_2d' not in complex_matrix
    too_many_vectors = client.post('/api/eigenvalues', json={
        'text': '1,0,0\n0,1,0\n0,0,1', 'include_vectors': True,
    })
    assert too_many_vectors.status_code == 422
    assert 'Choose eigenvalues only' in too_many_vectors.json()['detail']
    too_large = client.post('/api/eigenvalues', json={'text': '1,0,0,0'})
    assert too_large.status_code == 422
    assert 'order must be at most 3' in too_large.json()['detail']
    assert client.post('/api/eigenvalues', json={'text': '0' * 37}).status_code == 413


def test_optional_image_api_json_for_exact_reconstruction():
    request = {'channels': [[[100, 100], [100, 100]]], 'k': 1}
    response = client.post('/api/demos/image', json=request)
    assert response.status_code == 200
    assert response.json()['psnr_db'] is None
    assert response.json()['mse'] == 0
    request['channels'][0][0][0] = 256
    assert client.post('/api/demos/image', json=request).status_code == 422


def test_pca_verifies_tied_subspaces_and_rejects_decimal_constants():
    tied = client.post('/api/pca/working', json={'text': '1,0\n-1,0\n0,1\n0,-1', 'k': 1})
    assert tied.status_code == 200, tied.text
    assert tied.json()['checks']['Tied positive eigenspaces agree with SVD'] is True
    constant = client.post('/api/pca/working', json={
        'text': '0.1,1\n0.1,2\n0.1,3', 'standardize': True,
    })
    assert constant.status_code == 422
    assert 'constant' in constant.json()['detail']


def test_eigen_working_shows_factors_row_operations_and_exact_verification():
    response = client.post('/api/eigenvalues', json={
        'text': '4,2\n1,3', 'include_vectors': True, 'include_working': True,
    })
    assert response.status_code == 200, response.text
    work = response.json()['working']
    exact = work['exact']
    assert exact['expansion'] == '(4 − λ)(3 − λ) − (2)(1)'
    assert exact['factored'] == '(λ - 5)*(λ - 2)'
    root = next(root for root in exact['roots'] if root['value'] == '5')
    assert root['operations'][-1]['matrix'] == root['rref']
    assert root['free_variables'] == ['x2']
    assert root['basis'][0] == {'vector': ['2', '1'], 'product': ['10', '5'], 'norm': 'sqrt(5)'}
    assert len(work['verification']) == 2


def test_numerical_working_and_pca_intermediate_results():
    result = client.post('/api/eigenvalues', json={
        'text': '1+i,2\n3,-i', 'include_vectors': True, 'include_working': True,
    }).json()
    assert result['working']['exact'] is None
    assert result['working']['schur'] is not None

    response = client.post('/api/pca/working', json={
        'text': '1,2\n2,1\n4,5\n5,4', 'target_percent': 95,
    })
    assert response.status_code == 200, response.text
    data = response.json()
    assert data['k'] == 2
    assert data['mean'] == [3, 3]
    assert data['pipeline']['sum_of_products'] == [[10, 8], [8, 10]]
    assert np.asarray(data['reconstruction']) == pytest.approx(np.asarray(data['observations']))
    assert 'report_pdf_base64' not in data
    assert client.post('/api/pca/working', json={'text': '1,2\n2,2', 'standardize': True}).status_code == 422


def test_pca_accepts_quoted_csv_and_small_nonconstant_features():
    response = client.post('/api/pca/working', json={
        'text': '\ufeff"1e-10","1"\n"2e-10","2"\n"3e-10","3"',
        'standardize': True,
        'k': 1,
    })
    assert response.status_code == 200, response.text
    data = response.json()
    assert data['retained_percent'] == pytest.approx(100)
    assert data['dataset_profile']['constant_features'] == []
    invalid = client.post('/api/pca/working', json={
        'text': '1,?\n2,i', 'missing_strategy': 'mean_impute',
    })
    assert invalid.status_code == 422
    assert 'real-valued' in invalid.json()['detail']


def test_health():
    response = client.get('/api/health')
    assert response.status_code == 200
    assert response.json()['project'] == 'EigenLab AI'

def test_pca_manual_example_is_computed():
    response = client.post('/api/pca', json={
        'text': '1,2\n2,1\n4,5\n5,4',
        'feature_names': ['Sensor A', 'Sensor B'],
        'units': 'mm/s',
    })
    assert response.status_code == 200
    data = response.json()
    assert abs(data['eigenvalues'][0] - 6) < 1e-9
    assert abs(data['retained_percent'] - 90) < 1e-9
    assert abs(data['mse'] - 0.25) < 1e-9
    assert data['report_pdf_base64']
    assert data['presentation_pptx_base64']

def test_eigen_rotation_complex_and_exact_steps():
    response = client.post('/api/eigen', json={'text': '0,-1\n1,0'})
    assert response.status_code == 200
    data = response.json()
    assert sorted(round(x['imaginary'], 6) for x in data['eigenvalues']) == [-1, 1]
    assert data['exact']['characteristic']

def test_transform_endpoint():
    response = client.post('/api/transform', json={
        'matrix_text': '2,1\n1,2',
        'vector_text': '1,0.5',
    })
    assert response.status_code == 200
    assert response.json()['transformed_vector'] == [2.5, 2.0]

def test_invalid_input_returns_actionable_422():
    response = client.post('/api/pca', json={'text': '1,\n2,3'})
    assert response.status_code == 422
    assert 'Missing cell' in response.json()['detail']

def test_central_calculation_record_and_independent_verification():
    response = client.post('/api/pca', json={
        'text': '1,2\n2,1\n4,5\n5,4',
        'feature_names': ['Sensor A', 'Sensor B'],
    })
    data = response.json()
    record = data['calculation_record']
    assert record['calculation_type'] == 'pca'
    assert record['result']['eigenvalues'] == data['eigenvalues']
    assert data['verification']['sklearn_eigenvalues_agree'] is True
    fetched = client.get(f"/api/calculations/{record['id']}")
    assert fetched.status_code == 200
    assert fetched.json()['id'] == record['id']

def test_scipy_eigen_verification_and_datasets():
    data = client.post('/api/eigen', json={'text': '10,8\n8,10'}).json()
    assert data['verification']['scipy_spectrum_agrees'] is True
    datasets = client.get('/api/datasets').json()['datasets']
    assert any(item['id'] == 'vibration' for item in datasets)

def test_restricted_expression_and_bracket_formats():
    for text in ['4 2\n1 3', '4,2\n1,3', '[[4, 2], [1, 3]]']:
        data = client.post('/api/eigen', json={'text': text}).json()
        assert sorted(round(x['real'], 6) for x in data['eigenvalues']) == [2, 5]
    data = client.post('/api/eigen', json={'text': 'sqrt(2), pi\n2+3i, (3+5)/2'})
    assert data.status_code == 200
    bad = client.post('/api/eigen', json={'text': '__import__("os"), 1\n1, 1'})
    assert bad.status_code == 422

def test_matrix_property_identification():
    data = client.post('/api/matrix/properties', json={'text': '2,1\n1,2'}).json()
    assert {'Square', 'Symmetric', 'Hermitian', 'Positive definite'} <= set(data['properties'])
    data = client.post('/api/matrix/properties', json={'text': '1,2\n2,4'}).json()
    assert 'Singular' in data['properties']
    data = client.post('/api/matrix/properties', json={'text': '1,2,3\n4,5,6'}).json()
    assert data['properties'] == ['Rectangular']

def test_phase4_characteristic_steps_default_matrix():
    data = client.post('/api/eigen', json={'text': '4,2\n1,3'}).json()
    latex = ' '.join(step['latex'] or '' for step in data['characteristic_steps'])
    assert '(4-\\lambda)(3-\\lambda)-(2)(1)=0' in latex
    assert data['exact']['characteristic'] == 'λ**2 - 7*λ + 10'
    assert data['exact']['factored'] == '(λ - 5)*(λ - 2)'
    assert [step['latex'] for step in data['derivation']][-1] == r'\det(A-\lambda I)=0'

def test_phase4_performance_sparse_subset():
    n = 30
    rows = []
    for i in range(n):
        row = ['0'] * n
        row[i] = str(i + 1)
        if i + 1 < n: row[i + 1] = '0.1'
        rows.append(','.join(row))
    data = client.post('/api/eigen', json={
        'text': '\n'.join(rows), 'mode': 'performance', 'precision': 4, 'sparse_k': 3,
    }).json()
    assert data['sparse_subset_used'] is True
    assert len(data['eigenvalues']) == 3
    assert data['exact']['available'] is False
    full = client.post('/api/eigen', json={'text': '\n'.join(rows), 'mode': 'performance'}).json()
    assert full['sparse_subset_used'] is False
    assert len(full['eigenvalues']) == n

def test_phase5_eigenvector_steps_default_matrix():
    data = client.post('/api/eigen', json={'text': '4,2\n1,3'}).json()
    steps = {step['eigenvalue']: step for step in data['exact']['steps']}
    assert steps['5']['equations_latex'] == ['-x+2y=0', 'x-2y=0']
    assert steps['5']['basis'] == [[['2'], ['1']]]
    assert steps['5']['basis_details'][0]['verification']['absolute_residual'] == 0
    assert steps['2']['basis'] == [[['-1'], ['1']]]
    assert 'Distinct eigenvalues' in data['advanced_cases']

def test_phase5_defective_jordan_form():
    data = client.post('/api/eigen', json={'text': '1,1\n0,1'}).json()
    assert 'Defective matrix' in data['advanced_cases']
    assert data['jordan']['available'] is True
    assert data['exact']['steps'][0]['algebraic_multiplicity'] == 2
    assert data['exact']['steps'][0]['geometric_multiplicity'] == 1

def test_phase6_diagonalization_and_tools():
    data = client.post('/api/eigen', json={'text': '4,2\n1,3'}).json()
    assert data['diagonalization']['available'] is True
    assert data['diagonalization']['relative_error'] < 1e-12
    tools = client.post('/api/matrix/tools', json={'text': '4,2\n1,3', 'power': 2}).json()
    ops = tools['operations']
    assert abs(ops['determinant']['value']['real'] - 10) < 1e-9
    assert ops['trace']['value']['real'] == 7
    assert ops['power']['value']['matrix'] == [[18, 14], [7, 11]]
    assert ops['spectral_radius']['value'] == 5
    assert ops['svd']['valid'] and ops['null_space']['value']['dimension'] == 0

def test_phase6_tools_validity_gating():
    tools = client.post('/api/matrix/tools', json={'text': '1,2,3\n4,5,6'}).json()
    assert tools['operations']['determinant']['valid'] is False
    assert tools['operations']['svd']['valid'] is True
    singular = client.post('/api/matrix/tools', json={'text': '1,2\n2,4'}).json()
    assert singular['operations']['inverse']['valid'] is False
    assert singular['operations']['null_space']['value']['dimension'] == 1

def test_phase7_datasets_and_pipeline():
    datasets = client.get('/api/datasets').json()['datasets']
    kinds = {d['id']: d['kind'] for d in datasets}
    assert kinds['iris'] == 'real' and kinds['digits'] == 'real'
    assert kinds['customer'] == 'synthetic' and kinds['vibration'] == 'synthetic'
    data = client.post('/api/pca', json={
        'text': '1,2\n2,1\n4,5\n5,4', 'feature_names': ['Sensor A', 'Sensor B'],
    }).json()
    assert data['pipeline']['stages'][0] == 'Original Dataset'
    assert data['pipeline']['storage']['original_values'] == 8
    assert data['dataset_profile']['duplicate_rows'] == 0

def test_phase7_missing_and_feature_selection():
    assert client.post('/api/pca', json={'text': '1,2,9\n2,,9\n4,5,9\n5,4,9'}).status_code == 422
    data = client.post('/api/pca', json={
        'text': '1,2,9\n2,,9\n4,5,9\n5,4,9', 'missing_strategy': 'mean_impute',
        'selected_features': [0, 1], 'feature_names': ['A', 'B', 'ID'],
    }).json()
    assert data['dataset_profile']['missing_cells'] == [[2, 2]]
    assert data['feature_names'] == ['A', 'B']

def test_phase8_vibration_permanent_regression():
    data = client.get('/api/demos/vibration').json()
    assert data['mean'] == [3, 3]
    assert data['covariance'] == [[10/3, 8/3], [8/3, 10/3]]
    assert abs(data['eigenvalues'][0] - 6) < 1e-12
    assert abs(data['eigenvalues'][1] - 2/3) < 1e-12
    assert abs(data['explained_variance_percent'][0] - 90) < 1e-9
    assert abs(data['explained_variance_percent'][1] - 10) < 1e-9
    assert all(abs(v-e) < 1e-12 for row, erow in zip(data['reconstruction'], [[1.5,1.5],[1.5,1.5],[4.5,4.5],[4.5,4.5]]) for v, e in zip(row, erow))
    assert abs(data['mse'] - 0.25) < 1e-12

def test_phase8_image_iris_digits_demos():
    image = client.post('/api/demos/image', json={
        'channels': [[[200,180,120],[190,210,150],[120,150,220]]], 'k': 1, 'mode': 'grayscale'}).json()
    assert image['mse'] >= 0 and image['psnr_db'] > 0
    iris = client.get('/api/demos/iris-ml').json()
    assert iris['train_size'] + iris['test_size'] == 150
    assert 0 <= iris['before_pca']['accuracy'] <= 1
    assert 0 <= iris['after_pca']['accuracy'] <= 1
    digits = client.get('/api/demos/digits?index=0&k=5').json()
    assert len(digits['pixel_feature_vector']) == 64
    assert len(digits['reduced_feature_vector']) == 5

def test_phase9_transform_effects_complex_and_3d():
    rotation = client.post('/api/transform', json={
        'matrix_text': '0,-1\n1,0', 'vector_text': '1,0'}).json()
    assert rotation['has_complex_eigenvalues'] is True
    assert 'no real eigenvector' in rotation['eigenvalue_effects'][0]
    stretch = client.post('/api/transform', json={
        'matrix_text': '2,0\n0,0.5', 'vector_text': '1,1'}).json()
    assert any('Stretching' in e for e in stretch['eigenvalue_effects'])
    assert any('Shrinking' in e for e in stretch['eigenvalue_effects'])
    three = client.post('/api/transform', json={
        'matrix_text': '2,0,0\n0,3,0\n0,0,0.5', 'vector_text': '1,1,1'}).json()
    assert three['dimension'] == 3
    assert three['transformed_vector'] == [2, 3, 0.5]

def test_phase12_explanation_engine_levels():
    eigen = client.post('/api/eigen', json={'text': '4,2\n1,3'}).json()
    record_id = eigen['calculation_record']['id']
    for level in ['beginner', 'academic', 'expert']:
        data = client.get(f'/api/calculations/{record_id}/explanation?level={level}').json()
        assert data['engine'] == 'deterministic'
        assert data['external_language_model_required'] is False
        first = data['steps'][0]
        assert first['step_number'] == 1
        assert first['formula'] == 'det(A-lambda I)=0'
        for key in ['title','explanation','input','output','latex','verification','visualization',
                    'what','why','substitution','intermediate_result','meaning','next']:
            assert key in first
    pca = client.post('/api/pca', json={'text': '1,2\n2,1\n4,5\n5,4'}).json()
    data = client.get(f"/api/calculations/{pca['calculation_record']['id']}/explanation?level=beginner").json()
    assert len(data['steps']) == 5
    assert '90' in str(data['steps'])

def test_phase13_documented_endpoints():
    checks = [
        ('/api/matrix/analyze', {'text': '4,2\n1,3'}),
        ('/api/matrix/determinant', {'text': '4,2\n1,3'}),
        ('/api/matrix/rref', {'text': '-1,2\n1,-2'}),
        ('/api/eigen/solve', {'text': '4,2\n1,3'}),
        ('/api/eigen/verify', {'text': '4,2\n1,3', 'eigenvalue_real': 5, 'vector': [2, 1]}),
        ('/api/eigen/diagonalize', {'text': '4,2\n1,3'}),
        ('/api/pca/analyze', {'text': '1,2\n2,1\n4,5\n5,4'}),
        ('/api/pca/reconstruct', {'text': '1,2\n2,1\n4,5\n5,4'}),
        ('/api/pca/compare', {'text': '1,2\n2,1\n4,5\n5,4', 'components': [1, 2]}),
        ('/api/images/compress', {'channels': [[[200,180],[190,210]]], 'k': 1}),
        ('/api/reports/pdf', {'text': '1,2\n2,1\n4,5\n5,4'}),
        ('/api/reports/pptx', {'text': '1,2\n2,1\n4,5\n5,4'}),
        ('/api/reports/csv', {'text': '1,2\n2,1\n4,5\n5,4'}),
    ]
    for url, body in checks:
        response = client.post(url, json=body)
        assert response.status_code == 200, url
        payload = response.json()
        assert 'calculation_id' in payload and 'data' in payload
        assert ': NaN' not in response.text and ': Infinity' not in response.text
    assert client.get('/api/examples').status_code == 200
    assert client.get('/api/health').status_code == 200
    assert client.get('/api/openapi.json').status_code == 200
    upload = client.post('/api/datasets/upload',
                         files={'file': ('x.csv', b'1,2\n3,4', 'text/csv')})
    assert upload.json()['data']['rows'] == 2
    bad = client.post('/api/datasets/upload',
                      files={'file': ('x.exe', b'nope', 'application/octet-stream')})
    assert bad.status_code == 415
    job = client.post('/api/jobs/eigen', json={'text': '4,2\n1,3'}).json()['data']['job_id']
    assert client.delete(f'/api/jobs/{job}').status_code == 200

def test_phase14_full_report_exports():
    import base64
    data = client.post('/api/reports/full', json={
        'text': '1,2\n2,1\n4,5\n5,4',
        'feature_names': ['Sensor A', 'Sensor B'], 'units': 'mm/s'}).json()['data']
    assert len(data['sections']) == 24
    assert base64.b64decode(data['pdf_base64']).startswith(b'%PDF')
    assert base64.b64decode(data['pptx_base64'])[:2] == b'PK'
    assert base64.b64decode(data['png_base64']).startswith(bytes([137]) + b'PNG')
    assert '<svg' in data['svg']
    assert 'PC1' in data['csv'] and 'eigenvalues' in data['json']
    assert 'np.linalg.eigh' in data['python_script']
    assert '"nbformat": 4' in data['jupyter_notebook']

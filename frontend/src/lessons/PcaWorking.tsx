import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import KatexEquation from '../components/equations/KatexEquation';
import WorkingMatrix from '../components/matrix/WorkingMatrix';
import { postJson } from '../services/api';
import PcaDataTable from './PcaDataTable';
import PcaPlots, { CovarianceHeatmap, ResidualPlot } from './PcaPlots';
import { readObservations, serializeObservations, validateCsv } from './pcaInput';
import { vibrationSample } from './vibrationSample';
import './pca.css';

type Matrix = number[][];
export type PcaResult = {
  feature_names: string[];
  observations: Matrix;
  mean: number[];
  scale: number[];
  standardized: boolean;
  transformed_input: Matrix;
  covariance: Matrix;
  eigenvalues: number[];
  components: Matrix;
  shares_percent: number[];
  cumulative_percent: number[];
  k: number;
  scores: Matrix;
  reconstruction: Matrix;
  residuals: Matrix;
  total_squared_error: number;
  mse: number;
  rmse: number;
  retained_percent: number;
  method: string;
  checks: Record<string, number | boolean>;
  pipeline: {
    centered: Matrix;
    sum_of_products: Matrix;
    covariance_divisor: number;
    projection_matrix_W: Matrix;
    squared_errors: Matrix;
    mean_calculations: { feature: string; sum: number; mean: number }[];
    storage: {
      original_values: number; scores_values: number; component_weights: number;
      means: number; scales: number; total_stored_values: number;
    };
  };
};

const sampleNames = ['Sensor 1', 'Sensor 2'];
const sampleRows = serializeObservations(readObservations(vibrationSample));
type Selection = 'manual' | 'variance';
const fmt = (value: number) => Number(value.toPrecision(8)).toString();

export default function PcaWorking({ onInspectCovariance }: {
  onInspectCovariance: (matrix: Matrix) => void;
}) {
  const [text, setText] = useState(vibrationSample);
  const [inputMode, setInputMode] = useState<'table' | 'paste'>('table');
  const [featureNames, setFeatureNames] = useState(sampleNames);
  const [csvHeader, setCsvHeader] = useState(false);
  const [selection, setSelection] = useState<Selection>('manual');
  const [components, setComponents] = useState('1');
  const [target, setTarget] = useState('90');
  const [standardize, setStandardize] = useState(false);
  const [result, setResult] = useState<PcaResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState(false);
  const [runRevision, setRunRevision] = useState(0);
  const request = useRef<AbortController | null>(null);
  const uploadRevision = useRef(0);
  const { rows, inputError } = useMemo(() => {
    try {
      return { rows: readObservations(text), inputError: '' };
    } catch (failure) {
      return { rows: [], inputError: failure instanceof Error ? failure.message : 'Invalid observations.' };
    }
  }, [text]);
  const featureCount = rows.reduce((width, row) => Math.max(width, row.length), 0);
  const names = Array.from({ length: featureCount }, (_, index) => featureNames[index] ?? ('Feature ' + (index + 1)));
  const isSample = rows.length === 8 && serializeObservations(rows) === sampleRows;
  const validControls = selection === 'manual'
    ? Number.isInteger(Number(components)) && Number(components) >= 1 && Number(components) <= featureCount
    : Number(target) > 0 && Number(target) <= 100;

  function clear() {
    request.current?.abort();
    setResult(null);
    setError('');
    setLoading(false);
  }

  function replaceData(value: string, newNames = featureNames) {
    uploadRevision.current++;
    clear();
    setLive(false);
    setText(value);
    if (newNames !== featureNames) setFeatureNames(newNames);
  }

  useEffect(() => () => { uploadRevision.current++; }, []);

  useEffect(() => {
    if (!live || !text.trim() || inputError || !validControls) return;
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await postJson<PcaResult>('/api/pca/working', {
          text,
          feature_names: featureNames.map((name, index) => name.trim() || ('Feature ' + (index + 1))),
          k: selection === 'manual' ? Number(components) : null,
          target_percent: selection === 'variance' ? Number(target) : 90,
          standardize,
        }, controller.signal);
        if (!controller.signal.aborted) setResult(data);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : String(failure));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [text, featureNames, components, selection, target, standardize, inputError, validControls, live, runRevision]);

  function solve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear();
    if (rows.length < 2) {
      setError('Enter at least two observation rows.');
      return;
    }
    if (rows.some((row) => row.length !== featureCount || row.some((cell) => !cell.trim()))) {
      setError('Give every row the same number of values and fill any missing cells.');
      return;
    }
    setLive(true);
    setRunRevision((revision) => revision + 1);
  }

  function editCell(row: number, column: number, value: string) {
    const updated = rows.map((cells, index) => index === row
      ? Array.from({ length: featureCount }, (_, cell) => cell === column ? value : (cells[cell] ?? ''))
      : cells);
    replaceData(serializeObservations(updated));
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const ticket = ++uploadRevision.current;
    try {
      if (file.size > 1024 * 1024) throw new Error('Choose a CSV file smaller than 1 MiB.');
      const parsed = validateCsv(await file.text(), csvHeader);
      if (ticket !== uploadRevision.current) return;
      replaceData(parsed.text, parsed.featureNames ?? []);
      setComponents('1');
      setInputMode('table');
    } catch (failure) {
      if (ticket === uploadRevision.current) setError(failure instanceof Error ? failure.message : 'Could not read the CSV.');
    }
  }

  return (
    <>
      <div className="spectrum-workspace">
      <form className="spectrum-panel pca-input" onSubmit={solve}>
        <h3>Observations</h3>
        <p className="muted" id="pca-input-help">{isSample
          ? 'Synthetic vibration readings in mm/s.'
          : 'Each row is one observation. Each column is one feature.'}{' '}
          {rows.length > 0 && <strong>{rows.length} rows × {featureCount} features</strong>}
        </p>
        <div className="pca-input-toolbar">
          <div role="group" aria-label="Observation input method">
            <button type="button" aria-pressed={inputMode === 'table'} onClick={() => setInputMode('table')}>Edit table</button>
            <button type="button" aria-pressed={inputMode === 'paste'} onClick={() => setInputMode('paste')}>Paste data</button>
          </div>
          <label htmlFor="pca-csv" className="pca-upload">
            Upload CSV
            <input id="pca-csv" type="file" accept=".csv,text/csv" onChange={upload} />
          </label>
        </div>
        {inputMode === 'table' && rows.length > 0 ? (
          <PcaDataTable rows={rows} names={names} onChange={editCell} onRename={(column, name) => {
            clear();
            setFeatureNames(names.map((value, index) => index === column ? name : value));
          }} />
        ) : (
          <textarea id="pca-observations" aria-label="Observations" aria-describedby="pca-input-help"
            rows={6} value={text}
            placeholder="1, 2&#10;2, 1" onChange={(event) => replaceData(event.target.value, [])} spellCheck={false} />
        )}
        {inputError && <p className="error" role="alert">{inputError}</p>}
        <div className="spectrum-actions">
          {selection === 'manual' ? (
            <label>Component count{' '}
              <input type="number" min={1} max={featureCount || 1} step={1} required value={components}
                onChange={(event) => { clear(); setComponents(event.target.value); }} />
            </label>
          ) : (
            <label>Target variance (%) {' '}
              <input type="number" min={0.01} max={100} step="any" required value={target}
                onChange={(event) => { clear(); setTarget(event.target.value); }} />
            </label>
          )}
        </div>
        <div className="spectrum-actions">
          <button className="primary" disabled={loading || !text.trim() || Boolean(inputError) || !validControls}>
            {loading ? 'Calculating…' : 'Run PCA'}
          </button>
          <button type="button" onClick={() => {
            replaceData(vibrationSample, sampleNames);
            setSelection('manual');
            setComponents('1');
            setTarget('90');
            setStandardize(false);
            setInputMode('table');
          }}>Load vibration data</button>
        </div>
        <details className="pca-options">
          <summary>PCA options</summary>
          <label>Choose components by{' '}
            <select value={selection} onChange={(event) => { clear(); setSelection(event.target.value as Selection); }}>
              <option value="manual">Component count</option>
              <option value="variance">Variance target</option>
            </select>
          </label>
          <label className="vector-option">
            <input type="checkbox" checked={standardize}
              onChange={(event) => { clear(); setStandardize(event.target.checked); }} />
            Standardize each feature before PCA
          </label>
          <label className="vector-option">
            <input type="checkbox" checked={csvHeader} onChange={(event) => setCsvHeader(event.target.checked)} />
            CSV includes feature names in the first row
          </label>
        </details>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <section className="spectrum-panel result-panel" aria-labelledby="pca-results" aria-busy={loading}>
        <h3 id="pca-results">PCA results</h3>
        {result ? <PcaSummary result={result} isSample={isSample} /> : (
          <p className="muted" role="status">{loading
            ? 'Calculating principal components…'
            : 'Run PCA to see how the component count affects variance, reconstruction, and storage.'}</p>
        )}
      </section>
      </div>
      <PcaPlots result={result} />
      {result && <PcaSteps result={result} onInspectCovariance={onInspectCovariance} />}
    </>
  );
}

function PcaSummary({ result, isSample }: { result: PcaResult; isSample: boolean }) {
  const { original_values: raw, total_stored_values: stored } = result.pipeline.storage;
  const mse = result.mse < Number.EPSILON && result.k === result.mean.length ? '≈ 0' : fmt(result.mse);
  const retained = Math.min(100, Math.max(0, result.retained_percent));
  const reduction = (raw - stored) / raw * 100;
  return (
    <>
      <dl className="lesson-metrics">
        <div><dt>Features per row</dt><dd>{result.mean.length} → {result.k}</dd></div>
        <div><dt>Variance retained</dt><dd>{Number(retained.toFixed(2))}%</dd></div>
        <div><dt>Reconstruction MSE{isSample && ' (mm/s)²'}</dt><dd>{mse}</dd></div>
        <div><dt>Values stored</dt><dd>{stored} vs {raw} raw</dd></div>
      </dl>
      <meter className="variance-meter" min={0} max={100} value={retained} aria-label="Variance retained" />
      <p>{stored < raw ? `${fmt(reduction)}% fewer values, including the PCA model.`
        : stored === raw ? 'Storage breaks even after including the PCA model.'
        : `The retained scores and PCA model use ${stored - raw} extra values for this dataset.`}</p>
      {isSample && <p className="muted">The scores summarize shared vibration and can serve as inputs to a monitoring model.</p>}
    </>
  );
}

function PcaSteps({ result, onInspectCovariance }: { result: PcaResult; onInspectCovariance: (matrix: Matrix) => void }) {
  const { pipeline } = result;
  const observations = result.observations.length;
  const features = result.mean.length;
  const totalVariance = result.eigenvalues.reduce((sum, value) => sum + value, 0);
  return (
    <section className="spectrum-panel working-panel" aria-labelledby="pca-working">
      <h3 id="pca-working">Step-by-step PCA</h3>
      <details>
        <summary>1. Calculate means and center the data</summary>
        <WorkingMatrix label="Original data X" rows={result.observations} />
        <ul>{pipeline.mean_calculations.map(({ feature, sum, mean }, index) => (
          <li key={index}>{feature}: sum ÷ {observations} = {fmt(sum)} ÷ {observations} = {fmt(mean)}</li>
        ))}</ul>
        <WorkingMatrix label="Centered data X − μ" rows={pipeline.centered} />
        {result.standardized && <>
          <WorkingMatrix label="Sample standard deviations s" rows={[result.scale]} />
          <WorkingMatrix label="Standardized data Z = (X − μ) / s" rows={result.transformed_input} />
        </>}
      </details>
      <details>
        <summary>2. Calculate the sample covariance</summary>
        <p>Let Z be the {result.standardized ? 'standardized' : 'centered'} data. Divide the cross-products by one less than the number of observations.</p>
        <KatexEquation latex={'C = \\frac{Z^{\\mathsf{T}}Z}{' + observations + ' - 1}'} fallback="C = ZᵀZ / (n − 1)" />
        <WorkingMatrix label="Cross-products ZᵀZ" rows={pipeline.sum_of_products} />
        <WorkingMatrix label={`Sample covariance C = ZᵀZ / ${pipeline.covariance_divisor}`} rows={result.covariance} />
        <CovarianceHeatmap covariance={result.covariance} names={result.feature_names} />
      </details>
      <details>
        <summary>3. Find principal components and explained variance</summary>
        <p>{result.method}. Each unit direction satisfies Cv = λv. The variance share is λ / {fmt(totalVariance)} × 100%.</p>
        <WorkingMatrix label="Rows show component number, eigenvalue, variance %, and cumulative %"
          rows={result.eigenvalues.map((value, i) => [i + 1, value, result.shares_percent[i], result.cumulative_percent[i]])} />
        <WorkingMatrix label="Principal directions V (eigenvectors in columns)" rows={result.components} />
        <button onClick={() => onInspectCovariance(result.covariance)}>Work through covariance eigenpairs</button>
        <WorkingMatrix label={`Projection matrix W (first ${result.k} columns of V)`} rows={pipeline.projection_matrix_W} />
      </details>
      <details>
        <summary>4. Project and reconstruct</summary>
        <KatexEquation latex="T = ZW" fallback="T = ZW" />
        <div className="pca-dimension-flow" aria-label="Projection matrix dimensions">
          <span><b>{observations} × {features}</b>Input data Z</span>
          <span aria-hidden="true">×</span>
          <span><b>{features} × {result.k}</b>Weights W</span>
          <span aria-hidden="true">=</span>
          <span><b>{observations} × {result.k}</b>Extracted scores T</span>
        </div>
        <p>Each score is a weighted sum of the centered{result.standardized ? ' and scaled' : ''} features. The weights are the retained eigenvectors.</p>
        <WorkingMatrix label="Extracted features T = ZW" rows={result.scores} />
        <WorkingMatrix label={result.standardized ? 'Reconstruction X̂ = (TWᵀ) × s + μ' : 'Reconstruction X̂ = TWᵀ + μ'}
          rows={result.reconstruction} />
      </details>
      <details>
        <summary>5. Measure error, storage, and verify</summary>
        <ResidualPlot result={result} />
        <WorkingMatrix label="Residuals X − X̂" rows={result.residuals} />
        <WorkingMatrix label="Squared errors (X − X̂)²" rows={pipeline.squared_errors} />
        <p>MSE = {fmt(result.total_squared_error)} ÷ ({observations} × {features}) = {fmt(result.mse)}.</p>
        <p>RMSE = √MSE = {fmt(result.rmse)}. The retained components discard {fmt(Math.max(0, 100 - result.retained_percent))}% of the variance and reduce feature dimensions by {fmt((1 - result.k / features) * 100)}%.</p>
        <p>Stored numbers = {pipeline.storage.scores_values} scores + {pipeline.storage.component_weights} weights
          + {pipeline.storage.means} means{pipeline.storage.scales ? ` + ${pipeline.storage.scales} scales` : ''}
          {' '}= {pipeline.storage.total_stored_values}. Original data contains {pipeline.storage.original_values} values.</p>
        <ul className="lesson-checks">{Object.entries(result.checks).map(([name, value]) => (
          <li key={name}>{typeof value === 'boolean' ? `${value ? 'Pass' : 'Fail'} · ${checkLabel(name)}` : `Eigenpair residual: ${fmt(value)}`}</li>
        ))}</ul>
      </details>
    </section>
  );
}

function checkLabel(name: string) {
  if (name === 'sklearn_eigenvalues_agree') return 'Eigenvalues agree with scikit-learn';
  if (name === 'sklearn_variance_shares_agree') return 'Variance shares agree with scikit-learn';
  return name;
}

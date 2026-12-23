import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import KatexEquation from '../components/equations/KatexEquation';
import WorkingMatrix from '../components/matrix/WorkingMatrix';
import CalculationSteps from '../components/CalculationSteps';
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
            <div className="pca-component-control">
              <label>Component count{' '}
                <input type="number" min={1} max={featureCount || 1} step={1} required value={components}
                  onChange={(event) => { clear(); setComponents(event.target.value); }} />
              </label>
              {featureCount > 1 && <input type="range" aria-label="Retained components" min={1} max={featureCount}
                value={Math.min(featureCount, Math.max(1, Number(components) || 1))}
                onChange={(event) => { clear(); setComponents(event.target.value); }} />}
            </div>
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
    </>
  );
}

function PcaSteps({ result, onInspectCovariance }: { result: PcaResult; onInspectCovariance: (matrix: Matrix) => void }) {
  const { pipeline } = result;
  const observations = result.observations.length;
  const features = result.mean.length;
  const totalVariance = result.eigenvalues.reduce((sum, value) => sum + value, 0);
  const first = pipeline.mean_calculations[0];
  const storage = pipeline.storage;
  return (
    <section className="spectrum-panel working-panel" aria-labelledby="pca-working">
      <h3 id="pca-working">Step-by-step PCA</h3>
      <CalculationSteps steps={[
        {
          shortTitle: 'Center',
          title: 'Calculate means and center the data',
          content: <>
            <p>Find each column’s mean, then subtract it from every entry in that column.</p>
            <p className="step-callout">For {first.feature}, the mean is {fmt(first.sum)} ÷ {observations} = <strong>{fmt(first.mean)}</strong>.
              The first entry becomes {fmt(result.observations[0][0])} − {fmt(first.mean)} = <strong>{fmt(pipeline.centered[0][0])}</strong>.</p>
            <WorkingMatrix label="Feature means μ" rows={[result.mean]} />
            <WorkingMatrix label="Centered data X − μ" rows={pipeline.centered} />
            {result.standardized && <>
              <p>Standardization also divides each centered feature by its sample standard deviation.</p>
              <WorkingMatrix label="Standardized data Z = (X − μ) / s" rows={result.transformed_input} />
            </>}
          </>,
        },
        {
          shortTitle: 'Covariance',
          title: 'Calculate the sample covariance',
          content: <>
            <p>Multiply the {result.standardized ? 'standardized' : 'centered'} columns pairwise and divide their sums by {observations} − 1.</p>
            <p className="step-callout">The first feature’s variance is {fmt(pipeline.sum_of_products[0][0])} ÷ {pipeline.covariance_divisor} = <strong>{fmt(result.covariance[0][0])}</strong>.</p>
            <CovarianceHeatmap covariance={result.covariance} names={result.feature_names} />
            <details><summary>Show the covariance matrices</summary>
              <KatexEquation latex={'C = \\frac{Z^{\\mathsf{T}}Z}{' + observations + ' - 1}'} fallback="C = ZᵀZ / (n − 1)" />
              <div className="step-matrices">
                <WorkingMatrix label="Cross-products ZᵀZ" rows={pipeline.sum_of_products} />
                <WorkingMatrix label="Sample covariance C" rows={result.covariance} />
              </div>
            </details>
          </>,
        },
        {
          shortTitle: 'Eigenpairs',
          title: 'Find principal components and explained variance',
          content: <>
            <p>Each covariance eigenvector gives a principal direction. Its eigenvalue measures the variance along that direction.</p>
            <p className="step-callout">The largest eigenvalue is {fmt(result.eigenvalues[0])}. Divide it by the total variance, {fmt(totalVariance)}, to get <strong>{fmt(result.shares_percent[0])}%</strong>.</p>
            <WorkingMatrix label="Retained eigenvectors W (one per column)" rows={pipeline.projection_matrix_W} />
            <button onClick={() => onInspectCovariance(result.covariance)}>Work through covariance eigenpairs</button>
            <details><summary>Show all eigenvalues and directions</summary>
              <WorkingMatrix label="Component, eigenvalue, variance %, and cumulative %" rows={result.eigenvalues.map((value, i) =>
                [i + 1, value, result.shares_percent[i], result.cumulative_percent[i]])} />
              <WorkingMatrix label="Principal directions V (one per column)" rows={result.components} />
            </details>
          </>,
        },
        {
          shortTitle: 'Project',
          title: 'Project and reconstruct',
          content: <>
            <p>Multiply the prepared data by the retained eigenvectors to obtain one score per component. Reconstruct the readings by reversing the projection and adding the means back.</p>
            <div className="pca-dimension-flow" aria-label="Projection matrix dimensions">
              <span><b>{observations} × {features}</b>Input Z</span><span aria-hidden="true">×</span>
              <span><b>{features} × {result.k}</b>Weights W</span><span aria-hidden="true">=</span>
              <span><b>{observations} × {result.k}</b>Scores T</span>
            </div>
            <p className="step-callout">The first observation’s score on PC 1 is <strong>{fmt(result.scores[0][0])}</strong>.
              Its reconstructed first feature is <strong>{fmt(result.reconstruction[0][0])}</strong>.</p>
            <div className="step-matrices">
              <WorkingMatrix label="Extracted features T = ZW" rows={result.scores} />
              <WorkingMatrix label={result.standardized ? 'Restore scale and mean: (TWᵀ) × s + μ' : 'Reconstruction X̂ = TWᵀ + μ'}
                rows={result.reconstruction} />
            </div>
          </>,
        },
        {
          shortTitle: 'Check results',
          title: 'Measure error, storage, and verify',
          content: <>
            <p>Average the squared differences between the original and reconstructed values. Count the scores and the values needed to reuse the PCA model.</p>
            <p className="step-callout">MSE = {fmt(result.total_squared_error)} ÷ ({observations} × {features}) = <strong>{fmt(result.mse)}</strong>.
              Storage uses <strong>{storage.total_stored_values}</strong> values instead of <strong>{storage.original_values}</strong> original readings.</p>
            <ul className="lesson-checks">{Object.entries(result.checks).filter(([, value]) => typeof value === 'boolean').map(([name, value]) => (
              <li key={name}>{value ? 'Pass' : 'Fail'} · {checkLabel(name)}</li>
            ))}</ul>
            <details><summary>Show residuals and storage breakdown</summary>
              <ResidualPlot result={result} />
              <WorkingMatrix label="Squared errors (X − X̂)²" rows={pipeline.squared_errors} />
              <p>{storage.scores_values} scores + {storage.component_weights} weights + {storage.means} means
                {storage.scales > 0 && ` + ${storage.scales} scales`} = {storage.total_stored_values} stored values.</p>
            </details>
          </>,
        },
      ]} />
    </section>
  );
}

function checkLabel(name: string) {
  if (name === 'sklearn_eigenvalues_agree') return 'Eigenvalues agree with scikit-learn';
  if (name === 'sklearn_variance_shares_agree') return 'Variance shares agree with scikit-learn';
  return name;
}

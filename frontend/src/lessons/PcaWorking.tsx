import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import WorkingMatrix from '../components/matrix/WorkingMatrix';
import { postJson } from '../services/api';

type Matrix = number[][];
type PcaResult = {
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

const vibrationSample = '1, 2\n2, 1\n4, 5\n5, 4\n6, 7\n7, 6\n8, 9\n9, 8';
const fmt = (value: number) => Number(value.toPrecision(8)).toString();

export default function PcaWorking({ onInspectCovariance }: {
  onInspectCovariance: (matrix: Matrix) => void;
}) {
  const [text, setText] = useState(vibrationSample);
  const [selection, setSelection] = useState('manual');
  const [components, setComponents] = useState('1');
  const [target, setTarget] = useState('90');
  const [standardize, setStandardize] = useState(false);
  const [result, setResult] = useState<PcaResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isSample = text === vibrationSample;
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function clear() {
    request.current?.abort();
    setResult(null);
    setError('');
    setLoading(false);
  }

  async function solve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      const data = await postJson<PcaResult>('/api/pca/working', {
        text,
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
  }

  return (
    <>
      <div className="spectrum-workspace">
      <form className="spectrum-panel pca-input" onSubmit={solve}>
        <label htmlFor="pca-observations">Observations</label>
        <p className="muted" id="pca-input-help">{isSample
          ? 'Eight example windows. Each row contains readings from two sensors in mm/s.'
          : 'Enter one observation per row and one feature per column.'}</p>
        <textarea id="pca-observations" aria-describedby="pca-input-help" rows={5} required value={text}
          onChange={(event) => { clear(); setText(event.target.value); }} spellCheck={false} />
        <div className="spectrum-actions">
          {selection === 'manual' ? (
            <label>Component count{' '}
              <input type="number" min={1} step={1} required value={components}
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
          <button className="primary" disabled={loading || !text.trim()}>{loading ? 'Calculating…' : 'Run PCA'}</button>
          <button type="button" onClick={() => {
            clear(); setText(vibrationSample); setSelection('manual'); setComponents('1'); setTarget('90'); setStandardize(false);
          }}>Load vibration data</button>
        </div>
        <details className="pca-options">
          <summary>PCA options</summary>
          <label>Choose components by{' '}
            <select value={selection} onChange={(event) => { clear(); setSelection(event.target.value); }}>
              <option value="manual">Component count</option>
              <option value="variance">Variance target</option>
            </select>
          </label>
          <label className="vector-option">
            <input type="checkbox" checked={standardize}
              onChange={(event) => { clear(); setStandardize(event.target.checked); }} />
            Standardize each feature before PCA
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
        <p>Let Z be the {result.standardized ? 'standardized' : 'centered'} data. C = ZᵀZ / ({observations} − 1).</p>
        <WorkingMatrix label="Cross-products ZᵀZ" rows={pipeline.sum_of_products} />
        <WorkingMatrix label={`Sample covariance C = ZᵀZ / ${pipeline.covariance_divisor}`} rows={result.covariance} />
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
        <WorkingMatrix label="Extracted features T = ZW" rows={result.scores} />
        <WorkingMatrix label={result.standardized ? 'Reconstruction X̂ = (TWᵀ) × s + μ' : 'Reconstruction X̂ = TWᵀ + μ'}
          rows={result.reconstruction} />
      </details>
      <details>
        <summary>5. Measure error, storage, and verify</summary>
        <WorkingMatrix label="Residuals X − X̂" rows={result.residuals} />
        <WorkingMatrix label="Squared errors (X − X̂)²" rows={pipeline.squared_errors} />
        <p>MSE = {fmt(result.total_squared_error)} ÷ ({observations} × {features}) = {fmt(result.mse)}.</p>
        <p>Stored numbers = {pipeline.storage.scores_values} scores + {pipeline.storage.component_weights} weights
          + {pipeline.storage.means} means{pipeline.storage.scales ? ` + ${pipeline.storage.scales} scales` : ''}
          {' '}= {pipeline.storage.total_stored_values}. Original data contains {pipeline.storage.original_values} values.</p>
        <ul className="lesson-checks">{Object.entries(result.checks).map(([name, value]) => (
          <li key={name}>{typeof value === 'boolean' ? `${value ? 'Pass' : 'Fail'} · ${name}` : `Eigenpair residual: ${fmt(value)}`}</li>
        ))}</ul>
      </details>
    </section>
  );
}

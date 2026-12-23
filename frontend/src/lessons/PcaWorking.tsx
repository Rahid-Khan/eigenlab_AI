import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import KatexEquation from '../components/equations/KatexEquation';
import WorkingMatrix from '../components/matrix/WorkingMatrix';
import CalculationSteps from '../components/CalculationSteps';
import { postJson } from '../services/api';
import PcaDataTable from './PcaDataTable';
import PcaPlots, { CovarianceHeatmap, ResidualPlot, VariancePlot } from './PcaPlots';
import { prepareDataset, profileColumns, readObservations, serializeObservations, validateCsv } from './pcaInput';
import type { ColumnMode, MissingPolicy } from './pcaInput';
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
const fmt = (value: number) => Math.abs(value) < 1e-12 ? '0' : Number(value.toPrecision(8)).toString();

export default function PcaWorking({ onInspectCovariance, sampleComponents }: {
  onInspectCovariance: (matrix: Matrix) => void;
  sampleComponents?: number;
}) {
  const [text, setText] = useState(vibrationSample);
  const [inputMode, setInputMode] = useState<'table' | 'paste'>('table');
  const [featureNames, setFeatureNames] = useState(sampleNames);
  const [csvHeader, setCsvHeader] = useState(false);
  const [columnModes, setColumnModes] = useState<Partial<Record<number, ColumnMode>>>({});
  const [missingPolicy, setMissingPolicy] = useState<MissingPolicy>('reject');
  const [preparationOpen, setPreparationOpen] = useState(false);
  const [selection, setSelection] = useState<Selection>('manual');
  const [components, setComponents] = useState(String(sampleComponents ?? 1));
  const [target, setTarget] = useState('90');
  const [standardize, setStandardize] = useState(false);
  const [result, setResult] = useState<PcaResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState(sampleComponents !== undefined);
  const [workingStep, setWorkingStep] = useState(0);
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
  const names = useMemo(() => Array.from({ length: featureCount }, (_, index) =>
    featureNames[index] ?? ('Feature ' + (index + 1))), [featureCount, featureNames]);
  const profiles = useMemo(() => profileColumns(rows, names.map((name, index) =>
    name.trim() || ('Feature ' + (index + 1)))), [rows, names]);
  const { prepared, dataIssue } = useMemo(() => {
    const issue = inputError || (rows.length < 2 ? 'Enter at least two observation rows.'
      : rows.length > 500 || featureCount > 100 || rows.length * featureCount > 20_000
        ? 'Use at most 500 observations, 100 columns, and 20,000 cells.'
        : rows.some((row) => row.length !== featureCount) ? 'Give each row the same number of columns.' : '');
    if (issue) return { prepared: null, dataIssue: issue };
    try {
      return { prepared: prepareDataset(rows, profiles, columnModes, missingPolicy), dataIssue: '' };
    } catch (failure) {
      return { prepared: null, dataIssue: failure instanceof Error ? failure.message : 'The dataset could not be prepared.' };
    }
  }, [inputError, rows, featureCount, profiles, columnModes, missingPolicy]);
  const analysisFeatures = prepared?.names.length ?? 0;
  const componentValue = Number(components) > analysisFeatures && analysisFeatures > 0
    ? String(analysisFeatures) : components;
  const isSample = rows.length === 8 && serializeObservations(rows) === sampleRows;
  const showSampleReset = !isSample || names.some((name, index) => name !== sampleNames[index])
    || selection !== 'manual' || components !== '1' || standardize || inputMode === 'paste';
  const validControls = selection === 'manual'
    ? Number.isInteger(Number(componentValue)) && Number(componentValue) >= 1 && Number(componentValue) <= analysisFeatures
    : Number(target) > 0 && Number(target) <= 100;
  const updating = loading || (live && !dataIssue && validControls && !result && !error);

  function clear() {
    request.current?.abort();
    setResult(null);
    setError('');
    setLoading(false);
  }

  function replaceData(value: string, newNames = featureNames) {
    uploadRevision.current++;
    clear();
    setText(value);
    if (newNames !== featureNames) setFeatureNames(newNames);
  }

  useEffect(() => () => { uploadRevision.current++; }, []);

  useEffect(() => {
    if (!live || !prepared || !validControls) return;
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await postJson<PcaResult>('/api/pca/working', {
          text: prepared.text,
          feature_names: prepared.names,
          k: selection === 'manual' ? Number(componentValue) : null,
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
  }, [prepared, componentValue, selection, target, standardize, validControls, live, runRevision]);

  function solve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear();
    if (dataIssue) {
      setError(dataIssue);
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
      const importedRows = readObservations(parsed.text);
      const importedNames = parsed.featureNames ?? importedRows[0].map((_, index) => 'Feature ' + (index + 1));
      const importedProfiles = profileColumns(importedRows, importedNames);
      const hasMixedColumns = importedProfiles.some(({ suggested }) => suggested !== 'number');
      setColumnModes({});
      setMissingPolicy('reject');
      setPreparationOpen(hasMixedColumns);
      if (importedProfiles.some(({ suggested }) => suggested === 'date')) setStandardize(true);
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
          <p className="muted" id="pca-input-help">{isSample && !prepared?.encoded && !prepared?.ignored
            ? 'Synthetic vibration readings in mm/s.'
            : 'Each row is one observation. Prepare the columns you want to analyze.'}{' '}
            {rows.length > 0 && <strong>{rows.length} rows × {featureCount} columns</strong>}
          </p>
          <div className="pca-input-toolbar">
            <div role="group" aria-label="Observation input method">
              <button type="button" aria-pressed={inputMode === 'table'} onClick={() => setInputMode('table')}>Edit table</button>
              <button type="button" aria-pressed={inputMode === 'paste'} onClick={() => setInputMode('paste')}>Paste data</button>
            </div>
            <label htmlFor="pca-csv" className="pca-upload">
              Upload CSV
              <input id="pca-csv" type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" onChange={upload} />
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
              placeholder="1, 2&#10;2, 1" onChange={(event) => {
                replaceData(event.target.value, []);
                setColumnModes({});
              }} spellCheck={false} />
          )}
          <details className="pca-options" open={preparationOpen} onToggle={(event) => setPreparationOpen(event.currentTarget.open)}>
            <summary>Data preparation{prepared && (prepared.encoded || prepared.ignored > 0) &&
              ` · ${analysisFeatures} features, ${prepared.ignored} columns excluded`}</summary>
            <p className="muted">Categories become indicator columns. ISO dates become days. High-cardinality text and likely identifiers are excluded by default.</p>
            <div className="table-wrap pca-preparation-columns">
              <table>
                <thead><tr><th scope="col">Input column</th><th scope="col">Use as</th></tr></thead>
                <tbody>{profiles.map(({ name, suggested }, index) => (
                  <tr key={index}>
                    <th scope="row">{name}</th>
                    <td><select aria-label={`Use ${name} as`} value={columnModes[index] ?? 'auto'} onChange={(event) => {
                      clear();
                      setColumnModes((current) => ({ ...current, [index]: event.target.value as ColumnMode }));
                    }}>
                      <option value="auto">Auto · {suggested === 'ignore' ? 'exclude' : suggested}</option>
                      <option value="number">Number</option>
                      <option value="date">ISO date</option>
                      <option value="category">Category</option>
                      <option value="ignore">Exclude</option>
                    </select></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <label className="vector-option">Missing values{' '}
              <select value={missingPolicy} onChange={(event) => { clear(); setMissingPolicy(event.target.value as MissingPolicy); }}>
                <option value="reject">Require complete values</option>
                <option value="impute">Fill missing values</option>
              </select>
            </label>
            {missingPolicy === 'impute' && <p className="muted">Uses the column median for numbers and dates, and a separate blank category for text.</p>}
          </details>
          {text.trim() && dataIssue && <p className="error" role="alert">{dataIssue}</p>}
          <div className="spectrum-actions">
            {selection === 'manual' ? (
              <div className="pca-component-control">
                <label>Component count{' '}
                  <input type="number" min={1} max={analysisFeatures || 1} step={1} required value={componentValue}
                    onChange={(event) => { clear(); setComponents(event.target.value); }} />
                </label>
                {analysisFeatures > 1 && <input type="range" aria-label="Retained components" min={1} max={analysisFeatures}
                  value={Math.min(analysisFeatures, Math.max(1, Number(componentValue) || 1))}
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
            <button className="primary" disabled={loading || !prepared || !validControls}>
              {loading ? 'Calculating…' : 'Run PCA'}
            </button>
            {showSampleReset && <button type="button" onClick={() => {
              replaceData(vibrationSample, sampleNames);
              setSelection('manual');
              setComponents('1');
              setTarget('90');
              setStandardize(false);
              setColumnModes({});
              setMissingPolicy('reject');
              setPreparationOpen(false);
              setInputMode('table');
            }}>Load vibration data</button>}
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
        <div className="pca-result-stack">
          <section className="spectrum-panel result-panel" aria-labelledby="pca-results" aria-busy={updating}>
            <h3 id="pca-results">PCA results</h3>
            {result ? <PcaSummary result={result} isSample={isSample && !standardize && !prepared?.encoded}
              encoded={Boolean(prepared?.encoded)} /> : (
              <p className="muted" role="status">{updating ? 'Calculating principal components…'
                : error ? 'Review the message beside the inputs.'
                : live && (dataIssue || !validControls) ? 'Complete the inputs to update the results.'
                : 'Run PCA to see the results.'}</p>
            )}
          </section>
          <VariancePlot result={result} />
        </div>
      </div>
      <PcaPlots result={result} />
      {result && <PcaSteps result={result} onInspectCovariance={onInspectCovariance}
        activeStep={workingStep} onStepChange={setWorkingStep} />}
    </>
  );
}

function PcaSummary({ result, isSample, encoded }: { result: PcaResult; isSample: boolean; encoded: boolean }) {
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
        <div><dt>Values stored</dt><dd>{stored} vs {raw} {encoded ? 'encoded' : 'raw'}</dd></div>
      </dl>
      <p>{stored < raw ? `${fmt(reduction)}% fewer values, including the PCA model.`
        : stored === raw ? 'Storage breaks even after including the PCA model.'
        : `The retained scores and PCA model use ${stored - raw} extra values for this dataset.`}</p>
      {encoded && <p className="muted">Error and storage compare numeric features after encoding, rather than the original text or CSV file.</p>}
    </>
  );
}

function PcaSteps({ result, onInspectCovariance, activeStep, onStepChange }: {
  result: PcaResult;
  onInspectCovariance: (matrix: Matrix) => void;
  activeStep: number;
  onStepChange: (step: number) => void;
}) {
  const { pipeline } = result;
  const observations = result.observations.length;
  const features = result.mean.length;
  const totalVariance = result.eigenvalues.reduce((sum, value) => sum + value, 0);
  const first = pipeline.mean_calculations[0];
  const storage = pipeline.storage;
  return (
    <section className="spectrum-panel working-panel" aria-labelledby="pca-working">
      <h3 id="pca-working">Step-by-step PCA</h3>
      <CalculationSteps activeStep={activeStep} onStepChange={onStepChange} steps={[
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

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { postJson } from '../../services/api';
import EigenWorking from './EigenWorking';
import type { EigenWork } from './EigenWorking';

const examples = {
  'Two real eigenvalues': '4, 2\n1, 3',
  'Rotation with complex eigenvalues': '0, -1\n1, 0',
  '3 × 3 triangular matrix': '2, 1, 0\n0, 3, 2\n0, 0, 4',
};

type Complex = { real: number; imaginary: number };
type Eigenvector = { entries: Complex[]; relative_residual: number };
type Spectrum = { order: number; eigenvalues: Complex[]; eigenvectors?: Eigenvector[]; working?: EigenWork };

function format({ real, imaginary }: Complex) {
  const number = (value: number) => Number(value.toPrecision(15)).toString();
  if (!imaginary) return number(real);
  const magnitude = Math.abs(imaginary);
  const term = (magnitude === 1 ? '' : number(magnitude)) + 'i';
  if (!real) return imaginary < 0 ? '−' + term : term;
  return number(real) + (imaginary < 0 ? ' − ' : ' + ') + term;
}

export default function SpectrumSolver({ initialMatrix = examples['Two real eigenvalues'] }: { initialMatrix?: string }) {
  const [matrix, setMatrix] = useState(initialMatrix);
  const [includeVectors, setIncludeVectors] = useState(true);
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<Spectrum | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  function clear() {
    request.current?.abort();
    setResult(null);
    setError('');
    setLoading(false);
  }

  function edit(text: string) {
    clear();
    setMatrix(text);
  }

  async function solve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const spectrum = await postJson<Spectrum>('/api/eigenvalues', {
        text: matrix,
        include_vectors: includeVectors,
        include_working: true,
      }, controller.signal);
      if (!controller.signal.aborted) {
        setSelected(0);
        setResult(spectrum);
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setResult(null);
        setError(failure instanceof Error ? failure.message : 'Could not solve the matrix.');
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const vector = result?.eigenvectors?.[selected];

  return (
    <main className="spectrum-main">
      <h2>Matrix solver</h2>
      <p>Find the values λ and directions v that satisfy Av = λv.</p>
      <div className="spectrum-workspace">
        <form className="spectrum-panel" onSubmit={solve}>
          <label htmlFor="spectrum-matrix">Square matrix</label>
          <p id="spectrum-format" className="muted">
            Enter one row per line. Separate entries with commas or spaces.
          </p>
          <textarea
            id="spectrum-matrix"
            aria-describedby="spectrum-format"
            value={matrix}
            onChange={(event) => edit(event.target.value)}
            rows={5}
            spellCheck={false}
            required
          />
          <label className="vector-option">
            <input type="checkbox" checked={includeVectors} onChange={(event) => {
              clear();
              setIncludeVectors(event.target.checked);
            }} />
            Include eigenvectors
          </label>
          <div className="spectrum-actions">
            <button className="primary" disabled={loading || !matrix.trim()}>
              {loading ? 'Solving…' : 'Solve matrix'}
            </button>
            <select
              aria-label="Load an example"
              value=""
              onChange={(event) => edit(examples[event.target.value as keyof typeof examples])}
            >
              <option value="" disabled>Load an example</option>
              {Object.keys(examples).map((example) => <option key={example}>{example}</option>)}
            </select>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
        <section className="spectrum-panel result-panel" aria-labelledby="spectrum-heading" aria-busy={loading}>
          <h3 id="spectrum-heading">Eigenvalues</h3>
          {result ? (
            <>
              <p className="muted" role="status">
                {result.order} × {result.order} matrix · Numerical results
              </p>
              <ol className="spectrum-values">
                {result.eigenvalues.map((value, index) => <li key={index}>{format(value)}</li>)}
              </ol>
              {vector && (
                <section className="vector-result" aria-labelledby="vector-heading">
                  <h4 id="vector-heading">Unit eigenvector</h4>
                  <label>
                    Choose eigenvalue{' '}
                    <select value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
                      {result.eigenvalues.map((value, index) => (
                        <option key={index} value={index}>λ{index + 1} = {format(value)}</option>
                      ))}
                    </select>
                  </label>
                  <p className="vector-entries">({vector.entries.map(format).join(', ')})</p>
                  <p>Relative residual for Av = λv{' '}<strong>{vector.relative_residual.toExponential(2)}</strong></p>
                  <p className="muted">
                    A residual near zero verifies the pair numerically. Repeated eigenvalues may share an eigendirection.
                  </p>
                </section>
              )}
            </>
          ) : (
            <p className="muted">{loading ? 'Computing the full spectrum…' : 'Results appear here after solving.'}</p>
          )}
        </section>
      </div>
      {result?.working && <EigenWorking
        working={result.working}
        selected={selected}
        eigenvalue={format(result.eigenvalues[selected])}
        vectors={Boolean(result.eigenvectors)}
      />}
    </main>
  );
}

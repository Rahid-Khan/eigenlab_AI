import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { postJson } from '../../services/api';
import EigenWorking from './EigenWorking';
import type { EigenWork } from './EigenWorking';
import MatrixEditor from './MatrixEditor';
import MatrixTransform from './MatrixTransform';
import './eigen.css';

const examples = {
  'Two real eigenvalues': '4, 2\n1, 3',
  'Symmetric matrix': '3, 1\n1, 3',
  'Repeated eigenvalues': '3, 0\n0, 3',
  'Defective Jordan matrix': '1, 1\n0, 1',
  'Rotation with complex eigenvalues': '0, -1\n1, 0',
  'Singular matrix': '1, 2\n2, 4',
  '3 × 3 diagonal matrix': '2, 0, 0\n0, -3, 0\n0, 0, 4',
  'Zero matrix': '0, 0\n0, 0',
};

type Complex = { real: number; imaginary: number };
type Eigenvector = { entries: Complex[]; relative_residual: number };
type Spectrum = { order: number; eigenvalues: Complex[]; eigenvectors?: Eigenvector[]; working?: EigenWork; matrix_2d?: number[][] };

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
  const [includeWorking, setIncludeWorking] = useState(true);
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
        include_working: includeWorking,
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
  const directions = result?.matrix_2d ? (result.eigenvectors ?? []).map(({ entries }, index): [number, number] | undefined => {
    if (result.eigenvalues[index].imaginary || entries.some((entry) => entry.imaginary)) return;
    return [entries[0].real, entries[1].real];
  }) : [];

  return (
    <main className="spectrum-main">
      <h2>Eigenvalue &amp; eigenvector lab</h2>
      <p>An eigenvector keeps its line under a matrix transformation. Its eigenvalue gives the scale and indicates whether the direction reverses.</p>
      <div className="spectrum-workspace">
        <form className="spectrum-panel" onSubmit={solve}>
          <MatrixEditor value={matrix} initialValue={initialMatrix} onChange={edit} samples={examples} />
          <div className="eigen-solve-options">
            <label className="vector-option">
              <input type="checkbox" checked={includeVectors} onChange={(event) => {
                clear();
                setIncludeVectors(event.target.checked);
              }} />
              Include eigenvectors
            </label>
            <label className="vector-option">
              <input type="checkbox" checked={includeWorking} onChange={(event) => {
                clear();
                setIncludeWorking(event.target.checked);
              }} />
              Show mathematical working
            </label>
          </div>
          <div className="spectrum-actions">
            <button className="primary" disabled={loading || !matrix.trim()}>
              {loading ? 'Solving…' : 'Solve matrix'}
            </button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
        <section className="spectrum-panel result-panel" aria-labelledby="spectrum-heading" aria-busy={loading}>
          <h3 id="spectrum-heading">Eigenvalues</h3>
          {result ? (
            <>
              <p className="muted" role="status">
                {result.order} × {result.order} matrix · {result.working?.exact ? 'Numerical eigenpairs with exact working' : 'Numerical results'}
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
      {result?.matrix_2d && <MatrixTransform
        matrix={result.matrix_2d}
        directions={directions.filter((direction): direction is [number, number] => Boolean(direction))}
        selectedDirection={directions[selected]}
        eigenvalue={result.eigenvalues[selected].real}
        complexSpectrum={result.eigenvalues.some((value) => Boolean(value.imaginary))}
      />}
      {result?.working && <EigenWorking
        working={result.working}
        selected={selected}
        eigenvalue={format(result.eigenvalues[selected])}
        vectors={Boolean(result.eigenvectors)}
      />}
    </main>
  );
}

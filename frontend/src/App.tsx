import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import KatexEquation from './components/equations/KatexEquation';
import MatrixEditor, { parseGrid } from './components/matrix/MatrixEditor';

import { lazy, Suspense } from 'react';
const ThreeTransform = lazy(() => import('./components/visualizations/ThreeTransform'));
import AnimationController from './components/animations/AnimationController';
import ExplanationPanel from './components/equations/ExplanationPanel';
import { postJson } from './services/api';
import { useEigenLabStore } from './store/useEigenLabStore';
import type { View } from './types/calculation';

type Matrix = number[][];

const fmt = (value: number, digits = 6) =>
  Number.isFinite(value) ? Number(value.toPrecision(digits)).toString() : String(value);

function downloadText(filename: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadBase64(filename: string, base64: string, type: string) {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function DataTable({ title, data, columns }: { title: string; data: Matrix; columns?: string[] }) {
  if (!data?.length) return null;
  const cols = columns || data[0].map((_, i) => `C${i + 1}`);
  return (
    <section className="card table-card">
      <h3>{title}</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              {cols.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                {row.map((value, j) => (
                  <td key={j}>{fmt(value)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BarChart({
  title,
  values,
  labels,
  highlight,
}: {
  title: string;
  values: number[];
  labels: string[];
  highlight?: number;
}) {
  const max = Math.max(...values, 1e-12);
  return (
    <section className="card chart-card">
      <h3>{title}</h3>
      <svg viewBox="0 0 640 320" role="img" aria-label={title}>
        {values.map((value, i) => {
          const width = 520 / values.length;
          const height = (value / max) * 220;
          return (
            <g key={i}>
              <rect
                x={70 + i * width + 8}
                y={260 - height}
                width={width - 16}
                height={height}
                fill={highlight === undefined || i < highlight ? '#087663' : '#385569'}
                rx="6"
              />
              <text x={70 + i * width + width / 2} y={282} textAnchor="middle">
                {labels[i]}
              </text>
              <text x={70 + i * width + width / 2} y={248 - height} textAnchor="middle">
                {fmt(value, 4)}
              </text>
            </g>
          );
        })}
        <line x1="60" y1="260" x2="610" y2="260" stroke="#88929b" />
      </svg>
    </section>
  );
}

function LineChart({
  title,
  values,
  target,
  k,
}: {
  title: string;
  values: number[];
  target?: number;
  k?: number;
}) {
  const points = values
    .map((value, i) => `${70 + (i * 520) / Math.max(values.length - 1, 1)},${260 - value * 2.2}`)
    .join(' ');
  return (
    <section className="card chart-card">
      <h3>{title}</h3>
      <svg viewBox="0 0 640 320" role="img" aria-label={title}>
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line x1="60" x2="610" y1={260 - tick * 2.2} y2={260 - tick * 2.2} stroke="#d8dbdf" />
            <text x="48" y={264 - tick * 2.2} textAnchor="end">
              {tick}%
            </text>
          </g>
        ))}
        {target !== undefined && (
          <line
            x1="60"
            x2="610"
            y1={260 - target * 2.2}
            y2={260 - target * 2.2}
            stroke="#a56112"
            strokeDasharray="7 6"
          />
        )}
        <polyline points={points} fill="none" stroke="#087663" strokeWidth="4" />
        {values.map((value, i) => (
          <circle
            key={i}
            cx={70 + (i * 520) / Math.max(values.length - 1, 1)}
            cy={260 - value * 2.2}
            r="7"
            fill="#a56112"
          />
        ))}
        {k !== undefined && (
          <text x="590" y="34" textAnchor="end">
            selected k = {k}
          </text>
        )}
      </svg>
    </section>
  );
}

function ProjectionChart({ result }: { result: any }) {
  if (result.observations[0].length < 2) return null;
  if (result.observations[0].length > 2) {
    const scores = result.transformed_input.map((row: number[]) => [
      row.reduce((sum, value, j) => sum + value * result.components[j][0], 0),
      row.reduce((sum, value, j) => sum + value * (result.components[j][1] || 0), 0),
    ]);
    return (
      <Scatter title="PC1–PC2 scores" original={scores} rebuilt={scores} xLabel="PC1 score" yLabel="PC2 score" />
    );
  }
  return (
    <Scatter
      title="Original points and PCA reconstruction"
      original={result.observations}
      rebuilt={result.reconstruction}
      xLabel={result.feature_names[0]}
      yLabel={result.feature_names[1]}
    />
  );
}

function Scatter({
  title,
  original,
  rebuilt,
  xLabel,
  yLabel,
}: {
  title: string;
  original: Matrix;
  rebuilt: Matrix;
  xLabel: string;
  yLabel: string;
}) {
  const scoresOnly = original === rebuilt;
  const all = [...original, ...rebuilt];
  const minX = Math.min(...all.map((p) => p[0])) - 0.5;
  const maxX = Math.max(...all.map((p) => p[0])) + 0.5;
  const minY = Math.min(...all.map((p) => p[1])) - 0.5;
  const maxY = Math.max(...all.map((p) => p[1])) + 0.5;
  const scale = Math.min(520 / (maxX - minX), 220 / (maxY - minY));
  const x = (value: number) => 330 + (value - (minX + maxX) / 2) * scale;
  const y = (value: number) => 160 - (value - (minY + maxY) / 2) * scale;
  return (
    <section className="card chart-card">
      <h3>{title}</h3>
      <svg viewBox="0 0 640 340" role="img" aria-label={title}>
        <line x1="60" y1="270" x2="610" y2="270" stroke="#88929b" />
        <line x1="60" y1="40" x2="60" y2="270" stroke="#88929b" />
        {original.map((point, i) => (
          <g key={i}>
            {!scoresOnly && (
              <>
                <line
                  x1={x(point[0])}
                  y1={y(point[1])}
                  x2={x(rebuilt[i][0])}
                  y2={y(rebuilt[i][1])}
                  stroke="#a56112"
                  strokeDasharray="6 5"
                />
                <circle
                  cx={x(rebuilt[i][0])}
                  cy={y(rebuilt[i][1])}
                  r="10"
                  fill="none"
                  stroke="#087663"
                  strokeWidth="4"
                />
              </>
            )}
            <circle cx={x(point[0])} cy={y(point[1])} r="8" fill="#a56112" />
            {original.length <= 20 && (
              <text x={x(point[0]) + 12} y={y(point[1]) - 8}>
                {i + 1}
              </text>
            )}
          </g>
        ))}
        <text x="335" y="315" textAnchor="middle">
          {xLabel}
        </text>
        <text x="22" y="160" textAnchor="middle" transform="rotate(-90 22 160)">
          {yLabel}
        </text>
      </svg>
      {!scoresOnly && <p className="muted">Amber dots show observations. Mint rings show reconstructed values.</p>}
    </section>
  );
}

function Scatter3D({ result }: { result: any }) {
  const [yaw, setYaw] = useState(-35);
  const [pitch, setPitch] = useState(24);
  if (result.eigenvalues.length < 3) {
    return (
      <section className="card chart-card">
        <h3>3D PC score view</h3>
        <p className="muted">
          Add at least three features to unlock the rotatable PC1–PC2–PC3 view. The 2D projection above remains
          exact for this dataset.
        </p>
      </section>
    );
  }
  const scores = result.transformed_input.map((row: number[]) =>
    [0, 1, 2].map((component) => row.reduce((sum, value, j) => sum + value * result.components[j][component], 0)),
  );
  const bound = Math.max(1, ...scores.flat().map(Math.abs)) * 1.2;
  const yawRad = (yaw * Math.PI) / 180;
  const pitchRad = (pitch * Math.PI) / 180;
  const project = ([x, y, z]: number[]) => {
    const rotatedX = x * Math.cos(yawRad) - y * Math.sin(yawRad);
    const rotatedY = x * Math.sin(yawRad) + y * Math.cos(yawRad);
    const screenY = rotatedY * Math.cos(pitchRad) - z * Math.sin(pitchRad);
    const depth = rotatedY * Math.sin(pitchRad) + z * Math.cos(pitchRad);
    return { x: 320 + (rotatedX / bound) * 240, y: 300 - (screenY / bound) * 220, depth };
  };
  const axes = [
    { label: 'PC1', end: [bound * 0.82, 0, 0], color: '#087663' },
    { label: 'PC2', end: [0, bound * 0.82, 0], color: '#5c48a5' },
    { label: 'PC3', end: [0, 0, bound * 0.82], color: '#a56112' },
  ];
  const origin = project([0, 0, 0]);
  const ordered = scores
    .map((point: number[], i: number) => ({ point, i, ...project(point) }))
    .sort((a: any, b: any) => a.depth - b.depth);
  return (
    <section className="card chart-card">
      <h3>Rotatable 3D PC1–PC2–PC3 score view</h3>
      <svg
        viewBox="0 0 640 600"
        role="img"
        aria-label="Rotatable three dimensional principal component score plot"
      >
        {axes.map((axis) => {
          const end = project(axis.end);
          return (
            <g key={axis.label}>
              <line x1={origin.x} y1={origin.y} x2={end.x} y2={end.y} stroke={axis.color} strokeWidth="3" />
              <text x={end.x + 8} y={end.y - 8}>
                {axis.label}
              </text>
            </g>
          );
        })}
        {ordered.map(({ i, x, y }: any) => (
          <g key={i}>
            <circle cx={x} cy={y} r="10" fill="#a56112" stroke="#0c2333" strokeWidth="2" />
            <text x={x + 13} y={y - 8}>
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <label className="field">
        Rotate horizontally: {yaw}°
        <input type="range" min={-180} max={180} value={yaw} onChange={(e) => setYaw(Number(e.target.value))} />
      </label>
      <label className="field">
        Tilt vertically: {pitch}°
        <input type="range" min={-80} max={80} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} />
      </label>
      <p className="muted">
        Points are actual PC scores computed by the backend; rotation only changes the viewing angle.
      </p>
    </section>
  );
}

function ErrorBox({ error }: { error: string }) {
  return error ? (
    <div className="error" role="alert">
      {error}
    </div>
  ) : null;
}

function complex(re: number, im: number, precision = 6) {
  if (!im) return fmt(re, precision);
  const magnitude = Math.abs(im) === 1 ? '' : fmt(Math.abs(im), precision);
  return (re ? fmt(re, precision) + (im < 0 ? ' − ' : ' + ') : im < 0 ? '−' : '') + magnitude + 'i';
}

function GuidedSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{title}</summary>
      {open && children}
    </details>
  );
}

function EigenAnswer({ result, precision }: { result: any; precision: number }) {
  return (
    <section className="solution" aria-label="Eigenpairs">
      <h3>Eigenvalues and unit eigenvectors</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Eigenvalue λ</th>
              <th>Vector v</th>
              <th>Relative residual</th>
            </tr>
          </thead>
          <tbody>
            {result.eigenvalues.map((z: any, i: number) => (
              <tr key={i}>
                <td>
                  <strong>{complex(z.real, z.imaginary, precision)}</strong>
                </td>
                <td>
                  (
                  {result.eigenvectors_real
                    .map((row: number[], j: number) =>
                      complex(row[i], result.eigenvectors_imaginary[j][i], precision),
                    )
                    .join(', ')}
                  )
                </td>
                <td>{z.residual.toExponential(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        Each row pairs a direction v with its scale λ. A small residual means Av closely matches λv.
      </p>
      {result.warnings?.map((w: string) => (
        <p className="error" key={w}>
          {w}
        </p>
      ))}
    </section>
  );
}
function EigenView() {
  const samples = {
    'Default A = [[4,2],[1,3]]': '4, 2\n1, 3',
    'Covariance example B = 3C': '10, 8\n8, 10',
    'Rotation — complex eigenvalues': '0, -1\n1, 0',
    'Jordan block — defective': '1, 1\n0, 1',
    'Rank-one matrix': '1, 2\n2, 4',
    'Identity — repeated eigenvalue': '1, 0\n0, 1',
    '5 × 5 diagonal matrix': '2,0,0,0,0\n0,3,0,0,0\n0,0,4,0,0\n0,0,0,5,0\n0,0,0,0,6',
    '3 × 3 triangular matrix': '2, 5, -1\n0, -3, 4\n0, 0, 1/2',
  };
  const [text, setText] = useState(samples['Default A = [[4,2],[1,3]]']);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'educational' | 'performance'>('educational');
  const [precision, setPrecision] = useState(6);
  const [power, setPower] = useState(2);
  const [tools, setTools] = useState<any>(null);
  const [toolsError, setToolsError] = useState('');
  const revision = useRef(0);
  useEffect(() => {
    revision.current++;
    setTools(null);
    setToolsError('');
    setResult(null);
    setError('');
    setLoading(false);
    return () => {
      revision.current++;
    };
  }, [text, mode, precision]);
  const solve = useCallback(async () => {
    const id = ++revision.current;
    setLoading(true);
    setError('');
    try {
      const data = await postJson('/api/eigen', { text, mode, precision });
      if (id !== revision.current) return;
      setResult(data);
      useEigenLabStore.getState().setCalculationRecord(data.calculation_record);
    } catch (e) {
      if (id !== revision.current) return;
      setResult(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (id === revision.current) setLoading(false);
    }
  }, [text, mode, precision]);
  useEffect(() => {
    const initial = window.setTimeout(() => void solve(), 0);
    return () => window.clearTimeout(initial);
  }, []);

  return (
    <main>
      <header className="page-title">
        <p>Linear algebra</p>
        <h2>Eigenvalue Solver</h2>
      </header>
      <div className="solver">
        <div className="inputs">
          <MatrixEditor label="Square matrix A" value={text} onChange={setText} samples={samples} showProperties square />
          <details>
            <summary>Calculation settings</summary>
            <section className="card">
              <h3>Calculation mode</h3>
              <div className="button-row">
                <button className={mode === 'educational' ? 'primary' : ''} onClick={() => setMode('educational')}>
                  Educational mode
                </button>
                <button className={mode === 'performance' ? 'primary' : ''} onClick={() => setMode('performance')}>
                  Performance mode
                </button>
                <label>
                  Precision{' '}
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={precision}
                    onChange={(e) => setPrecision(Number(e.target.value))}
                  />
                </label>
              </div>
            </section>
          </details>
          <button className="primary" onClick={solve} disabled={loading}>
            {loading ? 'Solving…' : 'Solve eigenproblem'}
          </button>
          <ErrorBox error={error} />
        </div>
        <div className="work">
          {!result && (
            <p role="status">
              {loading ? 'Computing eigenpairs…' : 'Solve the matrix to see its eigenvalues and vectors.'}
            </p>
          )}
          {result && (
            <>
              <EigenAnswer result={result} precision={precision} />
              <details open>
                <summary>1. Characteristic equation</summary>
                <p>Find the values of λ for which A − λI has a nonzero null vector.</p>
                {result.exact.available ? (
                  result.characteristic_steps.slice(3, 8).map(
                    (step: any) =>
                      step.latex && (
                        <div key={step.title} className="derivation">
                          <h4>{step.title.replace(/^.\. /, '')}</h4>
                          <KatexEquation latex={step.latex} fallback={step.latex} />
                        </div>
                      ),
                  )
                ) : (
                  <p>{result.exact.reason}</p>
                )}
              </details>
              <details>
                <summary>2. Solve for the eigenvectors</summary>
                {!result.exact.steps.length && (
                  <p>{result.exact.reason || 'Numerical unit vectors are listed with their eigenvalues above.'}</p>
                )}{' '}
                {result.exact.steps.map((step: any, i: number) => (
                  <section className="card" key={i}>
                    <h3>
                      2.{i + 1} Eigenspace for λ = {step.eigenvalue}
                    </h3>
                    <p>
                      Algebraic multiplicity <strong>{step.algebraic_multiplicity}</strong> · Geometric
                      multiplicity <strong>{step.geometric_multiplicity}</strong> · Pivot variable(s):{' '}
                      {step.pivot_variables?.join(', ') || 'none'} · Free variable(s):{' '}
                      {step.free_variables.join(', ') || 'none'}
                    </p>
                    <KatexEquation
                      latex={`A-(${step.eigenvalue_latex})I=${step.shifted_latex}`}
                      fallback="A − λI"
                    />
                    <h4>Homogeneous equations</h4>
                    {step.equations_latex?.map((equation: string) => (
                      <KatexEquation key={equation} latex={equation} fallback={equation} />
                    ))}
                    <div className="two-col">
                      <div>
                        <h4>Augmented matrix</h4>
                        <KatexEquation latex={step.augmented_latex} fallback="Augmented matrix" />
                      </div>
                      <div>
                        <h4>RREF(A − λI)</h4>
                        <KatexEquation latex={step.rref_latex} fallback="RREF" />
                      </div>
                    </div>
                    <ul>
                      {step.gaussian_elimination?.map((line: string) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                    <h4>Parametric solution</h4>
                    {step.parametric_solution_latex?.map((line: string) => (
                      <KatexEquation key={line} latex={line} fallback={line} />
                    ))}
                    <h4>Eigenvector basis, normalization and verification</h4>
                    {step.basis_details?.map((basis: any, j: number) => (
                      <div key={j} className="card">
                        <KatexEquation latex={`v_${j + 1}=${basis.vector_latex}`} fallback="basis vector" />
                        <KatexEquation
                          latex={`\\hat v_${j + 1}=${basis.normalized_latex}`}
                          fallback="normalized vector"
                        />
                        {basis.verification && (
                          <>
                            <KatexEquation
                              latex={`Av=${basis.verification.av_latex},\\quad \\lambda v=${basis.verification.lambda_v_latex}`}
                              fallback="Av = λv"
                            />
                            <p>
                              Absolute residual r = ||Av − λv||₂ ={' '}
                              {basis.verification.absolute_residual.toExponential(3)} · Relative residual ={' '}
                              {basis.verification.relative_residual.toExponential(3)} ·
                              {basis.verification.passed ? ' PASS' : ' CHECK'} ({basis.verification.tolerance})
                            </p>
                          </>
                        )}
                      </div>
                    ))}
                  </section>
                ))}
              </details>
              <details>
                <summary>3. Verify the solution</summary>
                <section className="card">
                  <h3>3. Numerical eigenvalues and verification</h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Eigenvalue</th>
                          <th>Relative residual ||Av − λv||</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.eigenvalues.map((value: any, i: number) => (
                          <tr key={i}>
                            <td>
                              {fmt(value.real)}
                              {value.imaginary
                                ? ` ${value.imaginary > 0 ? '+' : '−'} ${fmt(Math.abs(value.imaginary))}i`
                                : ''}
                            </td>
                            <td>{value.residual.toExponential(3)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p>
                    {result.diagonalizable
                      ? `A complete, well-conditioned eigenbasis was verified, so A = PDP⁻¹ is reliable (relative error ${result.diagonalization_error?.toExponential(3)}).`
                      : 'PDP⁻¹ is not presented because the eigenbasis is incomplete or ill-conditioned.'}
                  </p>
                  <ul>
                    {result.notes.map((note: string) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </section>
              </details>
              <GuidedSection title="Guided walkthrough">
                <AnimationController
                  title="Automated eigenvalue animation"
                  matrix={result.matrix}
                  steps={[
                    {
                      title: 'Highlight the input matrix',
                      formula: 'A',
                      explanation: 'Start from the actual input matrix.',
                      highlightCells: result.matrix.flatMap((row: number[], i: number) =>
                        row.map((_: number, j: number) => [i, j]),
                      ),
                    },
                    {
                      title: 'Introduce the identity matrix',
                      formula: 'I',
                      explanation: 'The identity matrix has ones on the diagonal.',
                      highlightCells: result.matrix.map((_: number[], i: number) => [i, i]),
                    },
                    {
                      title: 'Animate subtraction of λ',
                      formula: 'A-\\lambda I',
                      explanation: 'Subtract λ from each diagonal entry.',
                      highlightCells: result.matrix.map((_: number[], i: number) => [i, i]),
                    },
                    {
                      title: 'Highlight determinant terms',
                      formula: '\\det(A-\\lambda I)=0',
                      explanation: 'A non-trivial eigenvector requires determinant zero.',
                    },
                    ...(result.characteristic_steps || []).slice(5, 8).map((step: any) => ({
                      title: step.title,
                      formula: step.latex,
                      explanation: step.explanation || step.title,
                    })),
                    {
                      title: 'Reveal eigenvalues',
                      formula: result.eigenvalues
                        .map((v: any, i: number) => `\\lambda_${i + 1}=${complex(v.real, v.imaginary, precision)}`)
                        .join(',\\quad '),
                      explanation: 'Eigenvalues come from solving the characteristic equation.',
                    },
                    {
                      title: 'Substitute each eigenvalue',
                      formula: '(A-\\lambda_i I)v=0',
                      explanation: 'Each eigenvalue gives its own homogeneous system.',
                    },
                    {
                      title: 'Animate actual row operations',
                      formula: '\\mathrm{RREF}(A-\\lambda_i I)',
                      explanation: 'Gaussian elimination reveals pivot and free variables.',
                    },
                    {
                      title: 'Reveal eigenvectors',
                      formula: 'Av=\\lambda v',
                      explanation: 'Basis vectors span each eigenspace.',
                    },
                    {
                      title: 'Transform the coordinate grid',
                      formula: 'x\\mapsto Ax',
                      explanation: 'Eigenvector directions only stretch, shrink, flip or collapse.',
                    },
                    {
                      title: 'Display verification',
                      formula: 'r=\\|Av-\\lambda v\\|_2',
                      explanation: `Residuals: ${result.eigenvalues.map((v: any) => v.residual.toExponential(2)).join(', ')}.`,
                    },
                  ]}
                />
                <ExplanationPanel recordId={result.calculation_record?.id} />
              </GuidedSection>
              <details>
                <summary>Basis and diagonalization</summary>
                <div className="metrics">
                  <Metric label="Size" value={`${result.matrix.length} × ${result.matrix.length}`} />
                  <Metric label="Rank" value={result.rank} />
                  <Metric label="Eigenvector rank" value={result.eigenvector_rank} />
                  <Metric label="Basis condition" value={fmt(result.condition, 5)} />
                </div>
                <section className="card">
                  <h3>Advanced cases and basis completeness</h3>
                  <div className="button-row">
                    {result.advanced_cases?.map((item: string) => (
                      <span key={item} className="property-chip">
                        {item}
                      </span>
                    ))}
                  </div>
                  <p>{result.basis_explanation}</p>
                  {result.jordan?.available ? (
                    <>
                      <h4>Jordan form and generalized eigenvectors (advanced)</h4>
                      <KatexEquation latex={`P=${result.jordan.P_latex}`} fallback="Jordan basis P" />
                      <KatexEquation latex={`J=${result.jordan.J_latex}`} fallback="Jordan form J" />
                      <p className="muted">{result.jordan.note}</p>
                    </>
                  ) : (
                    <p className="muted">{result.jordan?.reason}</p>
                  )}
                </section>
                <section className="card">
                  <h3>Diagonalization A = PDP⁻¹</h3>
                  {result.diagonalization?.available ? (
                    <>
                      <KatexEquation latex="A=PDP^{-1}" fallback="A = PDP^-1" />
                      <ol>
                        {result.diagonalization.stages.map((stage: string) => (
                          <li key={stage}>{stage}</li>
                        ))}
                      </ol>
                      <div className="two-col">
                        <DataTable title="Eigenvector matrix P" data={result.diagonalization.P} />
                        <DataTable title="Diagonal eigenvalue matrix D" data={result.diagonalization.D} />
                        <DataTable title="Inverse P⁻¹" data={result.diagonalization.P_inverse} />
                        <DataTable title="Multiplication stage PD" data={result.diagonalization.PD} />
                        <DataTable title="Reconstructed PDP⁻¹" data={result.diagonalization.reconstructed} />
                      </div>
                      <p>
                        Reconstruction error: absolute {result.diagonalization.absolute_error.toExponential(3)} ·
                        relative {result.diagonalization.relative_error.toExponential(3)} · condition(P){' '}
                        {fmt(result.diagonalization.condition, 5)}
                      </p>
                      {result.diagonalization.warnings.map((warning: string) => (
                        <p key={warning} className="error">
                          {warning}
                        </p>
                      ))}
                    </>
                  ) : (
                    <p>
                      {result.diagonalization?.reason ||
                        'Diagonalization is not mathematically valid for this matrix.'}
                    </p>
                  )}
                </section>
              </details>
              <details>
                <summary>Matrix operations</summary>
                <section className="card">
                  <h3>Additional matrix tools</h3>
                  <div className="button-row">
                    <label>
                      Power n{' '}
                      <input
                        type="number"
                        min={-20}
                        max={20}
                        value={power}
                        onChange={(e) => setPower(Number(e.target.value))}
                      />
                    </label>
                    <button
                      onClick={async () => {
                        const id = revision.current;
                        try {
                          const answer = await postJson('/api/matrix/tools', { text, power });
                          if (id !== revision.current) return;
                          setTools(answer);
                          setToolsError('');
                        } catch (e) {
                          if (id !== revision.current) return;
                          setToolsError(e instanceof Error ? e.message : String(e));
                        }
                      }}
                    >
                      Run matrix tools
                    </button>
                  </div>
                  <ErrorBox error={toolsError} />
                  {tools && (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Operation</th>
                            <th>Formula</th>
                            <th>Result / validity</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            ['determinant', 'det(A)'],
                            ['trace', 'tr(A)'],
                            ['rank', 'rank(A)'],
                            ['inverse', 'A⁻¹'],
                            ['transpose', 'Aᵀ'],
                            ['power', 'Aⁿ'],
                            ['null_space', 'ker(A)'],
                            ['characteristic_polynomial', 'det(λI−A)'],
                            ['svd', 'UΣVᵀ'],
                            ['spectral_radius', 'max |λ|'],
                          ].map(([name, formula]) => {
                            const operation = tools.operations[name];
                            return (
                              <tr key={name}>
                                <td>{name.replaceAll('_', ' ')}</td>
                                <td>{formula}</td>
                                <td>
                                  {operation.valid ? (
                                    <pre>{JSON.stringify(operation.value, null, 1).slice(0, 1200)}</pre>
                                  ) : (
                                    <span className="muted">Disabled — {operation.reason}</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </details>
              <div className="actions">
                <button
                  onClick={() => downloadText('group5-eigen-report.md', result.report_markdown, 'text/markdown')}
                >
                  Download report
                </button>
                <button
                  onClick={() =>
                    downloadBase64('group5-eigen-arrays.zip', result.arrays_zip_base64, 'application/zip')
                  }
                >
                  Download arrays ZIP
                </button>
              </div>
            </>
          )}
        </div>
      </div>{' '}
    </main>
  );
}

function ScatterPlot({
  title,
  points,
  labels,
  axes,
  projections,
}: {
  title: string;
  points: Matrix;
  labels?: string[];
  axes?: Matrix;
  projections?: Matrix;
}) {
  if (!points?.length || points[0].length < 2) return null;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const bound = Math.max(1, ...xs.map(Math.abs), ...ys.map(Math.abs)) * 1.15;
  const x = (v: number) => 320 + (v / bound) * 150;
  const y = (v: number) => 180 - (v / bound) * 150;
  return (
    <section className="card chart-card">
      <h3>{title}</h3>
      <svg viewBox="0 0 640 360" role="img" aria-label={title}>
        <line x1="40" x2="600" y1={y(0)} y2={y(0)} stroke="#88929b" />
        <line x1={x(0)} x2={x(0)} y1="20" y2="340" stroke="#88929b" />
        {axes?.map((axis, i) => (
          <line
            key={i}
            x1={x(-axis[0] * bound)}
            y1={y(-axis[1] * bound)}
            x2={x(axis[0] * bound)}
            y2={y(axis[1] * bound)}
            stroke={i === 0 ? '#087663' : '#5c48a5'}
            strokeWidth="3"
          />
        ))}
        {projections?.map((point, i) => (
          <line
            key={`p${i}`}
            x1={x(points[i][0])}
            y1={y(points[i][1])}
            x2={x(point[0])}
            y2={y(point[1])}
            stroke="#a56112"
            strokeDasharray="3 4"
          />
        ))}
        {points.map((point, i) => (
          <g key={i}>
            <circle cx={x(point[0])} cy={y(point[1])} r="6" fill="#a56112" />
            {labels?.[i] && (
              <text x={x(point[0]) + 8} y={y(point[1]) - 6}>
                {labels[i]}
              </text>
            )}
          </g>
        ))}
      </svg>
    </section>
  );
}

function PCAView() {
  const samples = {
    'Machine vibration sensors': '1, 2\n2, 1\n4, 5\n5, 4',
    'Three correlated features': '2, 3, 5\n3, 4, 6\n5, 7, 9\n6, 8, 11\n8, 10, 13',
    'Wide data': '1, 2, 3, 4, 5\n2, 3, 5, 7, 9\n4, 5, 8, 10, 12',
    'Mixed scales': '10, 0.2\n12, 0.4\n20, 0.9\n22, 1.1\n30, 1.6',
  };
  const [text, setText] = useState(samples['Machine vibration sensors']);
  const [target, setTarget] = useState(90);
  const [manual, setManual] = useState(false);
  const [k, setK] = useState(1);
  const [standardize, setStandardize] = useState(false);
  const [names, setNames] = useState('Sensor A, Sensor B');
  const [units, setUnits] = useState('mm/s');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [datasets, setDatasets] = useState<any[]>([]);
  const [datasetInfo, setDatasetInfo] = useState<any>(null);
  const [labels, setLabels] = useState<string[]>([]);
  const [missingStrategy, setMissingStrategy] = useState('reject');
  const [selectedFeatures, setSelectedFeatures] = useState<number[] | null>(null);
  useEffect(() => {
    fetch('/api/datasets')
      .then((r) => r.json())
      .then((data) => setDatasets(data.datasets || []))
      .catch(() => {});
  }, []);

  const revision = useRef(0);
  useEffect(() => {
    revision.current++;
    setResult(null);
    setError('');
    setLoading(false);
    return () => {
      revision.current++;
    };
  }, [text, target, manual, k, standardize, names, units, missingStrategy, selectedFeatures, labels]);
  const solve = useCallback(
    async (overrides: Record<string, unknown> = {}) => {
      const id = ++revision.current;
      setLoading(true);
      setError('');
      try {
        const data = await postJson('/api/pca', {
          text,
          target_percent: target,
          k: manual ? k : null,
          standardize,
          feature_names: names
            .split(',')
            .map((name) => name.trim())
            .filter(Boolean),
          units,
          missing_strategy: missingStrategy,
          selected_features: selectedFeatures,
          labels,
          ...overrides,
        });
        if (id !== revision.current) return;
        setResult(data);
        useEigenLabStore.getState().setCalculationRecord(data.calculation_record);
      } catch (e) {
        if (id !== revision.current) return;
        setResult(null);
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (id === revision.current) setLoading(false);
      }
    },
    [text, target, manual, k, standardize, names, units, missingStrategy, selectedFeatures, labels],
  );
  useEffect(() => {
    const initial = window.setTimeout(() => void solve(), 0);
    return () => window.clearTimeout(initial);
  }, []);

  return (
    <main>
      <header className="page-title">
        <p>Principal component analysis</p>
        <h2>PCA Laboratory</h2>
      </header>
      <div className="solver">
        <div className="inputs">
          <MatrixEditor
            label="Observations"
            samples={samples}
            value={text}
            onChange={(next) => {
              setText(next);
              setDatasetInfo(null);
              setLabels([]);
              const width = parseGrid(next)[0]?.length ?? 0;
              if (width !== names.split(',').length) {
                setNames(Array.from({ length: width }, (_, i) => 'Feature ' + (i + 1)).join(', '));
                setSelectedFeatures(null);
                setUnits('');
                setK(1);
              }
            }}
          />
          <details>
            <summary>Datasets and feature settings</summary>
            <section className="card">
              <h3>Dataset management</h3>
              <label className="field">
                Feature names
                <input value={names} onChange={(e) => setNames(e.target.value)} />
              </label>
              <label className="field">
                Units
                <input value={units} onChange={(e) => setUnits(e.target.value)} />
              </label>
              <label className="field">
                Built-in dataset
                <select
                  value={datasetInfo?.id || ''}
                  onChange={(e) => {
                    const dataset = datasets.find((item) => item.id === e.target.value);
                    if (!dataset) return;
                    setK(1);
                    setDatasetInfo(dataset);
                    setText(dataset.text);
                    setNames(dataset.feature_names.join(', '));
                    setUnits(dataset.units);
                    setLabels(dataset.labels || []);
                    setSelectedFeatures(null);
                  }}
                >
                  <option value="" disabled>
                    Choose a dataset
                  </option>
                  {datasets.map((dataset) => (
                    <option key={dataset.id} value={dataset.id}>
                      {dataset.name} — {dataset.kind}
                    </option>
                  ))}
                </select>
              </label>
              {datasetInfo && (
                <p>
                  <strong>{datasetInfo.kind === 'real' ? 'Real dataset' : 'Synthetic example'}:</strong>{' '}
                  {datasetInfo.provenance}
                </p>
              )}
              <label className="field">
                Missing-value handling
                <select value={missingStrategy} onChange={(e) => setMissingStrategy(e.target.value)}>
                  <option value="reject">Reject missing values</option>
                  <option value="drop_rows">Drop rows with missing values</option>
                  <option value="mean_impute">Mean imputation (explicit)</option>
                </select>
              </label>
              <div>
                <strong>Select numerical features / exclude identifiers</strong>
                <div className="button-row">
                  {names.split(',').map((name, index) => {
                    const active = !selectedFeatures || selectedFeatures.includes(index);
                    return (
                      <label key={index} className="check">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={(e) => {
                            const all = names.split(',').map((_, i) => i);
                            const current = selectedFeatures || all;
                            setK(1);
                            setSelectedFeatures(
                              e.target.checked ? [...current, index].sort() : current.filter((i) => i !== index),
                            );
                          }}
                        />{' '}
                        {name.trim() || `Feature ${index + 1}`}
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>
          </details>
          <section className="card controls">
            <label className="field">
              Variance target: {target}%
              <input
                type="range"
                disabled={manual}
                min={50}
                max={100}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </label>
            <label className="check">
              <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} /> Choose k
              manually
            </label>
            {manual && (
              <label className="field">
                Components retained k: {k}
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, selectedFeatures?.length ?? names.split(',').length)}
                  value={k}
                  onChange={(e) => setK(Number(e.target.value))}
                />
              </label>
            )}
            <label className="check">
              <input type="checkbox" checked={standardize} onChange={(e) => setStandardize(e.target.checked)} />
              Standardize features
            </label>
          </section>
          <button className="primary" onClick={() => solve()} disabled={loading}>
            {loading ? 'Computing…' : 'Run PCA'}
          </button>
          <ErrorBox error={error} />
        </div>
        <div className="work">
          {!result && (
            <p role="status">{loading ? 'Analyzing observations…' : 'Run PCA to update the results.'}</p>
          )}
          {result && (
            <>
              <section className="solution">
                <h3>
                  {result.feature_names.length} features → {result.k} {result.k === 1 ? 'component' : 'components'}
                </h3>
                <p>
                  <strong>{fmt(result.retained_percent, 5)}% of sample variance</strong> retained · MSE{' '}
                  {fmt(result.mse)}
                </p>
                <div className="variance">
                  <span style={{ width: result.retained_percent + '%' }} />
                </div>
                <p className="muted">Root mean square error · {fmt(result.rmse, 4)}</p>
              </section>
              <section className="card">
                <h3>Variance by component</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Component</th>
                        <th>Eigenvalue</th>
                        <th>Explained</th>
                        <th>Cumulative</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.eigenvalues.map((value: number, i: number) => (
                        <tr key={i}>
                          <td>PC{i + 1}</td>
                          <td>{fmt(value)}</td>
                          <td>{fmt(result.shares_percent[i], 5)}%</td>
                          <td>{fmt(result.cumulative_percent[i], 5)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <ProjectionChart result={result} />
              <details>
                <summary>1. Center the data and calculate covariance</summary>
                <section className="card">
                  <h3>Mean calculation μⱼ = (1/n)Σxᵢⱼ</h3>
                  {result.pipeline?.mean_calculations.map((item: any) => (
                    <p key={item.feature}>
                      {item.feature}: sum = {fmt(item.sum)}, μ = {fmt(item.mean)}{' '}
                      <span className="muted">({item.formula})</span>
                    </p>
                  ))}
                  <KatexEquation latex="X_c=X-\mu" fallback="Centered data" />
                  <p className="muted">
                    Centering moves the data cloud so its mean is the origin; standardization Z=(X−μ)/σ
                    additionally gives features with different units/scales comparable weight. Constant features
                    are handled without dividing by zero.
                  </p>
                </section>
                <div className="two-col">
                  <DataTable title="Original matrix X" data={result.observations} columns={result.feature_names} />
                  <DataTable
                    title="Centered matrix Xc"
                    data={result.pipeline?.centered}
                    columns={result.feature_names}
                  />
                </div>
                {result.standardized && (
                  <DataTable
                    title="Standardized data"
                    data={result.transformed_input}
                    columns={result.feature_names}
                  />
                )}{' '}
                <DataTable
                  title="Sample covariance C = XᵀX / (n − 1)"
                  data={result.covariance}
                  columns={result.feature_names}
                />
                <div className="two-col">
                  <DataTable title="Transposed input to covariance" data={result.pipeline?.transposed_centered} />
                  <DataTable
                    title={`Sum of products (divide by n−1 = ${result.pipeline?.covariance_divisor})`}
                    data={result.pipeline?.sum_of_products}
                    columns={result.feature_names}
                  />
                </div>
                <section className="card">
                  <h3>Covariance heatmap</h3>
                  <div
                    className="heatmap"
                    style={{ gridTemplateColumns: `repeat(${result.covariance.length}, minmax(48px, 1fr))` }}
                  >
                    {result.covariance.flatMap((row: number[], i: number) =>
                      row.map((value: number, j: number) => {
                        const max = Math.max(...result.covariance.flat().map(Math.abs), 1e-12);
                        const intensity = Math.abs(value) / max;
                        return (
                          <div
                            key={`${i}-${j}`}
                            title={`C${i + 1}${j + 1} = ${fmt(value)}`}
                            style={{
                              background:
                                value >= 0
                                  ? `rgba(128,229,202,${0.15 + intensity * 0.75})`
                                  : `rgba(255,143,163,${0.15 + intensity * 0.75})`,
                            }}
                          >
                            {fmt(value, 4)}
                          </div>
                        );
                      }),
                    )}
                  </div>
                  <KatexEquation latex="Cv_i=\lambda_i v_i" fallback="Covariance eigen-decomposition" />
                  <p className="muted">
                    Eigenvalues are sorted descending and eigenvectors reordered to match. Larger λ means more
                    variance retained along that component: EVRᵢ = λᵢ / Σλⱼ × 100.
                  </p>
                </section>
              </details>
              <details>
                <summary>2. Project onto the principal components</summary>
                <DataTable
                  title="Component directions W (columns)"
                  data={result.components}
                  columns={result.eigenvalues.map((_: number, i: number) => `PC${i + 1}`)}
                />
                <DataTable
                  title="Scores Z = XW"
                  data={result.scores}
                  columns={Array.from({ length: result.k }, (_, i) => `PC${i + 1}`)}
                />
              </details>
              <details>
                <summary>3. Reconstruct and measure error</summary>
                <DataTable
                  title="Reconstruction (original units)"
                  data={result.reconstruction}
                  columns={result.feature_names}
                />
                <DataTable
                  title="Residuals (original − reconstruction)"
                  data={result.residuals}
                  columns={result.feature_names}
                />
                <div className="two-col">
                  <DataTable
                    title="Absolute errors"
                    data={result.pipeline?.absolute_errors}
                    columns={result.feature_names}
                  />
                  <DataTable
                    title="Squared errors"
                    data={result.pipeline?.squared_errors}
                    columns={result.feature_names}
                  />
                </div>
                <section className="card">
                  <h3>Dimensionality reduction, reconstruction and storage</h3>
                  <KatexEquation
                    latex="W=[v_1,\ldots,v_k],\quad Z=X_cW,\quad \hat X=ZW^T+\mu"
                    fallback="Projection and reconstruction"
                  />
                  <p>
                    Original dimensions {result.pipeline?.original_dimensions} → reduced dimensions{' '}
                    {result.pipeline?.reduced_dimensions} · removed features {result.pipeline?.removed_features} ·
                    dimensionality reduction {fmt(result.pipeline?.dimensionality_reduction_percent, 5)}% ·
                    retained variance {fmt(result.retained_percent, 5)}%
                  </p>
                  <p>
                    MSE {fmt(result.mse)} · RMSE {fmt(result.rmse)} · Reconstruction quality:{' '}
                    {result.pipeline?.reconstruction_quality}
                  </p>
                  <p>
                    Storage: original {result.pipeline?.storage.original_values} values; scores{' '}
                    {result.pipeline?.storage.scores_values} + component weights{' '}
                    {result.pipeline?.storage.component_weights} + means {result.pipeline?.storage.means} + scales{' '}
                    {result.pipeline?.storage.scales} = {result.pipeline?.storage.total_stored_values} values ·
                    storage saving {fmt(result.pipeline?.storage.storage_saving_percent, 5)}%
                  </p>
                  <p className="muted">{result.pipeline?.storage.note}</p>
                </section>
              </details>
              <details>
                <summary>4. Verify the results</summary>
                <section className="card">
                  <h3>Verification and limitations</h3>
                  <ul>
                    {Object.entries(result.checks).map(([name, ok]) => (
                      <li key={name}>
                        {ok ? '✅ PASS' : '❌ FAIL'} — {name.replaceAll('_', ' ')}
                      </li>
                    ))}
                    <li>Relative eigen residual: {result.eigen_residual.toExponential(3)}</li>
                    {result.notes.map((note: string) => (
                      <li key={note}>{note}</li>
                    ))}
                    <li>
                      Retained variance is not classification accuracy; validate downstream performance on held-out
                      data.
                    </li>
                  </ul>
                </section>
              </details>
              <GuidedSection title="Charts and projections">
                <div className="chart-grid">
                  <BarChart
                    title="Scree plot — variance per component"
                    values={result.eigenvalues}
                    labels={result.eigenvalues.map((_: number, i: number) => `PC${i + 1}`)}
                    highlight={result.k}
                  />
                  <LineChart
                    title="Cumulative explained variance"
                    values={result.cumulative_percent}
                    target={result.target_percent}
                    k={result.k}
                  />
                  {result.eigenvalues.length >= 3 && <Scatter3D result={result} />}
                </div>
                <div className="chart-grid">
                  <ScatterPlot title="Scatter plot — original observations" points={result.observations} />
                  <ScatterPlot
                    title="Centered scatter plot — mean centering"
                    points={result.pipeline?.centered || result.transformed_input}
                  />
                  <ScatterPlot
                    title="Principal axes and projection lines"
                    points={result.transformed_input}
                    axes={[0, 1]
                      .filter((i) => result.components[0]?.[i] !== undefined)
                      .map((i) => result.components.map((row: number[]) => row[i]).slice(0, 2))}
                    projections={result.transformed_input.map((row: number[]) => {
                      const score = row.reduce(
                        (sum: number, value: number, j: number) => sum + value * result.components[j][0],
                        0,
                      );
                      return [score * result.components[0][0], score * (result.components[1]?.[0] ?? 0)];
                    })}
                  />
                  <BarChart
                    title="Loading plot — PC1 feature contributions"
                    values={result.components.map((row: number[]) => Math.abs(row[0]))}
                    labels={result.feature_names}
                  />
                  <BarChart
                    title="Reconstruction chart — squared error per observation"
                    values={result.residuals.map((row: number[]) => row.reduce((sum, v) => sum + v * v, 0))}
                    labels={result.residuals.map((_: number[], i: number) => `#${i + 1}`)}
                  />
                </div>
                <section className="card">
                  <h3>Error heatmap — reconstruction differences</h3>
                  <div
                    className="heatmap"
                    style={{ gridTemplateColumns: `repeat(${result.residuals[0].length}, minmax(48px, 1fr))` }}
                  >
                    {result.residuals.flatMap((row: number[], i: number) =>
                      row.map((value: number, j: number) => {
                        const max = Math.max(...result.residuals.flat().map(Math.abs), 1e-12);
                        return (
                          <div
                            key={`${i}-${j}`}
                            title={`error ${fmt(value)}`}
                            style={{ background: `rgba(255,143,163,${0.12 + (Math.abs(value) / max) * 0.8})` }}
                          >
                            {fmt(value, 3)}
                          </div>
                        );
                      }),
                    )}
                  </div>
                </section>
              </GuidedSection>
              <details>
                <summary>Dataset summary</summary>
                <section className="card">
                  <h3>PCA pipeline</h3>
                  <p>
                    Dataset profile: {result.dataset_profile?.rows} rows × {result.dataset_profile?.columns}{' '}
                    selected features · missing cells {result.dataset_profile?.missing_cells.length} (
                    {result.dataset_profile?.missing_strategy}) · duplicate rows{' '}
                    {result.dataset_profile?.duplicate_rows} · constant features{' '}
                    {result.dataset_profile?.constant_features.join(', ') || 'none'}
                  </p>
                  {Object.keys(result.dataset_profile?.label_counts || {}).length > 0 && (
                    <p>Target labels for visualization: {JSON.stringify(result.dataset_profile.label_counts)}</p>
                  )}
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Feature</th>
                          <th>Mean</th>
                          <th>SD</th>
                          <th>Min</th>
                          <th>Median</th>
                          <th>Max</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.dataset_profile?.descriptive_statistics.map((stat: any) => (
                          <tr key={stat.feature_index}>
                            <td>{result.feature_names[stat.feature_index]}</td>
                            <td>{fmt(stat.mean)}</td>
                            <td>{fmt(stat.sd)}</td>
                            <td>{fmt(stat.min)}</td>
                            <td>{fmt(stat.median)}</td>
                            <td>{fmt(stat.max)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </details>
              <GuidedSection title="Guided walkthrough">
                <AnimationController
                  title="Automated PCA animation"
                  matrix={result.covariance}
                  steps={[
                    {
                      title: 'Display original points',
                      formula: 'X',
                      explanation: `${result.observations.length} observations in ${result.feature_names.length} features.`,
                    },
                    {
                      title: 'Highlight the mean',
                      formula: '\\mu',
                      explanation: `Mean: ${result.mean.map((v: number) => fmt(v)).join(', ')}.`,
                    },
                    {
                      title: 'Center the dataset',
                      formula: 'X_c=X-\\mu',
                      explanation: 'Points move so the mean becomes the origin.',
                    },
                    {
                      title: 'Introduce covariance',
                      formula: 'C=\\frac{1}{n-1}X_c^TX_c',
                      explanation: 'Covariance captures feature relationships.',
                      highlightCells: result.covariance.flatMap((row: number[], i: number) =>
                        row.map((_: number, j: number) => [i, j]),
                      ),
                    },
                    {
                      title: 'Reveal principal axes',
                      formula: 'Cv_i=\\lambda_i v_i',
                      explanation: 'Eigenvectors of covariance are principal axes.',
                    },
                    {
                      title: 'Highlight maximum variance',
                      formula: `\\lambda_1=${fmt(result.eigenvalues[0])}`,
                      explanation: `PC1 explains ${fmt(result.shares_percent[0], 5)}% of variance.`,
                    },
                    {
                      title: 'Project observations',
                      formula: 'Z=X_cW',
                      explanation: `Scores keep ${result.k} component(s).`,
                    },
                    {
                      title: 'Remove the discarded dimension',
                      formula: `${result.feature_names.length}\\rightarrow ${result.k}`,
                      explanation: `Retained variance ${fmt(result.retained_percent, 5)}%.`,
                    },
                    {
                      title: 'Reconstruct the dataset',
                      formula: '\\hat X=ZW^T+\\mu',
                      explanation: 'Reconstruction returns to original units.',
                    },
                    {
                      title: 'Highlight information loss',
                      formula: `MSE=${fmt(result.mse)}`,
                      explanation: `RMSE ${fmt(result.rmse)}; retained variance is not accuracy.`,
                    },
                  ]}
                />
                <ExplanationPanel recordId={result.calculation_record?.id} />
              </GuidedSection>
              <details>
                <summary>Download results</summary>
                <div className="actions">
                  <button
                    onClick={() =>
                      downloadBase64('group5-pca-arrays.zip', result.arrays_zip_base64, 'application/zip')
                    }
                  >
                    Arrays ZIP
                  </button>
                  <button
                    onClick={() => downloadText('group5-pca-report.md', result.report_markdown, 'text/markdown')}
                  >
                    Report Markdown
                  </button>
                  <button
                    onClick={() =>
                      downloadBase64('group5-pca-report.pdf', result.report_pdf_base64, 'application/pdf')
                    }
                  >
                    Report PDF
                  </button>
                  <button
                    onClick={() =>
                      downloadBase64(
                        'group5-presentation.pptx',
                        result.presentation_pptx_base64,
                        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                      )
                    }
                  >
                    Presentation PPTX
                  </button>
                </div>
              </details>
            </>
          )}
        </div>
      </div>{' '}
    </main>
  );
}

function TransformView() {
  const [matrix, setMatrix] = useState('2, 1\n1, 2');
  const [vector, setVector] = useState('1, 0.5');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(1);
  const solve = useCallback(async () => {
    setError('');
    try {
      const data = await postJson('/api/transform', { matrix_text: matrix, vector_text: vector });
      setResult(data);
      useEigenLabStore.getState().setCalculationRecord(data.calculation_record);
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [matrix, vector]);

  useEffect(() => {
    // automatic update after validation when values change
    const timer = setTimeout(() => {
      void solve();
    }, 600);
    return () => clearTimeout(timer);
  }, [matrix, vector, solve]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setProgress((value) => (value >= 1 ? 0 : value + 0.02)), 50);
    return () => clearInterval(timer);
  }, [playing]);

  const plot = (data: any) => {
    const points = [
      ...data.transformed_circle,
      data.vector,
      data.transformed_vector,
      data.basis_e1,
      data.basis_e2,
    ];
    const bound = Math.max(2.5, ...points.flat().map(Math.abs)) * 1.15;
    const x = (v: number) => 320 + pan[0] + (v / bound) * 280 * zoom;
    const y = (v: number) => 320 + pan[1] - (v / bound) * 280 * zoom;
    const mix = (a: number[], b: number[]) => a.map((value, i) => value + (b[i] - value) * progress);
    const path = (rows: Matrix) => rows.map((p, i) => `${i ? 'L' : 'M'}${x(p[0])},${y(p[1])}`).join(' ');
    const arrow = (p: number[], color: string, label: string) => (
      <g key={label}>
        <line
          x1={x(0)}
          y1={y(0)}
          x2={x(p[0])}
          y2={y(p[1])}
          stroke={color}
          strokeWidth="4"
          markerEnd="url(#arrow)"
        />
        <text x={x(p[0]) + 8} y={y(p[1]) - 8}>
          {label}
        </text>
      </g>
    );
    return (
      <svg viewBox="0 0 640 640" role="img" aria-label="Matrix transformation visualization">
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill="#25292d" />
          </marker>
        </defs>
        {data.transformed_grid.map((line: Matrix, i: number) => (
          <path key={i} d={path(line)} stroke="#d8dbdf" fill="none" />
        ))}
        <line x1="20" x2="620" y1={y(0)} y2={y(0)} stroke="#88929b" />
        <line x1={x(0)} x2={x(0)} y1="20" y2="620" stroke="#88929b" />
        <path d={`${path(data.unit_circle)} Z`} fill="none" stroke="#88929b" strokeDasharray="6 6" />
        <path
          d={`${path(data.transformed_circle)} Z`}
          fill="rgba(128,229,202,.12)"
          stroke="#087663"
          strokeWidth="3"
        />
        <text x="612" y={y(0) - 8}>
          X
        </text>
        <text x={x(0) + 8} y="28">
          Y
        </text>
        {data.eigenvalues.map((eigen: any, i: number) => {
          if (Math.abs(eigen.imaginary) > 1e-9) return null;
          const direction = [data.eigenvectors_real[0][i], data.eigenvectors_real[1][i]];
          return (
            <g key={i}>
              <line
                x1={x(-direction[0] * bound)}
                y1={y(-direction[1] * bound)}
                x2={x(direction[0] * bound)}
                y2={y(direction[1] * bound)}
                stroke="#6f4ca5"
                strokeDasharray="4 6"
              />
              {arrow(
                direction.map((v: number) => v * eigen.real),
                '#6f4ca5',
                `λ${i + 1}=${fmt(eigen.real, 4)}`,
              )}
            </g>
          );
        })}
        {arrow(mix([1, 0], data.basis_e1), '#087663', 'A e₁')}
        {arrow(mix([0, 1], data.basis_e2), '#5c48a5', 'A e₂')}
        {arrow(data.vector, '#a56112', 'v')}
        {arrow(mix(data.vector, data.transformed_vector), '#b12a52', 'A v')}
      </svg>
    );
  };

  return (
    <main>
      <PageTitle
        eyebrow="Transformation laboratory"
        title="See what a matrix does to space"
        subtitle="The unit circle becomes an ellipse, grid lines bend into the transformed basis, and eigenvector directions only stretch."
      />
      <div className="two-col">
        <MatrixEditor
          label="2 × 2 or 3 × 3 transformation matrix"
          value={matrix}
          onChange={setMatrix}
          samples={{
            'Stretch + shear': '2, 1\n1, 2',
            Rotation: '0, -1\n1, 0',
            Reflection: '1, 0\n0, -1',
            Projection: '1, 0\n0, 0',
            '3D stretch': '2, 0, 0\n0, 3, 0\n0, 0, 0.5',
          }}
        />
        <section className="card">
          <h3>Vector v</h3>
          <label className="field">
            Coordinates
            <input value={vector} onChange={(e) => setVector(e.target.value)} />
          </label>
          <button className="primary" onClick={solve}>
            Apply transformation
          </button>
          <ErrorBox error={error} />
          {result && (
            <ul>
              <li>v = ({result.vector.map((v: number) => fmt(v)).join(', ')})</li>
              <li>Av = ({result.transformed_vector.map((v: number) => fmt(v)).join(', ')})</li>
              <li>Determinant = {fmt(result.determinant)} (signed area scaling)</li>
              <li>Trace = {fmt(result.trace)} (sum of eigenvalues)</li>
              <li>
                Eigenvalues:{' '}
                {result.eigenvalues
                  .map((v: any) => `${fmt(v.real)}${v.imaginary ? ` + ${fmt(v.imaginary)}i` : ''}`)
                  .join(', ')}
              </li>
            </ul>
          )}
        </section>
      </div>
      {result && result.dimension === 2 && (
        <section className="card chart-card">
          <h3>2D eigenvector visualization — grid, unit circle, ellipse, eigenspaces</h3>
          <div className="button-row">
            <button onClick={() => setZoom((value) => Math.min(3, value * 1.2))}>Zoom in</button>
            <button onClick={() => setZoom((value) => Math.max(0.3, value / 1.2))}>Zoom out</button>
            <button onClick={() => setPan(([px, py]) => [px - 30, py])}>Pan left</button>
            <button onClick={() => setPan(([px, py]) => [px + 30, py])}>Pan right</button>
            <button onClick={() => setPan(([px, py]) => [px, py - 30])}>Pan up</button>
            <button onClick={() => setPan(([px, py]) => [px, py + 30])}>Pan down</button>
            <button
              onClick={() => {
                setZoom(1);
                setPan([0, 0]);
                setProgress(1);
              }}
            >
              Reset camera
            </button>
            <button
              onClick={() => {
                setProgress(0);
                setPlaying((value) => !value);
              }}
            >
              {playing ? 'Pause animation' : 'Play animation'}
            </button>
          </div>
          {plot(result)}
          <ul>
            {result.eigenvalues.map((eigen: any, i: number) => (
              <li key={i}>
                λ{i + 1} = {fmt(eigen.real)}
                {eigen.imaginary ? ` + ${fmt(eigen.imaginary)}i` : ''} — {result.eigenvalue_effects[i]}
              </li>
            ))}
          </ul>
          {result.has_complex_eigenvalues && (
            <div>
              <h4>Complex plane</h4>
              <svg viewBox="0 0 320 240" role="img" aria-label="Complex eigenvalue plane">
                <line x1="20" x2="300" y1="120" y2="120" stroke="#88929b" />
                <line x1="160" x2="160" y1="10" y2="230" stroke="#88929b" />
                <text x="292" y="112">
                  Re
                </text>
                <text x="168" y="22">
                  Im
                </text>
                {result.eigenvalues.map((eigen: any, i: number) => (
                  <g key={i}>
                    <circle cx={160 + eigen.real * 60} cy={120 - eigen.imaginary * 60} r="6" fill="#b12a52" />
                    <text x={168 + eigen.real * 60} y={112 - eigen.imaginary * 60}>
                      λ{i + 1}
                    </text>
                  </g>
                ))}
              </svg>
              <p className="muted">
                Complex conjugate eigenvalues mean rotation combined with scaling. No real eigenvector direction
                exists for that pair, so no real eigenspace line is drawn.
              </p>
            </div>
          )}
        </section>
      )}
      {result && result.dimension === 3 && (
        <Suspense fallback={<p>Loading 3D view…</p>}>
          <ThreeTransform result={result} />
        </Suspense>
      )}
    </main>
  );
}

const lessons = [
  [
    'What is an eigenvalue?',
    'A scalar λ that tells how much a special direction is stretched, shrunk, flipped or left unchanged by a matrix.',
  ],
  [
    'What is an eigenvector?',
    'A non-zero direction v that stays on the same line after transformation: A v = λ v.',
  ],
  [
    'Why do they matter?',
    'They expose the natural axes of a transformation — stability, vibration modes, ranking, compression and variance directions.',
  ],
  [
    'Characteristic equation',
    'A non-trivial solution of (A − λI)v = 0 exists only when det(A − λI) = 0. Solving that polynomial gives the eigenvalues.',
  ],
  [
    'Solving the system',
    'Substitute each λ into A − λI, row-reduce, identify free variables, and write the eigenspace basis.',
  ],
  [
    'Matrix transformations',
    'Columns of A are the images of basis vectors. Determinant measures signed area scaling; eigenvectors are invariant directions.',
  ],
  [
    'PCA feature extraction',
    'Center the data, form covariance C = XᵀX/(n−1), and take its eigenvectors as principal component directions.',
  ],
  [
    'Dimensionality reduction',
    'Keep the top k components. Scores Z = XW replace many correlated features with fewer informative ones.',
  ],
  [
    'Data compression',
    'Store scores plus means, scales and component weights. Savings grow with the number of observations.',
  ],
  [
    'AI applications',
    'PCA supports preprocessing, visualization, denoising, anomaly signals and compression — but discarded variance can hide a fault.',
  ],
];

function LearnView() {
  const [open, setOpen] = useState(0);
  return (
    <main>
      <PageTitle
        eyebrow="Learning path"
        title="Understand before you calculate"
        subtitle="Ten questions every Group 5 member should be able to answer without reading the screen."
      />
      <div className="lesson-grid">
        {lessons.map(([title, body], i) => (
          <button className={`lesson ${open === i ? 'open' : ''}`} key={title} onClick={() => setOpen(i)}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            <strong>{title}</strong>
            {open === i && <p>{body}</p>}
          </button>
        ))}
      </div>
      <section className="card">
        <h3>Manual example — reproduce this by hand</h3>
        <ol>
          <li>Sensor means are both 3, so centered rows are (−2,−1), (−1,−2), (1,2), (2,1).</li>
          <li>Covariance C = [[10/3, 8/3], [8/3, 10/3]].</li>
          <li>With B = 3C, det(tI − B) = t² − 20t + 36 = (t − 18)(t − 2).</li>
          <li>Therefore λ₁ = 6 and λ₂ = 2/3; PC1 retains 6/(6+2/3) = 90%.</li>
          <li>Reconstruction MSE is 0.25 and total squared error is 2.</li>
        </ol>
      </section>
    </main>
  );
}

const presentationSlides: [string, string, number][] = [
  [
    'Project introduction',
    'EigenLab AI — Interactive Eigenvalue, Eigenvector and PCA Laboratory. Group 5, Linear Algebra.',
    1,
  ],
  [
    'Real-world problem',
    'Many correlated features are hard to store, visualize and learn from. We need fewer, meaningful features.',
    1,
  ],
  [
    'Importance of linear algebra in AI',
    'Matrices represent data and transformations in machine learning, computer vision and recommendation systems.',
    1,
  ],
  [
    'Eigenvalue definition',
    'An eigenvalue lambda tells how much a special direction is stretched, shrunk, flipped or collapsed.',
    2,
  ],
  [
    'Eigenvector definition',
    'An eigenvector v keeps its direction: Av = lambda v. It does not rotate off its line.',
    3,
  ],
  [
    'Geometric interpretation',
    'A real eigenvector stays on its original line. Its eigenvalue sets the scale and sign.',
    3,
  ],
  ['Characteristic equation', 'det(A - lambda I) = 0. Solving this polynomial gives the eigenvalues.', 2],
  [
    'Manual eigenvalue calculation',
    'For A = [[4,2],[1,3]]: lambda^2 - 7 lambda + 10 = (lambda-5)(lambda-2), so lambda = 5 and 2.',
    2,
  ],
  ['Manual eigenvector calculation', 'For lambda=5: -x+2y=0, so v=(2,1). For lambda=2: x+y=0, so v=(-1,1).', 3],
  [
    'Live matrix transformation',
    'Change the matrix and watch the grid, circle and eigenvectors update from live calculation.',
    5,
  ],
  ['Introduction to PCA', 'PCA finds directions of maximum variance in data using covariance eigenvectors.', 4],
  [
    'Dataset and preprocessing',
    'Validate features, handle missing values explicitly, center the data and standardize when scales differ.',
    4,
  ],
  ['Covariance matrix', 'C = Xc^T Xc/(n-1) records variance and co-variation between features.', 4],
  ['Principal component calculation', 'Solve Cv = lambda v and sort eigenpairs by descending eigenvalue.', 4],
  ['Explained variance', 'EVR_i = lambda_i / sum lambda_j x 100. For the vibration data PC1 explains 90%.', 4],
  ['Dimensionality reduction', 'Z = XcW keeps k scores instead of all original features.', 4],
  [
    'Image compression demonstration',
    'Upload an image, choose components, and compare reconstruction quality with PSNR and storage.',
    5,
  ],
  [
    'Machine learning demonstration',
    'Iris 4D to 2D PCA with honest before/after accuracy measured on the same split.',
    5,
  ],
  [
    'Python implementation',
    'FastAPI, NumPy, SciPy, SymPy and scikit-learn backend; React and TypeScript frontend. Real calculations only.',
    5,
  ],
  [
    'Verification and results',
    'Residuals, orthonormality, SVD spectrum and discarded-variance identity verify every result.',
    5,
  ],
  [
    'Limitations and conclusions',
    'Retained variance is not accuracy. Synthetic data does not prove real fault detection. Discarded parts can matter.',
    1,
  ],
  ['Questions and answers', 'Thank you. We welcome your questions.', 1],
];

const shortSlides: [string, string, number, string, string][] = [
  [
    'Can one number describe two sensors?',
    'Both sensors measure vibration speed in mm/s. We want a single feature that tracks shared motion.',
    1,
    'A, B \\longrightarrow z',
    'Ask which information might disappear when the two readings become one.',
  ],
  [
    'Four windows of vibration data',
    'These synthetic readings rise together. Within each pair, the sensors differ by one unit.',
    1,
    'X=\\begin{bmatrix}1&2\\\\2&1\\\\4&5\\\\5&4\\end{bmatrix}',
    'Compare the first and second windows. They have the same average.',
  ],
  [
    'Subtract the baseline',
    'Each sensor has a mean of 3. Subtract it from every reading so that each column sums to zero.',
    2,
    'X_c=\\begin{bmatrix}-2&-1\\\\-1&-2\\\\1&2\\\\2&1\\end{bmatrix}',
    'Add the first column and divide by four, then repeat for the second.',
  ],
  [
    'Measure how the readings vary together',
    'Multiply the centered columns and divide by three. The positive off-diagonal entries capture shared motion.',
    2,
    'C=\\frac{X_c^T X_c}{4-1}=\\frac13\\begin{bmatrix}10&8\\\\8&10\\end{bmatrix}',
    'The cross-products are 2, 2, 2 and 2. Their sum is 8.',
  ],
  [
    'Find the eigenvalues',
    'Use B = 3C to simplify the arithmetic. Its roots are 18 and 2. Divide by three to get 6 and 2/3 for C.',
    3,
    '\\det(tI-B)=(t-10)^2-64=(t-18)(t-2)',
    'Set the determinant to zero. Scaling a matrix scales its eigenvalues.',
  ],
  [
    'Identify the two directions',
    'The first direction measures shared motion. The second measures disagreement between sensors.',
    3,
    'v_1=\\frac1{\\sqrt2}\\binom11,\\qquad v_2=\\frac1{\\sqrt2}\\binom1{-1}',
    'For t = 18 solve −8x + 8y = 0. For t = 2 solve 8x + 8y = 0.',
  ],
  [
    'Keep the first component',
    'Divide the largest eigenvalue by the sum of both eigenvalues to find the share of variance retained.',
    4,
    '\\frac{6}{6+2/3}=0.90',
    'Variance describes the spread in these observations. Classification accuracy requires a separate test.',
  ],
  [
    'Project the first reading',
    'The dot product gives one score. Multiply it by the direction and add the mean to recover (1.5, 1.5).',
    4,
    'z_1=(-2,-1)v_1=-3/\\sqrt2',
    'Repeat for (2, 1). Notice that both pairs now have the same score.',
  ],
  [
    'Check the reconstruction error',
    'Every value changes by half a unit. Compare the manual result with the Python calculation below.',
    5,
    '\\mathrm{MSE}=\\frac{8(0.5)^2}{8}=0.25',
    'Use NumPy eigh on C. Project onto the largest eigenvector and check the average squared difference.',
  ],
  [
    'Which signal could we miss?',
    'One score captures shared motion. If disagreement signals a fault, keep the second component too.',
    5,
    '(1,2),\\ (2,1)\\longrightarrow(1.5,1.5)',
    'Four scores, two means and two weights equal the original eight numbers. Larger batches can save space.',
  ],
];
const speakerRoles = [
  'Introduction, problem and AI applications',
  'Eigenvalues and characteristic equations',
  'Eigenvectors and geometric visualization',
  'PCA and dimensionality reduction',
  'Python implementation, live demonstrations and verification',
];

function PresentationView({ go }: { go?: (view: View) => void }) {
  const [mode, setMode] = useState<'full' | 'short'>('short');
  const [index, setIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [laser, setLaser] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [live, setLive] = useState<any>(null);
  const [offline, setOffline] = useState(false);
  const [speakers, setSpeakers] = useState<string[]>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem('eigenlab-speakers') || 'null') ||
        speakerRoles.map((_, i) => `Member ${i + 1}`)
      );
    } catch {
      return speakerRoles.map((_, i) => `Member ${i + 1}`);
    }
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLElement>(null);

  const activeSlides = mode === 'full' ? presentationSlides : shortSlides;
  useEffect(() => {
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  }, [mode, index]);
  const slide = activeSlides[Math.min(index, activeSlides.length - 1)];

  const refreshLive = useCallback(async () => {
    try {
      const response = await fetch('/api/demos/vibration');
      if (!response.ok) throw new Error('offline');
      const data = await response.json();
      setLive(data);
      setOffline(false);
      localStorage.setItem('eigenlab-presentation-cache', JSON.stringify(data));
    } catch {
      const cached = localStorage.getItem('eigenlab-presentation-cache');
      if (cached) setLive(JSON.parse(cached));
      setOffline(true);
    }
  }, []);
  useEffect(() => {
    void refreshLive();
  }, [refreshLive]);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!autoplay) return;
    const timer = setInterval(() => setIndex((i) => Math.min(i + 1, activeSlides.length - 1)), 8000);
    return () => clearInterval(timer);
  }, [autoplay, activeSlides.length]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        (event.target as HTMLElement).closest('input,textarea,select') ||
        (event.key === ' ' && (event.target as HTMLElement).closest('button,summary'))
      )
        return;
      if (event.key === ' ') event.preventDefault();
      if (event.key === 'ArrowRight' || event.key === ' ')
        setIndex((i) => Math.min(i + 1, activeSlides.length - 1));
      if (event.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0));
      if (event.key.toLowerCase() === 'f') containerRef.current?.requestFullscreen?.();
      if (event.key.toLowerCase() === 'n') setShowNotes((value) => !value);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeSlides.length]);

  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !event.buttons || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(
      (event.clientX - rect.left) * (canvas.width / rect.width),
      (event.clientY - rect.top) * (canvas.height / rect.height),
      4,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  };
  const timer = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <main ref={containerRef} className={laser ? 'deck laser-pointer' : 'deck'}>
      <div className="deck-head">
        <b>Group 5 · EigenLab AI</b>
        <span>
          Slide {index + 1} / {activeSlides.length}
        </span>
      </div>
      <div className="slide-progress">
        <span style={{ width: `${((index + 1) / activeSlides.length) * 100}%` }} />
      </div>
      <section className="stage">
        <h2>{slide[0]}</h2>
        <p>{slide[1]}</p>
        {mode === 'short' && <KatexEquation latex={shortSlides[index][3]} fallback={shortSlides[index][3]} />}
        {(mode === 'short' ? index === 8 : index === 19) &&
          (live ? (
            <section className="card">
              <strong>{offline ? 'Offline fallback calculation' : 'Live calculation'}:</strong> vibration
              eigenvalues {live.eigenvalues.map((v: number) => fmt(v)).join(', ')} · EVR{' '}
              {live.explained_variance_percent.map((v: number) => `${fmt(v, 5)}%`).join(' / ')} · MSE{' '}
              {fmt(live.mse)}
            </section>
          ) : (
            <p>{offline ? 'Offline · Python results unavailable' : 'Checking Python results…'}</p>
          ))}
        {drawing && (
          <canvas
            key={index}
            ref={canvasRef}
            width={960}
            height={360}
            className="annotation-canvas"
            aria-label="Drawing and annotation canvas"
            onPointerMove={draw}
            onPointerDown={draw}
          />
        )}
      </section>
      <div className="button-row">
        <button disabled={index === 0} onClick={() => setIndex(index - 1)}>
          ← Previous
        </button>
        <button disabled={index === activeSlides.length - 1} onClick={() => setIndex(index + 1)}>
          Next →
        </button>
        <button onClick={() => containerRef.current?.requestFullscreen?.()}>Fullscreen</button>
        <button onClick={() => setShowNotes((value) => !value)}>Presenter notes</button>
      </div>
      <details>
        <summary>Presentation tools</summary>
        <div className="button-row">
          {' '}
          <button onClick={() => setAutoplay((value) => !value)}>
            {autoplay ? 'Stop autoplay' : 'Automatic playback'}
          </button>
          <button
            onClick={() => {
              setMode(mode === 'full' ? 'short' : 'full');
              setIndex(0);
            }}
          >
            {mode === 'full' ? '10-slide version' : '22-slide version'}
          </button>
          <button onClick={() => void refreshLive()}>Refresh sensor results</button>
          <button onClick={() => setLaser((value) => !value)}>Laser pointer</button>
          <button onClick={() => setDrawing((value) => !value)}>
            {drawing ? 'Stop drawing' : 'Drawing / annotation'}
          </button>
          <button
            onClick={() => {
              const ctx = canvasRef.current?.getContext('2d');
              if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            }}
          >
            Clear drawing
          </button>
          {go && <button onClick={() => go('pca')}>Open live PCA</button>}
          <button onClick={() => setIndex(0)}>Restart</button>
        </div>
      </details>{' '}
      {showNotes && (
        <section className="card">
          <h3>Speaker notes — {speakers[slide[2] - 1]}</h3>

          <p>{mode === 'short' ? shortSlides[index][4] : slide[1]}</p>
          <p>{timer} · Arrow keys to navigate · F for fullscreen · N for notes</p>
          <h4>Speaker assignment</h4>
          {speakerRoles.map((role, i) => (
            <label className="field" key={mode === 'short' ? shortSlides[i * 2][0] : role}>
              Member {i + 1} — {mode === 'short' ? shortSlides[i * 2][0] : role}
              <input
                value={speakers[i]}
                onChange={(e) => {
                  const next = [...speakers];
                  next[i] = e.target.value;
                  setSpeakers(next);
                  localStorage.setItem('eigenlab-speakers', JSON.stringify(next));
                }}
              />
            </label>
          ))}
        </section>
      )}
    </main>
  );
}
function PageTitle({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <header className="page-title">
      <p>{eyebrow}</p>
      <h2>{title}</h2>
      <span>{subtitle}</span>
    </header>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function PixelImage({
  channels,
  title,
  maxValue = 255,
}: {
  channels: number[][][];
  title: string;
  maxValue?: number;
}) {
  const ref = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas || !channels?.length) return;
      const height = channels[0].length;
      const width = channels[0][0].length;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const image = ctx.createImageData(width, height);
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const scale = 255 / maxValue;
          image.data[i] = Math.max(0, Math.min(255, channels[0][y][x] * scale));
          image.data[i + 1] = Math.max(0, Math.min(255, (channels[1]?.[y][x] ?? channels[0][y][x]) * scale));
          image.data[i + 2] = Math.max(0, Math.min(255, (channels[2]?.[y][x] ?? channels[0][y][x]) * scale));
          image.data[i + 3] = 255;
        }
      ctx.putImageData(image, 0, 0);
    },
    [channels, maxValue],
  );
  return (
    <figure className="pixel-figure">
      <canvas ref={ref} aria-label={title} />
      <figcaption>{title}</figcaption>
    </figure>
  );
}

function DemosView() {
  const [demo, setDemo] = useState(0);
  const [vibration, setVibration] = useState<any>(null);
  const [iris, setIris] = useState<any>(null);
  const [digits, setDigits] = useState<any>(null);
  const [digitIndex, setDigitIndex] = useState(0);
  const [digitK, setDigitK] = useState(10);
  const [imageResult, setImageResult] = useState<any>(null);
  const [imageChannels, setImageChannels] = useState<number[][][] | null>(null);
  const [imageMode, setImageMode] = useState('grayscale');
  const [imageK, setImageK] = useState(5);
  const [imageInfo, setImageInfo] = useState('');
  const [exportedSize, setExportedSize] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/demos/vibration')
      .then((r) => r.json())
      .then(setVibration)
      .catch(() => {});
    fetch('/api/demos/iris-ml')
      .then((r) => r.json())
      .then(setIris)
      .catch(() => {});
  }, []);
  const loadDigits = useCallback(async () => {
    const data = await fetch(`/api/demos/digits?index=${digitIndex}&k=${digitK}`).then((r) => r.json());
    setDigits(data);
  }, [digitIndex, digitK]);
  useEffect(() => {
    void loadDigits();
  }, [loadDigits]);

  const runImage = useCallback(
    async (channels = imageChannels, k = imageK, mode = imageMode) => {
      if (!channels) return;
      try {
        const data = await postJson('/api/demos/image', { channels, k, mode });
        setImageResult(data);
        setError('');
        useEigenLabStore.getState().setCalculationRecord(data.calculation_record);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [imageChannels, imageK, imageMode],
  );

  const handleImage = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Upload a valid image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be 10 MB or smaller.');
      return;
    }
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 96 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(2, Math.round(bitmap.width * scale));
    const height = Math.max(2, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const channels: number[][][] = imageMode === 'rgb' ? [[], [], []] : [[]];
    for (let y = 0; y < height; y++) {
      const rows: number[][] = channels.map(() => []);
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (imageMode === 'rgb') {
          rows[0].push(pixels[i]);
          rows[1].push(pixels[i + 1]);
          rows[2].push(pixels[i + 2]);
        } else {
          rows[0].push(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]);
        }
      }
      channels.forEach((channel, c) => channel.push(rows[c]));
    }
    setImageChannels(channels);
    setImageInfo(
      `${file.name}: ${bitmap.width}×${bitmap.height} ${file.type}, resized to ${width}×${height} for local PCA.`,
    );
    await runImage(channels, imageK, imageMode);
  };

  const exportReconstructed = () => {
    if (!imageResult) return;
    const canvas = document.createElement('canvas');
    canvas.width = imageResult.width;
    canvas.height = imageResult.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const channels = imageResult.reconstructed_channels;
    for (let y = 0; y < canvas.height; y++)
      for (let x = 0; x < canvas.width; x++) {
        const i = (y * canvas.width + x) * 4;
        image.data[i] = channels[0][y][x];
        image.data[i + 1] = channels[1]?.[y][x] ?? channels[0][y][x];
        image.data[i + 2] = channels[2]?.[y][x] ?? channels[0][y][x];
        image.data[i + 3] = 255;
      }
    ctx.putImageData(image, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      setExportedSize(blob.size);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'eigenlab-reconstructed.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <main>
      <PageTitle
        eyebrow="Real-world AI demonstrations"
        title="PCA in action"
        subtitle="Choose an example to explore what changes when you reduce the number of features."
      />
      <div className="button-row" role="group" aria-label="Application">
        {['Vibration', 'Image compression', 'Iris classification', 'Handwritten digits'].map((name, i) => (
          <button
            key={name}
            aria-pressed={demo === i}
            className={demo === i ? 'primary' : ''}
            onClick={() => setDemo(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <ErrorBox error={error} />

      <section className="card" hidden={demo !== 0}>
        <h3>Machine vibration monitoring</h3>
        {vibration && (
          <>
            <p>
              μ = [{vibration.mean.join(', ')}] · λ₁ = {fmt(vibration.eigenvalues[0])} · λ₂ ={' '}
              {fmt(vibration.eigenvalues[1])} · EVR = {fmt(vibration.explained_variance_percent[0], 5)}% /{' '}
              {fmt(vibration.explained_variance_percent[1], 5)}% · MSE = {fmt(vibration.mse)}
            </p>
            <div className="two-col">
              <DataTable title="Covariance C" data={vibration.covariance} columns={['Sensor A', 'Sensor B']} />
              <DataTable
                title="One-component reconstruction"
                data={vibration.reconstruction}
                columns={['Sensor A', 'Sensor B']}
              />
            </div>
            <p className="muted">{vibration.note}</p>
          </>
        )}
      </section>

      <section className="card" hidden={demo !== 1}>
        <h3>Image compression laboratory</h3>
        <p className="muted">
          Grayscale: one channel. RGB: PCA independently per R/G/B channel. In both cases image rows are
          observations and columns are features.
        </p>
        <div className="button-row">
          <label className="field">
            Mode
            <select value={imageMode} onChange={(e) => setImageMode(e.target.value)}>
              <option value="grayscale">Grayscale</option>
              <option value="rgb">RGB</option>
            </select>
          </label>
          <label className="field">
            Upload image
            <input type="file" accept="image/*" onChange={(e) => void handleImage(e.target.files?.[0])} />
          </label>
          <label className="field">
            Components k: {imageK}
            <input
              type="range"
              min={1}
              max={32}
              value={imageK}
              onChange={(e) => {
                const k = Number(e.target.value);
                setImageK(k);
                void runImage(imageChannels, k, imageMode);
              }}
            />
          </label>
        </div>
        {imageInfo && <p>{imageInfo}</p>}
        {imageResult && (
          <>
            <div className="image-grid">
              <PixelImage title="Original image" channels={imageResult.original_channels} />
              <PixelImage title="Reconstructed image" channels={imageResult.reconstructed_channels} />
              <PixelImage title="Difference heatmap" channels={imageResult.difference_channels} />
            </div>
            <p>
              Pixel matrix {imageResult.height}×{imageResult.width}×{imageResult.channels} · retained variance{' '}
              {fmt(imageResult.retained_variance_percent, 5)}% · MSE {fmt(imageResult.mse)} · PSNR{' '}
              {fmt(imageResult.psnr_db, 5)} dB · reconstruction time{' '}
              {fmt(imageResult.reconstruction_time_seconds, 4)} s
            </p>
            <p>
              Compressed representation: {imageResult.storage.stored_values} stored values (estimated{' '}
              {imageResult.storage.estimated_bytes_float32} bytes as float32) vs
              {imageResult.storage.original_values} original values · saving{' '}
              {fmt(imageResult.storage.saving_percent, 5)}%
            </p>
            <button onClick={exportReconstructed}>Export reconstructed PNG</button>
            {exportedSize !== null && <p>Actual exported PNG file size: {exportedSize} bytes</p>}
          </>
        )}
      </section>

      <section className="card" hidden={demo !== 2}>
        <h3>Iris ML feature reduction (4D → 2D)</h3>
        {iris && (
          <>
            <p>
              Train {iris.train_size} / test {iris.test_size}, seed {iris.random_seed}. {iris.leakage_guard}
            </p>
            <p>
              Explained variance PC1 {fmt(iris.explained_variance_percent[0], 5)}%, PC2{' '}
              {fmt(iris.explained_variance_percent[1], 5)}%
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Mean</th>
                    <th>SD</th>
                    <th>Min</th>
                    <th>Max</th>
                  </tr>
                </thead>
                <tbody>
                  {iris.distributions.map((d: any) => (
                    <tr key={d.feature}>
                      <td>{d.feature}</td>
                      <td>{fmt(d.mean)}</td>
                      <td>{fmt(d.sd)}</td>
                      <td>{fmt(d.min)}</td>
                      <td>{fmt(d.max)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DataTable title="Covariance analysis" data={iris.covariance} columns={iris.feature_names} />
            <div className="two-col">
              <section className="card">
                <h4>Classification before PCA</h4>
                <p>
                  Accuracy {fmt(iris.before_pca.accuracy * 100, 5)}% · training{' '}
                  {fmt(iris.before_pca.training_time_seconds, 4)} s
                </p>
                <DataTable
                  title="Confusion matrix before PCA"
                  data={iris.before_pca.confusion_matrix}
                  columns={iris.target_names}
                />
              </section>
              <section className="card">
                <h4>Classification after PCA</h4>
                <p>
                  Accuracy {fmt(iris.after_pca.accuracy * 100, 5)}% · training{' '}
                  {fmt(iris.after_pca.training_time_seconds, 4)} s
                </p>
                <DataTable
                  title="Confusion matrix after PCA"
                  data={iris.after_pca.confusion_matrix}
                  columns={iris.target_names}
                />
              </section>
            </div>
            <p>
              <strong>{iris.note}</strong>
            </p>
          </>
        )}
      </section>

      <section className="card" hidden={demo !== 3}>
        <h3>Handwritten digit feature extraction</h3>
        <div className="button-row">
          <label className="field">
            Digit sample index
            <input
              type="number"
              min={0}
              max={1796}
              value={digitIndex}
              onChange={(e) => setDigitIndex(Number(e.target.value))}
            />
          </label>
          <label className="field">
            Retained dimensions k: {digitK}
            <input
              type="range"
              min={1}
              max={64}
              value={digitK}
              onChange={(e) => setDigitK(Number(e.target.value))}
            />
          </label>
        </div>
        {digits && (
          <>
            <p>
              Label {digits.label} · retained variance {fmt(digits.retained_variance_percent, 5)}% · MSE{' '}
              {fmt(digits.mse)}
            </p>
            <div className="image-grid">
              <PixelImage title="Original digit image" channels={[digits.original_image]} maxValue={16} />
              <PixelImage title="Reconstructed digit" channels={[digits.reconstructed_image]} maxValue={16} />
            </div>
            <details>
              <summary>Feature vectors</summary>
              <p>
                Pixel feature vector (64): {digits.pixel_feature_vector.map((v: number) => fmt(v, 3)).join(', ')}
              </p>
              <p>
                Reduced feature vector ({digits.k}):{' '}
                {digits.reduced_feature_vector.map((v: number) => fmt(v, 4)).join(', ')}
              </p>
            </details>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>k</th>
                    <th>Retained variance</th>
                    <th>MSE</th>
                  </tr>
                </thead>
                <tbody>
                  {digits.component_effects.map((effect: any) => (
                    <tr key={effect.k}>
                      <td>{effect.k}</td>
                      <td>{fmt(effect.retained_variance_percent, 5)}%</td>
                      <td>{fmt(effect.mse)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">{digits.provenance}</p>
          </>
        )}
      </section>
    </main>
  );
}

function HistoryView() {
  const [records, setRecords] = useState<any[]>([]);
  useEffect(() => {
    fetch('/api/calculations')
      .then((r) => r.json())
      .then((data) => setRecords(data.calculations || []))
      .catch(() => {});
  }, []);
  return (
    <main>
      <PageTitle
        eyebrow="Calculation history"
        title="Calculation history"
        subtitle="Most recent calculations first."
      />
      {records.length === 0 && (
        <section className="card">
          <p>No calculations yet this session. Run a solver first.</p>
        </section>
      )}
      {records
        .slice()
        .reverse()
        .map((record) => (
          <section className="card" key={record.id}>
            <h3>{record.calculation_type}</h3>
            <p className="muted">{record.created_at}</p>
            <ul>
              {(record.explanation || []).map((line: string) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p>Outputs: {(record.outputs || []).join(', ')}</p>
          </section>
        ))}
    </main>
  );
}

function ReportsView({ go }: { go: (view: View) => void }) {
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState('');
  const generate = async () => {
    try {
      const data = await postJson('/api/reports/full', {
        text: '1, 2\n2, 1\n4, 5\n5, 4',
        feature_names: ['Sensor A', 'Sensor B'],
        units: 'mm/s',
      });
      setReport(data.data);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <main>
      <PageTitle
        eyebrow="Reports"
        title="Vibration study"
        subtitle="Export the four-window sensor example. For your own data, use Download results in PCA Laboratory."
      />
      <section className="card">
        <div className="button-row">
          <button className="primary" onClick={generate}>
            Generate full report
          </button>
          <button onClick={() => go('pca')}>Open PCA Laboratory</button>
          <button onClick={() => go('presentation')}>Presentation Mode</button>
        </div>
        <ErrorBox error={error} />
        {report && (
          <>
            <p>{report.sections.length} sections ready.</p>
            <div className="button-row">
              <button onClick={() => downloadBase64('eigenlab-report.pdf', report.pdf_base64, 'application/pdf')}>
                PDF
              </button>
              <button
                onClick={() =>
                  downloadBase64(
                    'eigenlab-presentation.pptx',
                    report.pptx_base64,
                    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                  )
                }
              >
                PowerPoint
              </button>
              <button onClick={() => downloadText('eigenlab-pca.csv', report.csv, 'text/csv')}>CSV</button>
              <button onClick={() => downloadText('eigenlab-calculation.json', report.json, 'application/json')}>
                JSON
              </button>
              <button onClick={() => downloadBase64('eigenlab-graphs.png', report.png_base64, 'image/png')}>
                PNG graphs
              </button>
              <button onClick={() => downloadText('eigenlab-graphs.svg', report.svg, 'image/svg+xml')}>
                SVG graphs
              </button>
              <button onClick={() => downloadText('reproduce_pca.py', report.python_script, 'text/x-python')}>
                Python script
              </button>
              <button
                onClick={() => downloadText('eigenlab-pca.ipynb', report.jupyter_notebook, 'application/json')}
              >
                Jupyter Notebook
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function App() {
  const view = useEigenLabStore((state) => state.view);
  const setView = useEigenLabStore((state) => state.setView);
  const nav: [View, string][] = [
    ['eigen', 'Eigenvalue Solver'],
    ['pca', 'PCA Laboratory'],
    ['transform', 'Matrix Laboratory'],
    ['demos', 'AI Applications'],
    ['presentation', 'Presentation Mode'],
    ['learn', 'Theory and Formulas'],
    ['history', 'Calculation History'],
    ['reports', 'Reports'],
  ];
  return (
    <div className="app">
      <aside>
        <div className="brand">
          <span>λ</span>
          <strong>EigenLab AI</strong>
        </div>
        <nav>
          {nav.map(([key, label]) => (
            <button
              key={key}
              aria-current={view === key ? 'page' : undefined}
              className={view === key ? 'active' : ''}
              onClick={() => {
                setView(key);
                window.scrollTo(0, 0);
              }}
            >
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <div className="content">
        {view === 'eigen' && <EigenView />}
        {view === 'pca' && <PCAView />}
        {view === 'transform' && <TransformView />}
        {view === 'demos' && <DemosView />}
        {view === 'learn' && <LearnView />}
        {view === 'presentation' && <PresentationView go={setView} />}
        {view === 'history' && <HistoryView />}
        {view === 'reports' && <ReportsView go={setView} />}
      </div>
    </div>
  );
}

import { useEffect, useId, useRef, useState } from 'react';

type Point = [number, number];

const TAU = 2 * Math.PI;
const SIZE = 350;
const CENTER = SIZE / 2;
const UNIT_CIRCLE = Array.from({ length: 81 }, (_, index): Point => [
  Math.cos(index * TAU / 80),
  Math.sin(index * TAU / 80),
]);

function applyMatrix(matrix: number[][], [x, y]: Point): Point {
  return [matrix[0][0] * x + matrix[0][1] * y, matrix[1][0] * x + matrix[1][1] * y];
}

export default function MatrixTransform({ matrix, directions, selectedDirection, eigenvalue, complexSpectrum }: {
  matrix: number[][];
  directions: Point[];
  selectedDirection?: Point;
  eigenvalue?: number;
  complexSpectrum: boolean;
}) {
  const [time, setTime] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [angle, setAngle] = useState(35);
  const [useEigenvector, setUseEigenvector] = useState(true);
  const animationStart = useRef(0);
  const markerId = useId();
  const headingId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!playing) return;
    let frame: number;
    let previous: number | undefined;
    let elapsed = animationStart.current * 1400;
    function advance(timestamp: number) {
      previous ??= timestamp;
      elapsed += timestamp - previous;
      previous = timestamp;
      const progress = Math.min(elapsed / 1400, 1);
      setTime(progress);
      if (progress < 1) frame = requestAnimationFrame(advance);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function play() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTime(1);
      return;
    }
    animationStart.current = time === 1 ? 0 : time;
    setTime(animationStart.current);
    setPlaying(true);
  }

  const followsEigenvector = Boolean(useEigenvector && selectedDirection);
  const vector: Point = followsEigenvector && selectedDirection
    ? selectedDirection
    : [Math.cos(angle * TAU / 360), Math.sin(angle * TAU / 360)];

  // Plot both axes using a common factor, even when A has very large entries.
  const scale = Math.max(1, ...matrix.flat().map(Math.abs));
  const normalized = matrix.map((row) => row.map((value) => value / scale));
  const extent = Math.max(1 / scale, ...normalized.map(([first, second]) => Math.hypot(first, second)));
  const pixelsPerUnit = (CENTER - 24) / extent;
  const toPixels = ([x, y]: Point): Point => [CENTER + x * pixelsPerUnit, CENTER - y * pixelsPerUnit];
  const original = ([x, y]: Point): Point => [x / scale, y / scale];
  const transform = (point: Point): Point => {
    const [x, y] = original(point);
    const [tx, ty] = applyMatrix(normalized, point);
    return [(1 - time) * x + time * tx, (1 - time) * y + time * ty];
  };
  const [x, y] = toPixels(original(vector));
  const [tx, ty] = toPixels(transform(vector));
  const resolvedEigenvalue = followsEigenvector ? eigenvalue : undefined;
  let explanation = 'Compare the arrows to see how this matrix acts on the chosen direction.';
  if (resolvedEigenvalue !== undefined) {
    const magnitude = Math.abs(resolvedEigenvalue);
    if (!magnitude) explanation = 'The zero eigenvalue collapses this direction to the origin.';
    else {
      const change = magnitude > 1 ? 'stretches' : magnitude < 1 ? 'shrinks' : 'preserves the length of';
      explanation = 'The matrix ' + change + ' this eigenvector' + (resolvedEigenvalue < 0 ? ' and reverses its direction.' : ' along the same direction.');
    }
  }

  return (
    <section className="spectrum-panel eigen-visual" aria-labelledby={headingId}>
      <div>
        <h3 id={headingId}>Matrix transformation</h3>
        <svg viewBox={'0 0 ' + SIZE + ' ' + SIZE} role="img" aria-labelledby={descriptionId}>
          <title id={descriptionId}>Equal-scale graph of a vector and a unit circle as the matrix transforms them</title>
          <defs>
            <marker id={markerId + '-original'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="transform-original-fill" />
            </marker>
            <marker id={markerId + '-output'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="transform-output-fill" />
            </marker>
          </defs>
          {[25, 75, 125, 225, 275, 325].map((coordinate) => (
            <path key={coordinate} d={'M ' + coordinate + ' 16 V 334 M 16 ' + coordinate + ' H 334'} className="transform-grid" />
          ))}
          <path d="M 16 175 H 334 M 175 16 V 334" className="transform-axes" />
          <text x="325" y="168">x</text>
          <text x="182" y="24">y</text>
          {directions.map(([dx, dy], index) => (
            <line key={index}
              x1={CENTER - dx * 150} y1={CENTER + dy * 150}
              x2={CENTER + dx * 150} y2={CENTER - dy * 150}
              className="transform-direction" />
          ))}
          <polyline points={UNIT_CIRCLE.map((point) => toPixels(original(point)).join(',')).join(' ')} className="transform-original" />
          <polyline points={UNIT_CIRCLE.map((point) => toPixels(transform(point)).join(',')).join(' ')} className="transform-output" />
          <line x1={CENTER} y1={CENTER} x2={x} y2={y} markerEnd={'url(#' + markerId + '-original)'} className="transform-original transform-vector" />
          {Math.hypot(tx - CENTER, ty - CENTER) < 1e-5
            ? <circle cx={tx} cy={ty} r="4" className="transform-output-fill" />
            : <line x1={CENTER} y1={CENTER} x2={tx} y2={ty} markerEnd={'url(#' + markerId + '-output)'} className="transform-output transform-vector" />}
        </svg>
        <ul className="transform-legend" aria-label="Graph legend">
          <li className="transform-original-key">Original</li>
          <li className="transform-output-key">Transformed</li>
          {directions.length > 0 && <li className="transform-direction-key">Eigenvector directions</li>}
        </ul>
      </div>
      <div className="transform-controls">
        {complexSpectrum && <p className="muted">This real 2 × 2 matrix has a complex pair and no real eigenvector directions.</p>}
        {selectedDirection && <label className="vector-option">
          <input type="checkbox" checked={useEigenvector} onChange={(event) => setUseEigenvector(event.target.checked)} />
          Follow selected eigenvector
        </label>}
        {!followsEigenvector && <label>
          Vector angle <span className="transform-value">{angle}°</span>
          <input type="range" min="0" max="359" value={angle} onChange={(event) => setAngle(Number(event.target.value))} />
        </label>}
        <label>
          Transformation <span className="transform-value">{Math.round(time * 100)}%</span>
          <input type="range" min="0" max="1" step="0.01" value={time} onChange={(event) => {
            setPlaying(false);
            setTime(Number(event.target.value));
          }} />
        </label>
        <div className="spectrum-actions">
          <button type="button" onClick={play}>{playing ? 'Pause' : 'Play'}</button>
          <button type="button" onClick={() => {
            setPlaying(false);
            setTime(0);
            setAngle(35);
            setUseEigenvector(true);
          }}>Reset transformation</button>
        </div>
        <p>{explanation}</p>
        <p className="muted">The slider applies Aₜ = (1 − t)I + tA. The graph uses equal scale on both axes.</p>
      </div>
    </section>
  );
}

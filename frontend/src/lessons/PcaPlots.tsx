import { useEffect, useMemo, useRef, useState } from 'react';
import type { PcaResult } from './PcaWorking';

type Point = [number, number];
type PlotMode = 'center' | 'projection' | 'features' | 'scores';
const fmt = (value: number) => Number(value.toPrecision(4)).toString();
const xy = (rows: number[][]): Point[] => rows.map((row) => [row[0], row[1] ?? 0]);
const interpolate = (start: Point, end: Point, progress: number): Point =>
  progress === 1 ? end : [start[0] + (end[0] - start[0]) * progress, start[1] + (end[1] - start[1]) * progress];
const halfPlot = 100;
const middle: Point = [148, 126];

function CartesianPlot({ originals, estimates, directions, retainedDirections, progress, xLabel, yLabel, originalLabel, estimateLabel, scoreMode, selected, onSelect }: {
  originals: Point[];
  estimates?: Point[];
  directions?: Point[];
  retainedDirections: number;
  progress?: number;
  xLabel: string;
  yLabel?: string;
  originalLabel: string;
  estimateLabel?: string;
  scoreMode?: boolean;
  selected: number;
  onSelect: (index: number) => void;
}) {
  const coordinates = [...originals, ...(estimates ?? []), [0, 0] as Point];
  const minX = Math.min(...coordinates.map((point) => point[0]));
  const maxX = Math.max(...coordinates.map((point) => point[0]));
  const minY = Math.min(...coordinates.map((point) => point[1]));
  const maxY = Math.max(...coordinates.map((point) => point[1]));
  const extent = Math.max(maxX - minX, maxY - minY);
  const span = extent > 0 ? extent * 1.16 : 2;
  const centreX = (maxX + minX) / 2;
  const centreY = (maxY + minY) / 2;
  const toX = (value: number) => middle[0] + ((value - centreX) / span) * 2 * halfPlot;
  const toY = (value: number) => middle[1] - ((value - centreY) / span) * 2 * halfPlot;
  const interpolated = estimates?.map((point, index) => interpolate(originals[index], point, progress ?? 1));
  const directionReach = span * 2;
  const description = originalLabel + (estimateLabel ? ' and ' + estimateLabel : '')
    + '. Equal units per axis. Horizontal axis: ' + xLabel + (yLabel ? '. Vertical axis: ' + yLabel : '.');

  return (
    <>
      <svg className="pca-scatter" viewBox="0 0 296 252" role="img" aria-label={description}>
        <svg x={48} y={26} width={200} height={200} viewBox="48 26 200 200" overflow="hidden" aria-hidden="true">
          <rect className="plot-frame" x={48} y={26} width={200} height={200} />
          {[0, 1, 2, 3, 4].map((tick) => (
            <g key={tick} className="plot-grid">
              <line x1={48 + tick * 50} x2={48 + tick * 50} y1={26} y2={226} />
              <line y1={26 + tick * 50} y2={26 + tick * 50} x1={48} x2={248} />
            </g>
          ))}
          <line className="plot-axis" x1={toX(0)} x2={toX(0)} y1={26} y2={226} />
          <line className="plot-axis" y1={toY(0)} y2={toY(0)} x1={48} x2={248} />
          {directions?.map(([x, y], index) => (
            <line key={index} className="plot-direction" strokeDasharray={index >= retainedDirections ? '3 4' : undefined}
              x1={toX(-x * directionReach)} x2={toX(x * directionReach)}
              y1={toY(-y * directionReach)} y2={toY(y * directionReach)} />
          ))}
          {interpolated?.map(([x, y], index) => (
            <line key={index} className="plot-residual" x1={toX(originals[index][0])} x2={toX(x)}
              y1={toY(originals[index][1])} y2={toY(y)} />
          ))}
          {originals.map(([x, y], index) => (
            <circle className={scoreMode ? 'plot-score' : 'plot-original'} key={index} cx={toX(x)} cy={toY(y)}
              r={selected === index ? 4.8 : 3.2} onClick={() => onSelect(index)}>
              <title>{originalLabel + ' ' + (index + 1) + ': (' + fmt(x) + ', ' + fmt(y) + ')'}</title>
            </circle>
          ))}
          {interpolated?.map(([x, y], index) => (
            <rect className={selected === index ? 'plot-estimate plot-highlight' : 'plot-estimate'}
              key={index} x={toX(x) - 2.6} y={toY(y) - 2.6} width={5.2} height={5.2} onClick={() => onSelect(index)}>
              <title>{estimateLabel + ' ' + (index + 1) + ': (' + fmt(x) + ', ' + fmt(y) + ')'}</title>
            </rect>
          ))}
        </svg>
        <g className="plot-ticks" aria-hidden="true">
          <text x={48} y={242} textAnchor="middle">{fmt(centreX - span / 2)}</text>
          <text x={248} y={242} textAnchor="middle">{fmt(centreX + span / 2)}</text>
          <text x={43} y={31} textAnchor="end">{fmt(centreY + span / 2)}</text>
          <text x={43} y={225} textAnchor="end">{fmt(centreY - span / 2)}</text>
        </g>
      </svg>
      <p className="pca-axis-labels">Horizontal: {xLabel}{yLabel && <> · Vertical: {yLabel}</>}</p>
      <ul className="pca-legend">
        <li><span className={scoreMode ? 'legend-component' : 'legend-original'} />{originalLabel}</li>
        {estimateLabel && <li><span className="legend-estimate" />{estimateLabel}</li>}
        {directions && <li><span className="legend-component" />Principal axes</li>}
      </ul>
    </>
  );
}

export function ResidualPlot({ result }: { result: PcaResult }) {
  const [feature, setFeature] = useState(0);
  const values = result.residuals.map((row) => row[feature]);
  const max = Math.max(...values.map(Math.abs));
  const points = values.map((value, index) =>
    (37 + index * 260 / Math.max(1, values.length - 1)) + ',' + (57 - (max ? value / max : 0) * 39));
  return <figure className="pca-residual-figure">
    <figcaption className="pca-plot-header">
      <strong>Residuals by observation</strong>
      <label className="pca-inline-control">Feature
        <select value={feature} onChange={(event) => setFeature(Number(event.target.value))}>
          {result.feature_names.map((name, index) => <option key={index} value={index}>{name}</option>)}
        </select>
      </label>
    </figcaption>
    <svg viewBox="0 0 314 132" role="img" aria-label={'Original minus reconstructed values for ' + result.feature_names[feature]}>
      <line className="plot-axis" x1={37} x2={297} y1={57} y2={57} />
      <polyline className="plot-error-line" points={points.join(' ')} />
      <g className="plot-ticks" aria-hidden="true">
        <text x={34} y={19} textAnchor="end">{fmt(max)}</text>
        <text x={34} y={62} textAnchor="end">0</text>
        <text x={34} y={101} textAnchor="end">{fmt(-max)}</text>
        <text x={37} y={118} textAnchor="middle">1</text>
        <text x={297} y={118} textAnchor="middle">{values.length}</text>
      </g>
    </svg>
  </figure>;
}

export function CovarianceHeatmap({ covariance, names }: { covariance: number[][]; names: string[] }) {
  const preview = covariance.slice(0, 6).map((row) => row.slice(0, 6));
  const peak = Math.max(...preview.flat().map(Math.abs));
  return <div className="table-wrap pca-heatmap">
    <table>
      <caption>Covariance heatmap{covariance.length > 6 ? ' · first six features' : ''}</caption>
      <thead><tr><td />{preview.map((_, index) => <th key={index} scope="col">{names[index]}</th>)}</tr></thead>
      <tbody>{preview.map((row, i) => (
        <tr key={i}>
          <th scope="row">{names[i]}</th>
          {row.map((value, j) => (
            <td key={j} style={{
              backgroundColor: 'color-mix(in srgb, var(' + (value < 0 ? '--plot-error' : '--plot-component') + ') '
                + (peak ? 65 * Math.abs(value) / peak : 0) + '%, transparent)',
            }}>{fmt(value)}</td>
          ))}
        </tr>
      ))}</tbody>
    </table>
  </div>;
}

export function VariancePlot({ result }: { result: PcaResult | null }) {
  const [metric, setMetric] = useState<'variance' | 'cumulative' | 'eigenvalues'>('variance');
  if (!result) return null;
  const scree = metric === 'eigenvalues';
  const source = scree ? result.eigenvalues : metric === 'cumulative' ? result.cumulative_percent : result.shares_percent;
  const visible = source.slice(0, 12);
  const max = scree ? Math.max(...visible) : 100;
  return (
    <article className="spectrum-panel variance-panel">
      <div className="pca-plot-header">
        <h3>{scree ? 'Scree plot' : 'Explained variance'}</h3>
        <label className="pca-inline-control">Metric
          <select value={metric} onChange={(event) => setMetric(event.target.value as typeof metric)}>
            <option value="variance">Variance share</option>
            <option value="cumulative">Cumulative variance</option>
            <option value="eigenvalues">Eigenvalues</option>
          </select>
        </label>
      </div>
      <ol className="pca-bars" aria-label={scree ? 'Eigenvalues by component' : metric === 'cumulative' ? 'Cumulative explained variance' : 'Explained variance by component'}>
        {visible.map((value, index) => (
          <li key={index}>
            <span>PC {index + 1}</span>
            <span className="pca-bar-track" aria-hidden="true">
              <span className={index < result.k ? 'retained' : ''} style={{ width: (max ? Math.min(100, 100 * value / max) : 0) + '%' }} />
            </span>
            <span>{fmt(value)}{!scree && '%'}{index < result.k && ' · kept'}</span>
          </li>
        ))}
      </ol>
      {source.length > visible.length && <p className="muted">Showing the first {visible.length} of {source.length} components.</p>}
      <p className="muted">{metric === 'cumulative'
        ? 'Each bar includes the variance from that component and all earlier components.'
        : 'Darker bars mark the components kept in the reduced data.'}</p>
    </article>
  );
}

export default function PcaPlots({ result }: { result: PcaResult | null }) {
  const twoFeatures = result?.feature_names.length === 2;
  const [view, setView] = useState<PlotMode>('projection');
  const mode = view === 'projection' && !twoFeatures ? 'scores' : view;
  const [observation, setObservation] = useState(0);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const animationValue = useRef(1);
  const points = useMemo(() => {
    if (!result) return null;
    if (mode === 'center') return { originals: xy(result.observations), estimates: xy(result.pipeline.centered) };
    if (mode === 'features') {
      return { originals: xy(result.observations), estimates: xy(result.reconstruction) };
    }
    if (mode === 'scores') return { originals: xy(result.scores) };
    const projected = result.scores.map((row) =>
      result.pipeline.projection_matrix_W.map((weights) => weights.reduce((sum, weight, index) => sum + weight * row[index], 0)));
    return {
      originals: xy(result.transformed_input),
      estimates: xy(projected),
      directions: result.components[0].map((x, index) => [x, result.components[1][index]] as Point),
    };
  }, [mode, result]);

  useEffect(() => {
    if (!playing || !result) return;
    let frame = 0;
    let start: number | undefined;
    const from = animationValue.current;
    function tick(now: number) {
      start ??= now;
      const value = Math.min(1, from + (now - start) / 1300);
      animationValue.current = value;
      setProgress(value);
      if (value < 1) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, result]);

  function seek(value: number) {
    setPlaying(false);
    animationValue.current = value;
    setProgress(value);
  }

  if (!result || !points) return null;

  const index = Math.min(observation, result.observations.length - 1);
  const originalLabel = mode === 'projection' ? (result.standardized ? 'Standardized observations' : 'Centered observations')
    : mode === 'scores' ? 'Principal-component scores' : 'Original observations';
  const xLabel = mode === 'scores' ? 'PC 1' : result.feature_names[0];
  const yLabel = mode === 'scores' ? (result.k > 1 ? 'PC 2' : undefined) : result.feature_names[1];
  const estimateLabel = mode === 'projection' ? 'Projection' : mode === 'features' ? 'Reconstruction' : mode === 'center' ? 'After centering' : undefined;
  const animated = mode === 'projection' || mode === 'center';
  const position = animated ? progress : 1;
  const estimate = points.estimates?.[index];
  const shownEstimate = estimate && interpolate(points.originals[index], estimate, position);
  const shownLabel = position < 1 ? `At ${Math.round(position * 100)}%` : estimateLabel;
  const modes: { value: PlotMode; label: string }[] = [
    { value: 'center', label: 'Center data' },
    ...(twoFeatures ? [{ value: 'projection' as const, label: 'Project' }] : []),
    { value: 'scores', label: 'View scores' },
    { value: 'features', label: 'Reconstruct' },
  ];
  const formatPoint = (point: Point) => yLabel ? `(${point.map(fmt).join(', ')})` : fmt(point[0]);

  return (
    <article className="spectrum-panel pca-plots geometry-panel" aria-label="Interactive PCA chart">
      <h3>Explore the data</h3>
      <div className="pca-view-controls" role="group" aria-label="Chart view">
        {modes.map((item) => (
          <button key={item.value} type="button" aria-pressed={mode === item.value} onClick={() => {
            seek(1);
            setView(item.value);
          }}>{item.label}</button>
        ))}
      </div>
      <div className="pca-geometry-layout">
        <div>
          <CartesianPlot {...points} xLabel={xLabel} yLabel={yLabel} originalLabel={originalLabel}
            estimateLabel={shownLabel} progress={position} retainedDirections={result.k} scoreMode={mode === 'scores'}
            selected={index} onSelect={setObservation} />
        </div>
        <div className="pca-chart-controls">
          {animated && (
            <div className="pca-motion-controls">
              <label className="pca-inline-control">Progress
                <input aria-label={mode === 'center' ? 'Centering progress' : 'Projection progress'}
                  type="range" min={0} max={1} step={0.01} value={progress}
                  onChange={(event) => seek(Number(event.target.value))} />
              </label>
              <button type="button" onClick={() => {
                if (playing) setPlaying(false);
                else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) seek(1);
                else {
                  if (animationValue.current === 1) seek(0);
                  setPlaying(true);
                }
              }}>{playing ? 'Pause' : 'Play'}</button>
              <button type="button" onClick={() => seek(0)}>Reset</button>
            </div>
          )}
          <div className="pca-observation">
            <label>Observation{' '}
              <select aria-label="Chart observation" value={index} onChange={(event) => setObservation(Number(event.target.value))}>
                {points.originals.map((_, i) => <option key={i} value={i}>{i + 1}</option>)}
              </select>
            </label>
            <p>{originalLabel} <strong>{formatPoint(points.originals[index])}</strong>
              {shownEstimate && <> → {shownLabel} <strong>{formatPoint(shownEstimate)}</strong></>}
            </p>
          </div>
          <p className="muted">{mode === 'projection'
            ? `Each point moves onto the ${result.k === 1 ? 'first principal axis' : 'plane spanned by both components'}.`
            : (mode === 'features' || mode === 'center') && result.feature_names.length > 2
              ? 'Only the first two original features are shown.'
              : mode === 'center' ? 'Subtract each feature mean to move the center of the data to zero.'
              : mode === 'scores'
                ? 'Each coordinate is a new feature formed by projecting onto a principal direction.'
                : 'The lines connect each observation to its reconstruction.'}</p>
        </div>
      </div>
    </article>
  );
}

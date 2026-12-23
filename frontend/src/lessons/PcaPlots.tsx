import { useEffect, useMemo, useRef, useState } from 'react';
import type { PcaResult } from './PcaWorking';

type Point = [number, number];
type PlotMode = 'projection' | 'features' | 'scores';
const fmt = (value: number) => Number(value.toPrecision(4)).toString();
const xy = (rows: number[][]): Point[] => rows.map((row) => [row[0], row[1] ?? 0]);
const halfPlot = 100;
const middle: Point = [148, 126];

function CartesianPlot({ originals, estimates, directions, progress, xLabel, yLabel, originalLabel, estimateLabel, scoreMode }: {
  originals: Point[];
  estimates?: Point[];
  directions?: Point[];
  progress?: number;
  xLabel: string;
  yLabel?: string;
  originalLabel: string;
  estimateLabel?: string;
  scoreMode?: boolean;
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
  const interpolated = estimates?.map(([x, y], index) => [
    originals[index][0] + (x - originals[index][0]) * (progress ?? 1),
    originals[index][1] + (y - originals[index][1]) * (progress ?? 1),
  ] as Point);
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
            <line key={index} className="plot-direction" strokeDasharray={index ? '3 4' : undefined}
              x1={toX(-x * directionReach)} x2={toX(x * directionReach)}
              y1={toY(-y * directionReach)} y2={toY(y * directionReach)} />
          ))}
          {interpolated?.map(([x, y], index) => (
            <line key={index} className="plot-residual" x1={toX(originals[index][0])} x2={toX(x)}
              y1={toY(originals[index][1])} y2={toY(y)} />
          ))}
          {originals.map(([x, y], index) => (
            <circle className={scoreMode ? 'plot-score' : 'plot-original'} key={index} cx={toX(x)} cy={toY(y)} r={3.2}>
              <title>{originalLabel + ' ' + (index + 1) + ': (' + fmt(x) + ', ' + fmt(y) + ')'}</title>
            </circle>
          ))}
          {interpolated?.map(([x, y], index) => (
            <rect className="plot-estimate" key={index} x={toX(x) - 2.6} y={toY(y) - 2.6} width={5.2} height={5.2}>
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

function VariancePlot({ result }: { result: PcaResult }) {
  const [scree, setScree] = useState(false);
  const source = scree ? result.eigenvalues : result.shares_percent;
  const visible = source.slice(0, 12);
  const max = scree ? Math.max(...visible) : 100;
  return (
    <article className="spectrum-panel">
      <div className="pca-plot-header">
        <h3>{scree ? 'Scree plot' : 'Explained variance'}</h3>
        <label className="pca-inline-control">Metric
          <select value={scree ? 'eigenvalues' : 'variance'} onChange={(event) => setScree(event.target.value === 'eigenvalues')}>
            <option value="variance">Variance share</option>
            <option value="eigenvalues">Eigenvalues</option>
          </select>
        </label>
      </div>
      <ol className="pca-bars" aria-label={scree ? 'Eigenvalues by component' : 'Explained variance by component'}>
        {visible.map((value, index) => (
          <li key={index}>
            <span>PC {index + 1}</span>
            <span className="pca-bar-track" aria-hidden="true">
              <span className={index < result.k ? 'retained' : ''} style={{ width: (max ? 100 * value / max : 0) + '%' }} />
            </span>
            <span>{fmt(value)}{!scree && '%'}{index < result.k && ' · kept'}</span>
          </li>
        ))}
      </ol>
      {source.length > visible.length && <p className="muted">Showing the first {visible.length} of {source.length} components.</p>}
      <p className="muted">Larger eigenvalues identify directions that explain more of the dataset’s variance.</p>
    </article>
  );
}

export default function PcaPlots({ result }: { result: PcaResult | null }) {
  const twoFeatures = result?.feature_names.length === 2;
  const [view, setView] = useState<PlotMode>('projection');
  const mode = view === 'projection' && !twoFeatures ? 'scores' : view;
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const animationValue = useRef(1);
  const points = useMemo(() => {
    if (!result) return null;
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

  const originalLabel = mode === 'projection' ? (result.standardized ? 'Standardized observations' : 'Centered observations')
    : mode === 'scores' ? 'Principal-component scores' : 'Original observations';
  const xLabel = mode === 'scores' ? 'PC 1' : result.feature_names[0];
  const yLabel = mode === 'scores' ? (result.k > 1 ? 'PC 2' : undefined) : result.feature_names[1];

  return (
    <div className="spectrum-workspace pca-plots">
      <article className="spectrum-panel">
        <div className="pca-plot-header">
          <h3>Feature geometry</h3>
          <label className="pca-inline-control">View
            <select value={mode} onChange={(event) => {
              seek(1);
              setView(event.target.value as PlotMode);
            }}>
              {twoFeatures && <option value="projection">Center and project</option>}
              <option value="features">Original and reconstructed</option>
              <option value="scores">Component scores</option>
            </select>
          </label>
        </div>
        <CartesianPlot {...points} xLabel={xLabel} yLabel={yLabel} originalLabel={originalLabel}
          estimateLabel={mode === 'projection' ? 'Projection' : mode === 'features' ? 'Reconstruction' : undefined}
          progress={mode === 'projection' ? progress : 1} scoreMode={mode === 'scores'} />
        {mode === 'projection' && (
          <div className="pca-motion-controls">
            <label className="pca-inline-control">Projection
              <input aria-label="Projection progress" type="range" min={0} max={1} step={0.01} value={progress}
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
        <p className="muted">{mode === 'projection'
          ? 'Each point moves onto the selected principal subspace.'
          : mode === 'features' && result.feature_names.length > 2
            ? 'Only the first two original features are shown.'
            : mode === 'scores'
              ? 'Each coordinate is a new feature formed by projecting onto a principal direction.'
              : 'The lines connect each observation to its reconstruction.'}</p>
      </article>
      <VariancePlot result={result} />
    </div>
  );
}

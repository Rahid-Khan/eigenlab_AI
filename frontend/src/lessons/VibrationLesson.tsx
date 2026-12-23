import { useState } from 'react';
import pythonCode from './vibration_pca.py?raw';
import { displayNumber, useVibrationResult, VibrationMetrics, VibrationRows } from './VibrationResult';

export default function VibrationLesson({ onOpenSample }: { onOpenSample: (components: number) => void }) {
  const [k, setK] = useState(1);
  const { result, error, retry } = useVibrationResult(k);

  return (
    <main className="spectrum-main lesson-main">
      <h1>Machine vibration and PCA</h1>
      <p>Compare one or two PCA features for a pair of vibration sensors.</p>
      <section className="spectrum-panel lesson-panel" aria-labelledby="vibration-results" aria-busy={!result && !error}>
        <div className="lab-panel-heading">
          <div><h2 id="vibration-results">Vibration sample</h2><p className="muted">Synthetic sensor readings in mm/s.</p></div>
          <label>Components to keep{' '}
            <select aria-label="Components to keep" value={k} onChange={(event) => { retry(); setK(Number(event.target.value)); }}>
              <option value={1}>1 component</option>
              <option value={2}>2 components</option>
            </select>
          </label>
        </div>
        {error && <><p className="error" role="alert">{error}</p><button onClick={retry}>Retry PCA</button></>}
        {!result && !error && <p role="status">Calculating PCA…</p>}
        {result && <>
          <VibrationMetrics result={result} />
          <VibrationRows result={result} />
          <div className="spectrum-actions">
            <button type="button" className="primary" onClick={() => onOpenSample(result.k)}>Open this sample in PCA</button>
            <a className="lab-button" href={`/api/reports/vibration.md?k=${result.k}`} download>Download case study report</a>
          </div>
        </>}
      </section>
      {result && <details className="spectrum-panel lesson-panel study-reference">
        <summary>How the first window was reconstructed</summary>
        <dl className="lesson-metrics example-metrics">
          <div><dt>Original readings</dt><dd>{result.observations[0].map(displayNumber).join(', ')}</dd></div>
          <div><dt>Subtract the sensor means</dt><dd>{result.pipeline.centered[0].map(displayNumber).join(', ')}</dd></div>
          <div><dt>Project onto {result.k === 1 ? 'the first component' : `the first ${result.k} components`}</dt><dd>{result.scores[0].map(displayNumber).join(', ')}</dd></div>
          <div><dt>Reconstruct and add the means</dt><dd>{result.reconstruction[0].map(displayNumber).join(', ')}</dd></div>
        </dl>
        <details>
          <summary>View the NumPy code</summary>
          <pre className="lesson-code"><code>{pythonCode}</code></pre>
        </details>
      </details>}
    </main>
  );
}

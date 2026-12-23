import { useState } from 'react';
import pythonCode from './vibration_pca.py?raw';
import { useVibrationResult, VibrationMetrics, VibrationRows } from './VibrationResult';

export default function VibrationLesson() {
  const [k, setK] = useState(1);
  const { result, error, retry } = useVibrationResult(k);

  return (
    <main className="spectrum-main lesson-main">
      <h1>AI-based vibration feature extraction</h1>
      <p>Two sensors measure the same machine. Can one score per window capture their shared movement and still let us estimate both readings?</p>
      <p className="lab-pipeline">Two vibration sensors → Paired readings → PCA scores → Potential monitoring input</p>
      <section className="spectrum-panel lesson-panel" aria-labelledby="vibration-results" aria-busy={!result && !error}>
        <div className="lab-panel-heading">
          <div><h2 id="vibration-results">Machine vibration experiment</h2><p className="muted">Eight synthetic windows. Readings are in mm/s.</p></div>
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
          <VibrationMetrics result={result} k={k} />
          <VibrationRows result={result} />
          <p>The leading score summarizes shared movement. The second direction measures disagreement between sensors, which may matter when investigating unusual behavior.</p>
          <p className="muted">Fault-detection accuracy requires labeled data and separate model validation.</p>
          <div className="spectrum-actions">
            <a className="lab-button primary" href="#pca">Explore the PCA working</a>
            <a className="lab-button" href={`/api/reports/vibration.md?k=${k}`} download>Download case study report</a>
          </div>
        </>}
      </section>
      <details className="spectrum-panel lesson-panel study-reference">
        <summary>Hand calculation and Python</summary>
        <ol className="manual-steps">
          <li><strong>Center.</strong> Each sensor totals 42 across eight windows. Subtract the mean 5.25 from every reading.</li>
          <li><strong>Form covariance.</strong> The centered sums of squares are 55.5 and the cross-product sum is 51.5. Divide by 7 to get C = [[55.5, 51.5], [51.5, 55.5]]/7.</li>
          <li><strong>Solve.</strong> The roots of (55.5/7 − λ)² − (51.5/7)² = 0 are 107/7 and 4/7. The leading unit eigenvector is (1, 1)/√2.</li>
          <li><strong>Project and reconstruct.</strong> The first centered reading is (−4.25, −3.25), so its score is −7.5/√2. Multiply by (1, 1)/√2 and add the means to recover (1.5, 1.5).</li>
          <li><strong>Verify.</strong> Every reading differs from its estimate by 0.5 mm/s. The squared errors sum to 4, giving MSE = 4/16 = 0.25 (mm/s)² and discarded variance = 4/7.</li>
        </ol>
        <details>
          <summary>View the NumPy code</summary>
          <pre className="lesson-code"><code>{pythonCode}</code></pre>
        </details>
      </details>
    </main>
  );
}

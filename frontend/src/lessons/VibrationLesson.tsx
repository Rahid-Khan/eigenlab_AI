import pythonCode from './vibration_pca.py?raw';
import PcaWorking from './PcaWorking';

export default function VibrationLesson({ onInspectCovariance }: {
  onInspectCovariance: (matrix: number[][]) => void;
}) {
  return (
    <main className="spectrum-main lesson-main">
      <h2>PCA for machine vibration</h2>
      <p>
        Two sensors measure the same machine. Can one score per time window capture
        their shared movement and still let us estimate both readings?
      </p>
      <PcaWorking onInspectCovariance={onInspectCovariance} />
      <details className="spectrum-panel lesson-panel study-reference">
        <summary>Hand calculation and Python</summary>
        <ol className="manual-steps">
          <li><strong>Center the readings.</strong> Each sensor totals 42 across eight windows. Subtract the mean, 42/8 = 5.25, from every reading.</li>
          <li><strong>Calculate covariance.</strong> The centered sums of squares are 55.5 for both sensors. The cross-product sum is 51.5. Divide by 7 to get C = [[55.5, 51.5], [51.5, 55.5]]/7.</li>
          <li><strong>Find the principal direction.</strong> The roots of (55.5/7 − λ)² − (51.5/7)² = 0 are 107/7 and 4/7. The leading eigenvector is (1, 1)/√2 because both coordinates move together.</li>
          <li><strong>Project and reconstruct.</strong> The first centered reading is (−4.25, −3.25). Its score is −7.5/√2. Multiply by (1, 1)/√2 and add the means to get (1.5, 1.5). Each original reading differs from its estimate by 0.5 mm/s.</li>
          <li><strong>Check the result.</strong> The first component retains 107/111 ≈ 96.4% of the variance. The squared errors sum to 4, so MSE is 4/16 = 0.25 (mm/s)². The discarded variance is 4/7.</li>
        </ol>
        <details>
          <summary>View the NumPy code</summary>
          <pre className="lesson-code"><code>{pythonCode}</code></pre>
        </details>
      </details>
    </main>
  );
}

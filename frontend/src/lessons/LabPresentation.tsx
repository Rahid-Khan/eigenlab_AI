import { useEffect, useRef, useState } from 'react';
import KatexEquation from '../components/equations/KatexEquation';
import { displayNumber, useVibrationResult, VibrationMetrics } from './VibrationResult';

const titles = [
  'Can two sensors share one feature?',
  'Eigenpairs give the principal directions',
  'Project the readings',
  'Compare the trade-off',
  'Verify and interpret',
];
const last = titles.length - 1;

export default function LabPresentation() {
  const [step, setStep] = useState(0);
  const [k, setK] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [screenError, setScreenError] = useState('');
  const panel = useRef<HTMLElement>(null);
  const { result, error, retry } = useVibrationResult(k);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, select, textarea, [contenteditable]')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setStep((value) => Math.max(0, Math.min(last, value + (event.key === 'ArrowRight' ? 1 : -1))));
      }
    }
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === panel.current);
    window.addEventListener('keydown', keydown);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      window.removeEventListener('keydown', keydown);
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  async function toggleFullscreen() {
    setScreenError('');
    try {
      if (fullscreen) await document.exitFullscreen();
      else await panel.current?.requestFullscreen();
    } catch {
      setScreenError('Full screen is unavailable in this browser.');
    }
  }

  return (
    <main className="spectrum-main">
      <section className="presentation-deck spectrum-panel" ref={panel} aria-label="Classroom presentation">
        <header className="lab-panel-heading">
          <p className="course-line">EigenLab AI · {step + 1} of {titles.length}</p>
          {document.fullscreenEnabled && <button type="button" onClick={toggleFullscreen}>{fullscreen ? 'Exit full screen' : 'Full screen'}</button>}
        </header>
        <div className="slide-content" aria-live="polite">
          <h1>{titles[step]}</h1>
          {step === 0 && <>
            <p>Two sensors measure the same machine. Use PCA to turn their paired readings into a smaller set of features and check what changes when you reconstruct them.</p>
            <p className="lab-pipeline">Readings → Covariance → Eigenpairs → Scores → Reconstruction</p>
            <p className="muted">Synthetic eight-window sample · Linear Algebra · Group 5</p>
          </>}
          {step === 1 && <>
            <KatexEquation latex={String.raw`Cv_i=\lambda_i v_i`} fallback="Cvᵢ = λᵢvᵢ" />
            <p>The eigenvector gives a direction. Its eigenvalue measures the sample variance along it.</p>
            {result && <p>Covariance eigenvalues {result.eigenvalues.map(displayNumber).join(' and ')}.</p>}
          </>}
          {step === 2 && <>
            <KatexEquation latex={String.raw`T=(X-\mu)W`} fallback="T = (X − μ)W" />
            <p>Center the readings and project them onto the leading eigenvectors in W. Each row of T contains the newly extracted features for one window.</p>
            {result && <p>First window scores ({result.scores[0].map(displayNumber).join(', ')}).</p>}
          </>}
          {step === 3 && <>
            <label>Components to keep{' '}
              <select aria-label="Presentation components" value={k} onChange={(event) => { retry(); setK(Number(event.target.value)); }}>
                <option value={1}>1 component</option><option value={2}>2 components</option>
              </select>
            </label>
            {result && <VibrationMetrics result={result} k={k} />}
            <p>Reconstruct with <strong>X̂ = TWᵀ + μ</strong>. Storage includes the scores, weights, and means.</p>
          </>}
          {step === 4 && <>
            <p>Compare the covariance eigenvalues with those calculated from the singular values of the centered observations.</p>
            {result && <p><strong>{result.checks['Eigenvalues agree with SVD'] ? 'Check passed' : 'Check failed'}</strong> · Independent SVD spectrum comparison</p>}
            <p>The PCA scores could feed a monitoring model. Validating fault detection requires labeled examples.</p>
          </>}
          {error && <><p className="error" role="alert">{error}</p><button onClick={retry}>Retry calculation</button></>}
          {!result && !error && step > 0 && <p role="status">Calculating the example…</p>}
          {screenError && <p className="error" role="alert">{screenError}</p>}
        </div>
        <nav className="slide-controls" aria-label="Slide navigation">
          <button onClick={() => setStep((value) => value - 1)} disabled={step === 0}>Previous</button>
          <button className="primary" onClick={() => setStep((value) => value + 1)} disabled={step === last}>Next</button>
        </nav>
      </section>
    </main>
  );
}

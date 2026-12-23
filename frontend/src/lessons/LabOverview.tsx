import KatexEquation from '../components/equations/KatexEquation';
import { vibrationSample } from './vibrationSample';

const observations = vibrationSample.split('\n').map((row) => row.split(',').map(Number));
const coord = (x: number, y: number) => [44 + x * 27, 273 - y * 27];

function ProjectionIllustration() {
  return (
    <figure className="overview-figure spectrum-panel">
      <svg viewBox="0 0 330 310" role="img" aria-labelledby="projection-title projection-desc">
        <title id="projection-title">Vibration readings projected onto a principal direction</title>
        <desc id="projection-desc">Eight paired sensor readings sit near a diagonal line. Each reading projects onto that line, giving one score per window.</desc>
        <defs>
          <pattern id="projection-grid" width="27" height="27" patternUnits="userSpaceOnUse" x="44" y="3">
            <path d="M27 0H0V27" fill="none" stroke="var(--border)" />
          </pattern>
        </defs>
        <rect x="44" y="3" width="270" height="270" fill="url(#projection-grid)" />
        <path d="M44 3 V273 H314" fill="none" stroke="var(--secondary)" strokeWidth="1.5" />
        <path d="M44 273 L304 13" fill="none" stroke="var(--data-component)" strokeWidth="2.5" />
        {observations.map(([x, y], index) => {
          const [px, py] = coord(x, y);
          const [qx, qy] = coord((x + y) / 2, (x + y) / 2);
          return <g key={index}>
            <line x1={px} y1={py} x2={qx} y2={qy} stroke="var(--data-reconstruction)" strokeDasharray="3 3" strokeWidth="2" />
            <circle cx={qx} cy={qy} r="3.4" fill="var(--data-component)" />
            <circle cx={px} cy={py} r="4.8" fill="var(--data-original)" />
          </g>;
        })}
        <text x="314" y="296" textAnchor="end">Sensor 1 (mm/s)</text>
        <text x="21" y="12" transform="rotate(-90 21 12)" textAnchor="end">Sensor 2 (mm/s)</text>
      </svg>
      <figcaption><span className="data-key original">Sensor readings</span><span className="data-key component">First principal direction</span></figcaption>
    </figure>
  );
}

export default function LabOverview() {
  return (
    <main className="spectrum-main overview">
      <section className="overview-intro">
        <div>
          <p className="course-line">Linear Algebra · Group 5</p>
          <h1>Eigenvalues and Eigenvectors and Their Applications</h1>
          <p>See how PCA turns correlated measurements into fewer features, then measure what is lost when you reconstruct the data.</p>
          <div className="spectrum-actions">
            <a className="lab-button primary" href="#eigen">Start interactive lab</a>
            <a className="lab-button" href="#application">View AI application</a>
          </div>
          <p className="muted">Seventh semester · Group leader Faizul Hasnain</p>
        </div>
        <ProjectionIllustration />
      </section>
      <section className="overview-objectives" aria-label="Assignment objectives">
        <a className="spectrum-panel" href="#pca"><h3>Extract features</h3><p>Project observations onto principal directions to produce scores.</p></a>
        <a className="spectrum-panel" href="#pca"><h3>Reduce dimensions</h3><p>Choose how many components to keep by comparing their variance.</p></a>
        <a className="spectrum-panel" href="#application"><h3>Measure compression</h3><p>Compare reconstruction error and storage, including the PCA model.</p></a>
      </section>
      <section className="spectrum-panel foundations">
        <h2>From eigenpairs to PCA</h2>
        <div>
          <article><KatexEquation latex={String.raw`Av=\lambda v`} fallback="Av = λv" /><p>An eigenvector stays on its own line under the transformation. Its eigenvalue is the scale factor.</p></article>
          <article><KatexEquation latex={String.raw`\det(A-\lambda I)=0`} fallback="det(A − λI) = 0" /><p>The characteristic equation finds the eigenvalues of a square matrix.</p></article>
          <article><KatexEquation latex={String.raw`C=\frac{X_c^\mathsf{T}X_c}{n-1}`} fallback="C = XcᵀXc / (n − 1)" /><p>The covariance matrix describes how the centered features vary together.</p></article>
        </div>
        <p className="lab-pipeline">Observations → Centering → Covariance → Eigenpairs → Scores → Reconstruction</p>
      </section>
    </main>
  );
}

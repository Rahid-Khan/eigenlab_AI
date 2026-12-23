import { useState } from 'react';
import SpectrumSolver from './components/matrix/SpectrumSolver';
import VibrationLesson from './lessons/VibrationLesson';

export default function App() {
  const [view, setView] = useState<'eigen' | 'pca'>('eigen');
  const [pcaOpened, setPcaOpened] = useState(false);
  const [transfer, setTransfer] = useState<{ text: string; revision: number }>({ text: '', revision: 0 });

  function inspectCovariance(matrix: number[][]) {
    setTransfer(({ revision }) => ({
      text: matrix.map((row) => row.join(', ')).join('\n'),
      revision: revision + 1,
    }));
    setView('eigen');
    window.scrollTo(0, 0);
  }

  return (
    <div className="spectrum-page">
      <header className="spectrum-header">
        <div className="project-title">
          <span aria-hidden="true">λ</span>
          <h1>Eigenvalues and Eigenvectors and Their Applications</h1>
        </div>
        <nav aria-label="Project sections">
          <button aria-current={view === 'eigen' ? 'page' : undefined} onClick={() => setView('eigen')}>
            Matrix solver
          </button>
          <button aria-current={view === 'pca' ? 'page' : undefined} onClick={() => {
            setPcaOpened(true);
            setView('pca');
          }}>
            PCA case study
          </button>
        </nav>
      </header>
      <div hidden={view !== 'eigen'}>
        <SpectrumSolver key={transfer.revision} initialMatrix={transfer.text || undefined} />
      </div>
      {pcaOpened && <div hidden={view !== 'pca'}>
        <VibrationLesson onInspectCovariance={inspectCovariance} />
      </div>}
    </div>
  );
}

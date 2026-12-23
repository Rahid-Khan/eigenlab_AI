import { lazy, Suspense, useEffect, useState } from 'react';

const SpectrumSolver = lazy(() => import('./components/matrix/SpectrumSolver'));
const PcaWorking = lazy(() => import('./lessons/PcaWorking'));
const VibrationLesson = lazy(() => import('./lessons/VibrationLesson'));

const sections = [
  ['eigen', 'Matrix solver'],
  ['pca', 'PCA laboratory'],
  ['application', 'AI application'],
] as const;
type View = (typeof sections)[number][0];

function currentView(): View {
  const hash = window.location.hash.slice(1);
  return sections.find(([name]) => name === hash)?.[0] ?? 'eigen';
}

export default function App() {
  const [view, setView] = useState(currentView);
  const [visited, setVisited] = useState(() => new Set([currentView()]));
  const [transfer, setTransfer] = useState<{ text: string; revision: number }>({ text: '', revision: 0 });
  const [sample, setSample] = useState<{ components?: number; revision: number }>({ revision: 0 });

  useEffect(() => {
    function syncView() {
      const next = currentView();
      setView(next);
      setVisited((previous) => previous.has(next) ? previous : new Set([...previous, next]));
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', syncView);
    return () => window.removeEventListener('hashchange', syncView);
  }, []);

  function inspectCovariance(matrix: number[][]) {
    setTransfer(({ revision }) => ({
      text: matrix.map((row) => row.join(', ')).join('\n'),
      revision: revision + 1,
    }));
    window.location.hash = 'eigen';
  }

  function openVibrationSample(components: number) {
    setSample((previous) => ({ components, revision: previous.revision + 1 }));
    window.location.hash = 'pca';
  }

  return (
    <div className="lab-shell">
      <header className="lab-header">
        <div className="lab-header-inner">
          <a className="lab-brand" href="#eigen" aria-label="EigenLab AI home">
            <img src="/eigenlab.svg" width="40" height="40" alt="" />
            <strong>EigenLab <span>AI</span></strong>
          </a>
          <nav aria-label="Project sections">
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={view === id ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
        </div>
      </header>
      <div className="lab-content">
        <Suspense fallback={<p className="spectrum-main" role="status">Loading workspace…</p>}>
          {visited.has('eigen') && <div hidden={view !== 'eigen'}>
            <SpectrumSolver key={transfer.revision} initialMatrix={transfer.text || undefined} />
          </div>}
          {visited.has('pca') && <main className="spectrum-main" hidden={view !== 'pca'}>
            <h1>PCA laboratory</h1>
            <p>Reduce the number of features and see how well the data reconstructs.</p>
            <PcaWorking key={sample.revision} sampleComponents={sample.components} onInspectCovariance={inspectCovariance} />
          </main>}
          {visited.has('application') && <div hidden={view !== 'application'}>
            <VibrationLesson onOpenSample={openVibrationSample} />
          </div>}
        </Suspense>
      </div>
    </div>
  );
}

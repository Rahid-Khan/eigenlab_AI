import { lazy, Suspense, useEffect, useState } from 'react';

const SpectrumSolver = lazy(() => import('./components/matrix/SpectrumSolver'));
const PcaWorking = lazy(() => import('./lessons/PcaWorking'));
const VibrationLesson = lazy(() => import('./lessons/VibrationLesson'));
const LabOverview = lazy(() => import('./lessons/LabOverview'));
const LabPresentation = lazy(() => import('./lessons/LabPresentation'));

const sections = [
  ['overview', 'Overview'],
  ['eigen', 'Matrix solver'],
  ['pca', 'PCA laboratory'],
  ['application', 'AI application'],
  ['presentation', 'Presentation'],
] as const;
type View = (typeof sections)[number][0];

function currentView(): View {
  const hash = window.location.hash.slice(1);
  return sections.find(([name]) => name === hash)?.[0] ?? 'overview';
}

export default function App() {
  const [view, setView] = useState(currentView);
  const [visited, setVisited] = useState(() => new Set([currentView()]));
  const [theme, setTheme] = useState(() => localStorage.getItem('eigenlab-theme') === 'light' ? 'light' : 'dark');
  const [transfer, setTransfer] = useState<{ text: string; revision: number }>({ text: '', revision: 0 });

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

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('eigenlab-theme', theme);
  }, [theme]);

  function inspectCovariance(matrix: number[][]) {
    setTransfer(({ revision }) => ({
      text: matrix.map((row) => row.join(', ')).join('\n'),
      revision: revision + 1,
    }));
    window.location.hash = 'eigen';
  }

  return (
    <div className="lab-shell">
      <aside className="lab-sidebar">
        <a className="lab-brand" href="#overview">
          <img src="/eigenlab.svg" width="42" height="42" alt="" />
          <div><strong>EigenLab AI</strong><small>Linear Algebra Laboratory</small></div>
        </a>
        <nav aria-label="Project sections">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={view === id ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
        <div className="sidebar-footer">
          <small>Group 5 · Seventh semester</small>
          <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? 'Light theme' : 'Dark theme'}
          </button>
        </div>
      </aside>
      <div className="lab-content">
        <Suspense fallback={<p className="spectrum-main" role="status">Loading workspace…</p>}>
          {view === 'overview' && <LabOverview />}
          {visited.has('eigen') && <div hidden={view !== 'eigen'}>
            <SpectrumSolver key={transfer.revision} initialMatrix={transfer.text || undefined} />
          </div>}
          {visited.has('pca') && <main className="spectrum-main" hidden={view !== 'pca'}>
            <h2>PCA laboratory</h2>
            <p>Project observations onto the leading eigenvectors. Compare what you retain, what you store, and what you can reconstruct.</p>
            <PcaWorking onInspectCovariance={inspectCovariance} />
          </main>}
          {view === 'application' && <VibrationLesson />}
          {view === 'presentation' && <LabPresentation />}
        </Suspense>
      </div>
    </div>
  );
}

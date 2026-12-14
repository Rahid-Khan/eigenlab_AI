import { useEffect, useRef } from 'react';

export default function PlotlyChart({ title, data, layout = {} }: {
  title: string; data: any[]; layout?: Record<string, unknown>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    import('plotly.js-dist-min').then((module) => {
      if (cancelled || !ref.current) return;
      const Plotly = (module as any).default || module;
      Plotly.newPlot(ref.current, data, {
        title: { text: title, font: { color: '#f2f6f5' } },
        paper_bgcolor: '#0a2236', plot_bgcolor: '#0a2236',
        font: { color: '#f2f6f5' }, margin: { t: 55, l: 55, r: 25, b: 50 },
        ...layout,
      }, { responsive: true, displaylogo: false });
    });
    return () => { cancelled = true; };
  }, [title, JSON.stringify(data), JSON.stringify(layout)]);
  return <section className="card chart-card"><div ref={ref} aria-label={title} /></section>;
}

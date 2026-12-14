import katex from 'katex';
import { useMemo } from 'react';

export default function KatexEquation({ latex, fallback }: { latex?: string | null; fallback: string }) {
  const html = useMemo(() => {
    if (!latex) return '';
    try { return katex.renderToString(latex, { throwOnError: false, displayMode: true }); }
    catch { return ''; }
  }, [latex]);
  if (!html) return <p className="equation">{fallback}</p>;
  return <div className="equation" dangerouslySetInnerHTML={{ __html: html }} />;
}

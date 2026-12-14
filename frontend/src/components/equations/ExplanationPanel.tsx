import { useCallback, useEffect, useState } from 'react';
import KatexEquation from './KatexEquation';

export default function ExplanationPanel({ recordId }: { recordId?: string }) {
  const [level, setLevel] = useState('academic');
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!recordId) return;
    const response = await fetch(`/api/calculations/${recordId}/explanation?level=${level}`);
    if (response.ok) setData(await response.json());
  }, [recordId, level]);
  useEffect(() => { void load(); }, [load]);
  if (!recordId) return null;
  return (
    <section className="card">
      <h3>Step-by-step explanation engine</h3>
      <div className="button-row" role="group" aria-label="Explanation level">
        {['beginner', 'academic', 'expert'].map((value) => (
          <button key={value} className={level === value ? 'primary' : ''}
            onClick={() => setLevel(value)}>
            {value[0].toUpperCase() + value.slice(1)}
          </button>
        ))}
      </div>
      <p className="muted">Deterministic explanations from the actual calculation record.
        No external language model required.</p>
      {data?.steps.map((step: any) => (
        <article key={step.step_number} className="card">
          <h4>Step {step.step_number} — {step.title}</h4>
          {step.latex && <KatexEquation latex={step.latex} fallback={step.formula} />}
          <p>{step.explanation}</p>
          <ul>
            <li><strong>What:</strong> {step.what}</li>
            <li><strong>Why:</strong> {step.why}</li>
            <li><strong>Substitution:</strong> {step.substitution}</li>
            <li><strong>Intermediate result:</strong> {step.intermediate_result}</li>
            <li><strong>Meaning:</strong> {step.meaning}</li>
            <li><strong>Next:</strong> {step.next}</li>
          </ul>
        </article>
      ))}
    </section>
  );
}

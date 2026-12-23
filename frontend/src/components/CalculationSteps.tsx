import { useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import './calculation-steps.css';

export default function CalculationSteps({ steps, activeStep, onStepChange }: {
  steps: { title: string; shortTitle: string; content: ReactNode }[];
  activeStep?: number;
  onStepChange?: (step: number) => void;
}) {
  const [current, setCurrent] = useState(0);
  const index = Math.min(activeStep ?? current, steps.length - 1);
  const heading = useRef<HTMLHeadingElement>(null);
  const panelId = useId();
  const step = steps[index];

  function move(next: number, focus = false) {
    if (onStepChange) onStepChange(next);
    else setCurrent(next);
    if (focus) heading.current?.focus({ preventScroll: true });
  }

  return (
    <div className="calculation-steps">
      <ol className="calculation-step-list" aria-label="Calculation steps">
        {steps.map(({ shortTitle }, i) => (
          <li key={shortTitle}>
            <button type="button" onClick={() => move(i)} aria-current={i === index ? 'step' : undefined}
              aria-label={`${i + 1}. ${steps[i].title}`} aria-controls={panelId}>
              <span aria-hidden="true">{i + 1}</span>{shortTitle}
            </button>
          </li>
        ))}
      </ol>
      <section className="calculation-step-content" id={panelId} aria-labelledby={panelId + '-heading'}>
        <p className="step-count">Step {index + 1} of {steps.length}</p>
        <h4 id={panelId + '-heading'} ref={heading} tabIndex={-1}>{step.title}</h4>
        <div key={step.title}>{step.content}</div>
        <div className="calculation-step-controls">
          <button type="button" onClick={() => move(index - 1, true)} disabled={index === 0}>Previous step</button>
          <button type="button" onClick={() => move(index + 1, true)} disabled={index === steps.length - 1}>Next step</button>
        </div>
      </section>
    </div>
  );
}

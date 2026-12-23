import { useCallback, useEffect, useRef, useState } from 'react';
import KatexEquation from '../equations/KatexEquation';

export interface AnimationStep {
  title: string;
  formula?: string;
  explanation: string;
  highlightCells?: [number, number][];
}

type AnimationState = 'Ready' | 'Playing' | 'Paused' | 'NextStep' | 'Completed' | 'Replay' | 'Reset';
const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 3];

/**
 * Centralized animation controller synchronizing formulas, graph progress,
 * highlighted matrix cells and explanations from one step sequence.
 * One timer only; cleaned up on pause/unmount; pauses when page hidden.
 */
export default function AnimationController({ title, steps, matrix }: {
  title: string; steps: AnimationStep[]; matrix?: number[][];
}) {
  const [state, setState] = useState<AnimationState>('Ready');
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [continuous, setContinuous] = useState(false);
  const [delaySeconds, setDelaySeconds] = useState(3);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const timerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLElement>(null);
  const wasPlayingRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const advance = useCallback(() => {
    setIndex((current) => {
      if (current >= steps.length - 1) {
        setState('Completed');
        return current;
      }
      setState('NextStep');
      return current + 1;
    });
  }, [steps.length]);

  // Single scheduling effect: no duplicate timers, no leaks.
  useEffect(() => {
    clearTimer();
    if (state !== 'Playing' && state !== 'NextStep' && state !== 'Replay') return;
    if (reducedMotion) return; // manual stepping only
    const wait = 2200 / speed;
    timerRef.current = window.setTimeout(() => {
      if (index >= steps.length - 1) {
        if (continuous) {
          timerRef.current = window.setTimeout(() => {
            setIndex(0); setState('Replay');
          }, delaySeconds * 1000);
          setState('Completed');
        } else {
          setState('Completed');
        }
      } else {
        advance();
        setState('Playing');
      }
    }, wait);
    return clearTimer;
  }, [state, index, speed, continuous, delaySeconds, reducedMotion, steps.length, advance, clearTimer]);

  // Pause background rendering when page hidden; resume correctly.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        wasPlayingRef.current = state === 'Playing' || state === 'NextStep';
        if (wasPlayingRef.current) { clearTimer(); setState('Paused'); }
      } else if (wasPlayingRef.current) {
        wasPlayingRef.current = false;
        setState('Playing');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [state, clearTimer]);

  useEffect(() => clearTimer, [clearTimer]); // unmount cleanup

  if (!steps.length) return null;
  const step = steps[Math.min(index, steps.length - 1)];
  const highlighted = new Set((step.highlightCells || []).map(([r, c]) => `${r}-${c}`));

  return (
    <section className="card animation-controller" ref={containerRef} aria-label={title}>
      <h3>{title}</h3>
      <p className="muted">State: <strong>{state}</strong> · Step {index + 1} of {steps.length}</p>
      <div className="animation-progress" role="progressbar"
        aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={steps.length}>
        <div style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
      </div>
      <h4>{step.title}</h4>
      {step.formula && <KatexEquation latex={step.formula} fallback={step.title} />}
      <p>{step.explanation}</p>
      {matrix && (
        <div className="string-matrix" aria-label="Highlighted matrix cells">
          <table><tbody>
            {matrix.map((row, i) => (
              <tr key={i}>{row.map((value, j) => (
                <td key={j} className={highlighted.has(`${i}-${j}`) ? 'cell-highlight' : ''}>
                  {Number(value.toPrecision(5))}
                </td>
              ))}</tr>
            ))}
          </tbody></table>
        </div>
      )}
      <div className="button-row">
        <button onClick={() => { if (index >= steps.length - 1) setIndex(0); setState('Playing'); }}>Play</button>
        <button onClick={() => { clearTimer(); setState('Paused'); }}>Pause</button>
        <button onClick={() => { clearTimer(); setState('Paused'); setIndex((v) => Math.max(0, v - 1)); }}>Previous step</button>
        <button onClick={() => { clearTimer(); setState('NextStep'); advance(); }}>Next step</button>
        <button onClick={() => { clearTimer(); setIndex(0); setState('Reset'); }}>Restart</button>
        <button onClick={() => { clearTimer(); setIndex(0); setState('Replay'); }}>Replay</button>
        <button onClick={() => containerRef.current?.requestFullscreen?.()}>Fullscreen</button>
      </div>
      <div className="button-row">
        <label className="field">Playback speed
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            {SPEEDS.map((value) => <option key={value} value={value}>{value}x</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={continuous} onChange={(e) => setContinuous(e.target.checked)} />
          Continuous demonstration
        </label>
        <label className="field">Restart delay (seconds)
          <input type="number" min={0} max={30} value={delaySeconds}
            onChange={(e) => setDelaySeconds(Number(e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
          Reduced motion
        </label>
      </div>
      {reducedMotion && <p className="muted">Reduced motion is on: use Previous/Next step manually.</p>}
    </section>
  );
}

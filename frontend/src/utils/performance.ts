/** Phase 17 performance and reliability utilities. */

/** Debounce: run fn only after calls stop for `wait` ms. */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait = 400) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => { if (timer) clearTimeout(timer); };
  return debounced;
}

/** Prevent stale API responses: only the latest request id may commit. */
export class LatestRequest {
  private current = 0;
  next() { this.current += 1; return this.current; }
  isCurrent(id: number) { return id === this.current; }
  invalidate() { this.current += 1; }
}

/** Downsample for display only; calculations always use full data. */
export function downsample<T>(items: T[], maxPoints = 500): T[] {
  if (items.length <= maxPoints) return items;
  const step = items.length / maxPoints;
  return Array.from({ length: maxPoints }, (_, i) => items[Math.floor(i * step)]);
}

/** Large dataset preview: first rows plus shape summary. */
export function previewRows<T>(rows: T[], limit = 20) {
  return { rows: rows.slice(0, limit), total: rows.length, truncated: rows.length > limit };
}

/** Local calculation history (browser only, capped, memory cleanup). */
export function saveLocalHistory(entry: unknown, cap = 50) {
  try {
    const existing = JSON.parse(localStorage.getItem('eigenlab-history') || '[]');
    const next = [entry, ...existing].slice(0, cap);
    localStorage.setItem('eigenlab-history', JSON.stringify(next));
    return next;
  } catch { return []; }
}

/** Controlled animation frame rate: returns true when a frame may render. */
export function frameLimiter(fps = 30) {
  let last = 0;
  const interval = 1000 / fps;
  return (now: number) => {
    if (now - last >= interval) { last = now; return true; }
    return false;
  };
}

/** Offline example access: cache examples for classroom use without internet. */
export async function loadExamplesOffline() {
  try {
    const response = await fetch('/api/datasets');
    const data = await response.json();
    localStorage.setItem('eigenlab-examples-cache', JSON.stringify(data));
    return { data, offline: false };
  } catch {
    const cached = localStorage.getItem('eigenlab-examples-cache');
    return { data: cached ? JSON.parse(cached) : { datasets: [] }, offline: true };
  }
}

export async function postJson<T = any>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    const validation = Array.isArray(detail)
      ? detail.map(({ loc, msg }) => `${loc.at(-1)} · ${msg}`).join('\n')
      : null;
    throw new Error(typeof detail === 'string' ? detail : validation || `Calculation service returned HTTP ${response.status}. Please retry.`);
  }
  if (data === null) throw new Error('The calculation service returned an unreadable response. Please retry.');
  return data;
}

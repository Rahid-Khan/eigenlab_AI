import { useMemo, useState } from 'react';

const MAX_GRID_ORDER = 20;

function editableGrid(text: string): string[][] | null {
  let cleaned = text.replace(/^[ \r\n]+|[ \r\n]+$/g, '');
  if (!cleaned) return [['']];
  // Leave quoted data in the text editor so the backend can parse it verbatim.
  if (cleaned.includes('"')) return null;
  if (/^\[\s*\[/.test(cleaned) && /\]\s*\]$/.test(cleaned)) {
    cleaned = cleaned.slice(1, -1).trim().slice(1, -1).replace(/\]\s*,?\s*\[/g, '\n');
  } else if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
    cleaned = cleaned.slice(1, -1);
  }
  const rows = cleaned.split(/[;\n]/).filter((row) => row.trim());
  if (!rows.length || rows.length > MAX_GRID_ORDER) return null;
  const cells = rows.map((row) => row.replace(/^[ \r]+|[ \r]+$/g, '')
    .split(row.includes(',') ? ',' : row.includes('\t') ? '\t' : /\s+/)
    .map((cell) => cell.trim()));
  return cells.every((row) => row.length === cells.length) ? cells : null;
}

const toText = (grid: string[][]) => grid.map((row) => row.join(', ')).join('\n');

export default function MatrixEditor({ value, onChange, initialValue, samples }: {
  value: string;
  onChange: (value: string) => void;
  initialValue: string;
  samples: Record<string, string>;
}) {
  const grid = useMemo(() => editableGrid(value), [value]);
  const [pasteOpen, setPasteOpen] = useState(false);

  function resize(order: number, clear = false) {
    const blanks = Array.from({ length: order }, (_, row) =>
      Array.from({ length: order }, (_, column) => clear ? '' : grid?.[row]?.[column] ?? '0'));
    onChange(toText(blanks));
  }

  function editCell(row: number, column: number, value: string) {
    if (!grid) return;
    onChange(toText(grid.map((line, i) => i === row
      ? line.map((cell, j) => j === column ? value : cell)
      : line)));
  }

  return (
    <>
      <h3>Matrix A</h3>
      <div className="eigen-editor-controls">
        <label>
          Matrix order
          <select value={grid?.length ?? ''} onChange={(event) => resize(Number(event.target.value))}>
            <option value="" disabled>Text input</option>
            {Array.from({ length: MAX_GRID_ORDER }, (_, index) => (
              <option value={index + 1} key={index}>{index + 1} × {index + 1}</option>
            ))}
          </select>
        </label>
        <label>
          Example
          <select
            aria-label="Load an example"
            value={Object.keys(samples).find((name) => samples[name] === value) ?? ''}
            onChange={(event) => onChange(samples[event.target.value])}
          >
            <option value="" disabled>Choose an example</option>
            {Object.keys(samples).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      {grid && (
        <div className="eigen-grid-scroll" aria-label="Editable matrix A">
          <table className="eigen-grid">
            <caption className="eigen-visually-hidden">{grid.length} by {grid.length} matrix A</caption>
            <tbody>
              {grid.map((line, row) => (
                <tr key={row}>
                  {line.map((cell, column) => (
                    <td key={column}>
                      <input
                        aria-label={'Row ' + (row + 1) + ' column ' + (column + 1)}
                        value={cell}
                        spellCheck={false}
                        onChange={(event) => editCell(row, column, event.target.value)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <details className="eigen-paste" open={pasteOpen || !grid} onToggle={(event) => setPasteOpen(event.currentTarget.open)}>
        <summary>Paste or edit as text</summary>
        <label className="eigen-visually-hidden" htmlFor="spectrum-matrix">Square matrix</label>
        <p id="spectrum-format" className="muted">
          Enter one row per line. Use commas, spaces, or tabs between entries. Fractions such as 1/2 and complex values such as 2+3i are supported.
        </p>
        <textarea
          id="spectrum-matrix"
          aria-describedby="spectrum-format"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={5}
          spellCheck={false}
        />
      </details>
      <div className="spectrum-actions eigen-edit-actions">
        <button type="button" disabled={!value} onClick={() => grid && grid.length > 1 ? resize(grid.length, true) : onChange('')}>
          Clear matrix
        </button>
        <button type="button" disabled={value === initialValue} onClick={() => onChange(initialValue)}>
          Reset matrix
        </button>
      </div>
    </>
  );
}

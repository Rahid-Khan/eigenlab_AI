import { useMemo, useState } from 'react';
import type { ClipboardEvent } from 'react';

const MAX_GRID_ORDER = 20;

function editableGrid(text: string): string[][] {
  let cleaned = text.replace(/^[ \r\n]+|[ \r\n]+$/g, '');
  if (!cleaned) return [['']];
  if (/^\[\s*\[/.test(cleaned) && /\]\s*\]$/.test(cleaned)) {
    cleaned = cleaned.slice(1, -1).trim().slice(1, -1).replace(/\]\s*,?\s*\[/g, '\n');
  } else if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
    cleaned = cleaned.slice(1, -1);
  }
  const rows = cleaned.split(/[;\n]/).filter((row) => row.trim());
  if (!rows.length) return [['']];
  const cells = rows.map((row) => row.replace(/^[ \r]+|[ \r]+$/g, '')
    .split(row.includes(',') ? ',' : row.includes('\t') ? '\t' : /\s+/)
    .map((cell) => cell.trim()));
  return cells;
}

const toText = (grid: string[][]) => grid.map((row) => row.join(', ')).join('\n');

export default function MatrixEditor({ value, onChange, initialValue }: {
  value: string;
  onChange: (value: string) => void;
  initialValue: string;
}) {
  const grid = useMemo(() => editableGrid(value), [value]);
  const [rowPage, setRowPage] = useState(0);
  const [columnPage, setColumnPage] = useState(0);
  const width = grid.reduce((max, row) => Math.max(max, row.length), 1);
  const firstRow = Math.min(rowPage, Math.ceil(grid.length / MAX_GRID_ORDER) - 1) * MAX_GRID_ORDER;
  const firstColumn = Math.min(columnPage, Math.ceil(width / MAX_GRID_ORDER) - 1) * MAX_GRID_ORDER;

  function resize(order: number, clear = false) {
    const blanks = Array.from({ length: order }, (_, row) =>
      Array.from({ length: order }, (_, column) => clear ? '' : grid[row]?.[column] ?? '0'));
    onChange(toText(blanks));
  }

  function editCell(row: number, column: number, value: string) {
    onChange(toText(grid.map((line, i) => i === row
      ? line.map((cell, j) => j === column ? value : cell)
      : line)));
  }

  function pasteMatrix(event: ClipboardEvent<HTMLDivElement>) {
    const text = event.clipboardData.getData('text/plain').replace(/^[ \r\n]+|[ \r\n]+$/g, '');
    if (!/[,;\t\r\n]/.test(text) && !text.startsWith('[')) return;
    event.preventDefault();
    setRowPage(0);
    setColumnPage(0);
    onChange(text);
  }

  return (
    <>
      <h3>Matrix A</h3>
      <div className="eigen-editor-controls">
        <label>
          Matrix order
          <select value={grid.length} onChange={(event) => resize(Number(event.target.value))}>
            {Array.from({ length: MAX_GRID_ORDER }, (_, index) => (
              <option value={index + 1} key={index}>{index + 1} × {index + 1}</option>
            ))}
            {grid.length > MAX_GRID_ORDER && <option value={grid.length}>{grid.length} × {grid.length}</option>}
          </select>
        </label>
      </div>
        <div className="eigen-grid-scroll" aria-label="Editable matrix A" onPaste={pasteMatrix}>
          <table className="eigen-grid">
            <caption className="eigen-visually-hidden">{grid.length} by {width} matrix A</caption>
            <tbody>
              {grid.slice(firstRow, firstRow + MAX_GRID_ORDER).map((line, row) => (
                <tr key={row}>
                  {line.slice(firstColumn, firstColumn + MAX_GRID_ORDER).map((cell, column) => (
                    <td key={column}>
                      <input
                        aria-label={'Row ' + (firstRow + row + 1) + ' column ' + (firstColumn + column + 1)}
                        value={cell}
                        spellCheck={false}
                        onChange={(event) => editCell(firstRow + row, firstColumn + column, event.target.value)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      {grid.length > MAX_GRID_ORDER && <div className="spectrum-actions eigen-grid-pages">
        <span>Rows {firstRow + 1}–{Math.min(firstRow + MAX_GRID_ORDER, grid.length)} of {grid.length}</span>
        <button type="button" disabled={!firstRow} onClick={() => setRowPage(firstRow / MAX_GRID_ORDER - 1)}>Previous rows</button>
        <button type="button" disabled={firstRow + MAX_GRID_ORDER >= grid.length} onClick={() => setRowPage(firstRow / MAX_GRID_ORDER + 1)}>Next rows</button>
      </div>}
      {width > MAX_GRID_ORDER && <div className="spectrum-actions eigen-grid-pages">
        <span>Columns {firstColumn + 1}–{Math.min(firstColumn + MAX_GRID_ORDER, width)} of {width}</span>
        <button type="button" disabled={!firstColumn} onClick={() => setColumnPage(firstColumn / MAX_GRID_ORDER - 1)}>Previous columns</button>
        <button type="button" disabled={firstColumn + MAX_GRID_ORDER >= width} onClick={() => setColumnPage(firstColumn / MAX_GRID_ORDER + 1)}>Next columns</button>
      </div>}
      <div className="spectrum-actions eigen-edit-actions">
        <button type="button" disabled={!value} onClick={() => grid.length > 1 ? resize(grid.length, true) : onChange('')}>
          Clear matrix
        </button>
        <button type="button" disabled={value === initialValue} onClick={() => onChange(initialValue)}>
          Reset matrix
        </button>
      </div>
    </>
  );
}

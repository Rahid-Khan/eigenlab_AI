import { useEffect, useMemo, useRef, useState } from 'react';
import { postJson } from '../../services/api';

export function parseGrid(text: string): string[][] {
  let cleaned = text.trim();
  if (cleaned.startsWith('[[') && cleaned.endsWith(']]')) {
    cleaned = cleaned.slice(2, -2).replace(/\]\s*,\s*\[/g, '\n');
  } else if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
    cleaned = cleaned.slice(1, -1);
  }
  return cleaned
    .split('\n')
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => row.split(/[,;\t]/.test(row) ? /[,;\t]/ : /\s+/).map((cell) => cell.trim()));
}

const CELL_PATTERN =
  /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?(\/\d+)?$|^(sqrt\([^()]+\)|pi|e|tau|i|\d+(\.\d*)?[ij]|[+-]?\d+(\.\d*)?[+-]\d+(\.\d*)?[ij]|\([^()]+\)([+\-*/]\d+(\.\d*)?)?)$/i;

export function isValidCell(cell: string): boolean {
  return CELL_PATTERN.test(cell.trim());
}

function gridToText(grid: string[][]): string {
  return grid.map((row) => row.join(', ')).join('\n');
}

export default function MatrixEditor({
  label,
  value,
  onChange,
  samples,
  showProperties = false,
  square = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  samples: Record<string, string>;
  showProperties?: boolean;
  square?: boolean;
}) {
  const grid = useMemo(() => {
    const parsed = parseGrid(value);
    return parsed.length ? parsed : [['0']];
  }, [value]);
  const rows = grid.length;
  const cols = Math.max(...grid.map((row) => row.length), 1);
  const [history, setHistory] = useState<string[]>([value]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [properties, setProperties] = useState<any>(null);
  const [propertyError, setPropertyError] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);

  const commit = (next: string) => {
    if (next === value) return;
    const trimmed = history.slice(0, historyIndex + 1);
    trimmed.push(next);
    setHistory(trimmed.slice(-50));
    setHistoryIndex(Math.min(trimmed.length - 1, 49));
    onChange(next);
  };
  const undo = () => {
    if (historyIndex <= 0) return;
    const next = historyIndex - 1;
    setHistoryIndex(next);
    onChange(history[next]);
  };
  const redo = () => {
    if (historyIndex >= history.length - 1) return;
    const next = historyIndex + 1;
    setHistoryIndex(next);
    onChange(history[next]);
  };

  useEffect(() => {
    if (!showProperties) return;
    const timer = setTimeout(async () => {
      try {
        const data = await postJson('/api/matrix/properties', { text: value });
        setProperties(data);
        setPropertyError('');
      } catch (error) {
        setProperties(null);
        setPropertyError(error instanceof Error ? error.message : 'Invalid matrix.');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [value, showProperties]);

  const normalized = () => grid.map((row) => Array.from({ length: cols }, (_, j) => row[j] ?? '0'));
  const updateCell = (row: number, col: number, next: string) => {
    const copy = normalized();
    copy[row][col] = next;
    commit(gridToText(copy));
  };
  const resize = (nextRows: number, nextCols: number) => {
    const r = Math.min(20, Math.max(1, nextRows || 1));
    const c = Math.min(20, Math.max(1, nextCols || 1));
    commit(
      gridToText(Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => grid[i]?.[j] ?? '0'))),
    );
  };
  const generate = (kind: string) => {
    const n = Math.max(rows, cols);
    const rand = () => String(Math.floor(Math.random() * 11) - 5);
    let next: string[][];
    if (kind === 'random') next = Array.from({ length: rows }, () => Array.from({ length: cols }, rand));
    else if (kind === 'identity')
      next = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? '1' : '0')));
    else if (kind === 'zero') next = Array.from({ length: rows }, () => Array(cols).fill('0'));
    else if (kind === 'diagonal')
      next = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => (i === j ? String(i + 2) : '0')),
      );
    else if (kind === 'triangular')
      next = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j >= i ? rand() : '0')));
    else if (kind === 'singular') {
      const base = Array.from({ length: n }, rand);
      next = Array.from({ length: n }, (_, i) => base.map((v) => String(Number(v) * (i + 1))));
    } else {
      // symmetric
      next = Array.from({ length: n }, () => Array(n).fill('0'));
      for (let i = 0; i < n; i++)
        for (let j = i; j < n; j++) {
          const v = rand();
          next[i][j] = v;
          next[j][i] = v;
        }
    }
    commit(gridToText(next));
  };
  const invalidCells = grid.flatMap((row, i) =>
    row.map((cell, j) => (isValidCell(cell) ? null : `R${i + 1}C${j + 1}`)).filter(Boolean),
  );

  const onCellKey = (event: React.KeyboardEvent, row: number, col: number) => {
    const moves: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      Enter: [1, 0],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const target = gridRef.current?.querySelector<HTMLInputElement>(
      `[data-cell="${row + move[0]}-${col + move[1]}"]`,
    );
    target?.focus();
    target?.select();
  };

  return (
    <section className="card">
      <div className="card-head">
        <h3>{label}</h3>
        <select
          aria-label={`${label} sample`}
          value={Object.keys(samples).find((key) => samples[key] === value) ?? ''}
          onChange={(event) => commit(samples[event.target.value])}
        >
          <option value="" disabled>
            Custom input
          </option>
          {Object.keys(samples).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="grid-controls">
        {square ? (
          <label>
            Matrix order{' '}
            <select
              value={rows === cols ? rows : ''}
              onChange={(event) => {
                const order = Number(event.target.value);
                resize(order, order);
              }}
            >
              {rows !== cols && (
                <option value="" disabled>
                  Select a square size
                </option>
              )}
              {rows === cols && rows > 20 && (
                <option value={rows}>
                  {rows} × {rows}
                </option>
              )}
              {Array.from({ length: 20 }, (_, i) => i + 1).map((order) => (
                <option key={order} value={order}>
                  {order} × {order}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <label>
              Rows{' '}
              <input
                type="number"
                min={1}
                max={20}
                value={rows}
                onChange={(e) => resize(Number(e.target.value), cols)}
              />
            </label>
            <label>
              Columns{' '}
              <input
                type="number"
                min={1}
                max={20}
                value={cols}
                onChange={(e) => resize(rows, Number(e.target.value))}
              />
            </label>
          </>
        )}
      </div>
      <div className="matrix-grid" role="grid" aria-label={label} ref={gridRef}>
        {normalized().map((row, i) => (
          <div className="matrix-row" key={i}>
            {row.map((cell, j) => (
              <input
                key={j}
                value={cell}
                data-cell={`${i}-${j}`}
                className={cell && !isValidCell(cell) ? 'invalid-cell' : ''}
                aria-label={`Row ${i + 1} column ${j + 1}`}
                aria-invalid={Boolean(cell && !isValidCell(cell))}
                onKeyDown={(e) => onCellKey(e, i, j)}
                onChange={(e) => updateCell(i, j, e.target.value)}
              />
            ))}
          </div>
        ))}
      </div>
      {invalidCells.length > 0 && (
        <p className="error">
          Check cell(s): {invalidCells.join(', ')}. Use a number, fraction, sqrt(2), pi, 2+3i or (3+5)/2.
        </p>
      )}
      <details>
        <summary>Edit or generate</summary>
        <div className="button-row" aria-label="Matrix editor actions">
          {!square && (
            <>
              <button onClick={() => resize(rows + 1, cols)}>Add row</button>
              <button onClick={() => resize(rows, cols + 1)}>Add column</button>
              <button onClick={() => resize(rows - 1, cols)} disabled={rows <= 1}>
                Delete row
              </button>
              <button onClick={() => resize(rows, cols - 1)} disabled={cols <= 1}>
                Delete column
              </button>
            </>
          )}
          <button onClick={() => commit(gridToText(Array.from({ length: rows }, () => Array(cols).fill(''))))}>
            Clear
          </button>
          <button onClick={() => commit(samples[Object.keys(samples)[0]])}>Reset</button>
          <button onClick={undo} disabled={historyIndex <= 0}>
            Undo
          </button>
          <button onClick={redo} disabled={historyIndex >= history.length - 1}>
            Redo
          </button>
          <button onClick={() => navigator.clipboard?.writeText(value)}>Copy matrix</button>
          <button
            onClick={() => {
              const url = URL.createObjectURL(new Blob([value], { type: 'text/csv' }));
              const a = document.createElement('a');
              a.href = url;
              a.download = 'matrix.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export matrix
          </button>
        </div>
        <div className="button-row" aria-label="Generate matrix">
          {['random', 'identity', 'symmetric', 'diagonal', 'triangular', 'singular', 'zero'].map((kind) => (
            <button key={kind} onClick={() => generate(kind)}>
              Generate {kind}
            </button>
          ))}
        </div>
      </details>
      <details>
        <summary>Paste or import</summary>
        <label className="field">
          Paste one row per line
          <textarea
            value={value}
            rows={6}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData('text');
              if (pasted.includes('\t')) {
                e.preventDefault();
                commit(
                  pasted
                    .split('\n')
                    .map((row) => row.split('\t').join(', '))
                    .join('\n'),
                );
              }
            }}
            onChange={(e) => commit(e.target.value)}
          />
        </label>
        <label className="field">
          Import CSV or Excel (.csv, .xlsx, .xls)
          <input
            type="file"
            accept=".csv,.txt,.xlsx,.xls"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (/\.xlsx?$/i.test(file.name)) {
                const XLSX = await import('xlsx');
                const workbook = XLSX.read(await file.arrayBuffer());
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                const rowsData = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];
                commit(
                  rowsData
                    .filter((row) => row.length)
                    .map((row) => row.join(', '))
                    .join('\n'),
                );
              } else {
                commit(await file.text());
              }
            }}
          />
        </label>
      </details>
      {showProperties && (
        <details>
          <summary>Matrix properties</summary>{' '}
          {showProperties && (
            <div aria-live="polite">
              {properties ? (
                <div className="button-row">
                  {properties.properties.map((property: string) => (
                    <span key={property} className="property-chip">
                      {property}
                    </span>
                  ))}
                  <span className="muted">
                    {properties.rows}×{properties.columns}, rank {properties.rank}, tolerance rtol=
                    {properties.tolerance.rtol}, atol={properties.tolerance.atol}
                  </span>
                </div>
              ) : (
                <p className="muted">{propertyError || 'Identifying properties…'}</p>
              )}
            </div>
          )}
        </details>
      )}{' '}
    </section>
  );
}

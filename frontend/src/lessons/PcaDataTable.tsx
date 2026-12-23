import { useState } from 'react';

const rowPageSize = 10;
const columnPageSize = 6;

export default function PcaDataTable({ rows, names, onChange, onRename }: {
  rows: string[][];
  names: string[];
  onChange: (row: number, column: number, value: string) => void;
  onRename: (column: number, value: string) => void;
}) {
  const [rowPage, setRowPage] = useState(0);
  const [columnPage, setColumnPage] = useState(0);
  const firstRow = Math.min(rowPage, Math.ceil(rows.length / rowPageSize) - 1) * rowPageSize;
  const firstColumn = Math.min(columnPage, Math.ceil(names.length / columnPageSize) - 1) * columnPageSize;
  const visibleNames = names.slice(firstColumn, firstColumn + columnPageSize);

  return <>
    <div className="table-wrap pca-data-table">
      <table aria-label="Editable observations">
        <thead>
          <tr>
            <th scope="col">Row</th>
            {visibleNames.map((name, index) => (
              <th key={index} scope="col">
                <input aria-label={'Feature ' + (firstColumn + index + 1) + ' name'} value={name}
                  maxLength={64} onChange={(event) => onRename(firstColumn + index, event.target.value)} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(firstRow, firstRow + rowPageSize).map((row, rowIndex) => (
            <tr key={rowIndex}>
              <th scope="row">{firstRow + rowIndex + 1}</th>
              {visibleNames.map((name, index) => (
                <td key={index}>
                  <input aria-label={'Observation ' + (firstRow + rowIndex + 1) + ', ' + name}
                    value={row[firstColumn + index] ?? ''} spellCheck={false}
                    onChange={(event) => onChange(firstRow + rowIndex, firstColumn + index, event.target.value)} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {rows.length > rowPageSize && (
      <div className="pca-table-pagination">
        <span>Rows {firstRow + 1}–{Math.min(firstRow + rowPageSize, rows.length)} of {rows.length}</span>
        <button type="button" disabled={!firstRow} onClick={() => setRowPage(firstRow / rowPageSize - 1)}>Previous rows</button>
        <button type="button" disabled={firstRow + rowPageSize >= rows.length} onClick={() => setRowPage(firstRow / rowPageSize + 1)}>Next rows</button>
      </div>
    )}
    {names.length > columnPageSize && (
      <div className="pca-table-pagination">
        <span>Features {firstColumn + 1}–{Math.min(firstColumn + columnPageSize, names.length)} of {names.length}</span>
        <button type="button" disabled={!firstColumn} onClick={() => setColumnPage(firstColumn / columnPageSize - 1)}>Previous features</button>
        <button type="button" disabled={firstColumn + columnPageSize >= names.length} onClick={() => setColumnPage(firstColumn / columnPageSize + 1)}>Next features</button>
      </div>
    )}
  </>;
}

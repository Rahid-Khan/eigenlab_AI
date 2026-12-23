export default function WorkingMatrix({ label, rows }: { label: string; rows: (string | number)[][] }) {
  return (
    <div className="table-wrap working-matrix">
      <table>
        <caption>{label}</caption>
        <tbody>
          {rows.map((line, i) => (
            <tr key={i}>{line.map((cell, j) => <td key={j}>
              {typeof cell === 'number' ? Number(cell.toPrecision(8)).toString() : cell}
            </td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

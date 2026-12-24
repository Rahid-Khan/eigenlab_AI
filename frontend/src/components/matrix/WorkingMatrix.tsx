// Display-only formatting: full precision stays in the calculation,
// the student sees clean, standard notation.
export function cleanCell(cell: string | number): string {
  if (typeof cell === 'number') return Number(cell.toPrecision(7)).toString().replace('-', '−');
  let s = cell.trim();
  if (/^\(?-?0(\.0+)?i\)?$/.test(s)) return '0';
  // (a+bi) / (a-bi) complex entries -> a + bi, dropping zero imaginary part
  const cx = s.match(/^\((-?[\d.eE+-]+?)([+-])([\d.eE+-]+)i\)$/);
  if (cx) {
    const re = Number(Number(cx[1]).toPrecision(7));
    const im = Number(cx[3]);
    if (!im) return String(re).replace('-', '−');
    const imText = Number(Math.abs(im).toPrecision(7)).toString();
    return `${String(re).replace('-', '−')} ${cx[2] === '-' ? '−' : '+'} ${imText}i`;
  }
  // plain long decimals -> readable precision
  if (/^-?\d+\.\d{7,}$/.test(s)) return Number(Number(s).toPrecision(7)).toString().replace('-', '−');
  // symbolic entries: λ**2 -> λ², 9*λ -> 9λ, sqrt(3) -> √3, hyphen -> minus
  s = s.replace(/sqrt\(([^)]+)\)/g, '√$1')
       .replace(/λ\*\*2/g, 'λ²').replace(/λ\*\*3/g, 'λ³')
       .replace(/(\d)\*λ/g, '$1λ').replace(/\*/g, '·')
       .replace(/ - /g, ' − ').replace(/^-/, '−');
  return s;
}

export default function WorkingMatrix({ label, rows }: { label: string; rows: (string | number)[][] }) {
  return (
    <div className="table-wrap working-matrix">
      <table>
        <caption>{label}</caption>
        <tbody>
          {rows.map((line, i) => (
            <tr key={i}>{line.map((cell, j) => <td key={j}>{cleanCell(cell)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

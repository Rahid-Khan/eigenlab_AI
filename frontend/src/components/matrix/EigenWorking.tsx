import { useState } from 'react';
import CalculationSteps from '../CalculationSteps';
import WorkingMatrix from './WorkingMatrix';
import KatexEquation from '../equations/KatexEquation';

type Matrix = string[][];
type Root = {
  value: string;
  multiplicity: number;
  geometric_multiplicity?: number;
  shifted: Matrix;
  operations: { operation: string; matrix: Matrix }[];
  rref: Matrix;
  free_variables: string[];
  basis: { vector: string[]; product: string[]; norm: string }[];
};

export type EigenWork = {
  method: string;
  matrix: Matrix | null;
  schur: Matrix | null;
  exact: {
    identity: Matrix;
    shifted: Matrix;
    expansion: string | null;
    cofactors: { column: number; sign: number; entry: string; minor_determinant: string }[];
    polynomial: string;
    factored: string;
    polynomial_latex?: string;
    factored_latex?: string;
    roots: Root[];
  } | null;
  verification: { scale: number; shifted: Matrix | null; product: string[]; target: string[] }[];
};


// Standard textbook notation: sqrt(3) + 4 -> 4 + √3, 4 - sqrt(3) -> 4 − √3, ** -> superscript-ready ^, * -> ·
export function pretty(value: string): string {
  let s = value.replace(/sqrt\(([^)]+)\)/g, '√$1').replace(/\*\*/g, '^').replace(/\*/g, '·');
  const m = s.match(/^(√[\d.]+) \+ (-?[\d.]+)$/);
  if (m) s = `${m[2]} + ${m[1]}`;
  return s.replace(/ - /g, ' − ');
}

function Eigenspace({ root }: { root: Root }) {
  const free = root.free_variables;
  return (
    <>
      <p>Substitute λ = <strong>{pretty(root.value)}</strong>. Row-reduce the resulting matrix to find the vectors it sends to zero.</p>
      <div className="step-matrices">
        <WorkingMatrix label="Substitute λ into A − λI" rows={root.shifted} />
        <WorkingMatrix label="Reduced row echelon form" rows={root.rref} />
      </div>
      <p>{free.length === 1 ? 'The free variable is ' : 'The free variables are '}<strong>{free.join(', ')}</strong>.
        Set one to 1 and the others to 0 to get each basis vector.</p>
      {root.geometric_multiplicity !== undefined && root.geometric_multiplicity < root.multiplicity && (
        <p className="muted">This root repeats {root.multiplicity} times but has {root.geometric_multiplicity} independent eigenvector{root.geometric_multiplicity === 1 ? '' : 's'}.</p>
      )}
      <ul>{root.basis.map((basis, i) => (
        <li key={i}>Divide <strong>({basis.vector.map(pretty).join(', ')})</strong> by its length <strong>{pretty(basis.norm)}</strong> to get a unit eigenvector.</li>
      ))}</ul>
      {root.operations.length > 0 && <details>
        <summary>Show individual row operations</summary>
        {root.operations.map((operation, i) => <WorkingMatrix key={i} label={operation.operation} rows={operation.matrix} />)}
      </details>}
    </>
  );
}

export default function EigenWorking({ working, selected, eigenvalue, vectors }: {
  working: EigenWork;
  selected: number;
  eigenvalue: string;
  vectors: boolean;
}) {
  const { exact } = working;
  const roots = exact?.roots ?? [];
  const [rootIndex, setRootIndex] = useState(Math.max(0, roots.length - 1));
  const root = roots[Math.min(rootIndex, roots.length - 1)];
  const pair = working.verification[selected];
  const steps = [
    {
      shortTitle: 'Set up',
      title: 'Set up the characteristic equation',
      content: <>
        <p>Subtract λ from each diagonal entry of A, then set the determinant equal to zero. This gives the values of λ for which a nonzero eigenvector can exist.</p>
        <KatexEquation latex={String.raw`Av=\lambda v\quad\Longrightarrow\quad\det(A-\lambda I)=0`} fallback="Av = λv gives det(A − λI) = 0." />
        {(working.matrix || exact) && <div className="step-matrices">
          {working.matrix && <WorkingMatrix label="Given matrix A" rows={working.matrix} />}
          {exact && <WorkingMatrix label="Shifted matrix A − λI" rows={exact.shifted} />}
        </div>}
      </>,
    },
    {
      shortTitle: 'Eigenvalues',
      title: 'Find the eigenvalues',
      content: exact ? <>
        {exact.expansion && <p>For this 2 × 2 matrix, multiply along the diagonals and subtract. <code>{pretty(exact.expansion)} = 0</code></p>}
        {exact.cofactors.length > 0 && <details>
          <summary>See first-row cofactor expansion</summary>
          <WorkingMatrix label="Column, sign, entry, minor determinant"
            rows={exact.cofactors.map(({ column, sign, entry, minor_determinant }) => [column, sign, entry, minor_determinant])} />
        </details>}
        <div className="step-matrices">
          <div><strong>Characteristic polynomial</strong><KatexEquation latex={exact.polynomial_latex && exact.polynomial_latex + '=0'} fallback={exact.polynomial + ' = 0'} /></div>
          {exact.factored !== exact.polynomial && <div><strong>Factored form</strong><KatexEquation latex={exact.factored_latex && exact.factored_latex + '=0'} fallback={exact.factored + ' = 0'} /></div>}
        </div>
        {roots.length > 0
          ? <p className="step-callout">The eigenvalues are <strong>{roots.map((value) => value.multiplicity > 1
            ? pretty(value.value) + ' (multiplicity ' + value.multiplicity + ')' : pretty(value.value)).join(', ')}</strong>.</p>
          : <p>The solver evaluates the roots numerically and lists them above.</p>}
      </> : <>
        <p>{working.method}</p>
        {working.schur && <details><summary>See the numerical triangular form</summary>
          <p>The diagonal entries of T give the numerical eigenvalues.</p>
          <WorkingMatrix label="Schur matrix T" rows={working.schur} />
        </details>}
      </>,
    },
  ];

  if (vectors) {
    steps.push(
      {
        shortTitle: 'Eigenvectors',
        title: 'Find the eigenvectors',
        content: root ? <>
          <label>Exact root{' '}
            <select value={rootIndex} onChange={(event) => setRootIndex(Number(event.target.value))}>
              {roots.map((item, i) => <option key={item.value} value={i}>λ = {pretty(item.value)}</option>)}
            </select>
          </label>
          <Eigenspace key={root.value} root={root} />
        </> : <>
          <p>For λ ≈ {eigenvalue}, the solver finds a unit vector that makes (A − λI)v approximately zero. Choose another eigenvalue above to inspect its vector.</p>
          {pair?.shifted && <WorkingMatrix label={pair.scale === 1 ? 'A − λI' : '(A − λI) divided by scale'}
            rows={pair.shifted} />}
        </>,
      },
      {
        shortTitle: 'Verify',
        title: 'Check the eigenpair',
        content: <>
          {root && root.basis.map((basis, i) => <p className="step-callout" key={i}>
            For λ = {pretty(root.value)} and v = ({basis.vector.map(pretty).join(', ')}), multiplying gives Av = ({basis.product.map(pretty).join(', ')}) = λv.
          </p>)}
          {pair && <details open={!root}>
            <summary>Numerical check for λ ≈ {eigenvalue}</summary>
            <p>Compare Av with λv. A small residual means the two products nearly agree.
              {pair.scale !== 1 && ` Both are divided by ${pair.scale} for the comparison.`}
              {!pair.shifted && ` The tables preview the first ${pair.product.length} entries.`}
            </p>
            <div className="step-matrices">
              <WorkingMatrix label={pair.scale === 1 ? 'Av' : 'Av / scale'} rows={pair.product.map((entry) => [entry])} />
              <WorkingMatrix label={pair.scale === 1 ? 'λv' : 'λv / scale'} rows={pair.target.map((entry) => [entry])} />
            </div>
          </details>}
        </>,
      },
    );
  }

  return (
    <section className="spectrum-panel working-panel" aria-labelledby="eigen-working">
      <h3 id="eigen-working">Step-by-step solution</h3>
      <CalculationSteps steps={steps} />
    </section>
  );
}

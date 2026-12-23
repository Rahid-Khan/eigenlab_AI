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

export default function EigenWorking({ working, selected, eigenvalue, vectors }: {
  working: EigenWork;
  selected: number;
  eigenvalue: string;
  vectors: boolean;
}) {
  const { exact } = working;
  const pair = working.verification[selected];
  return (
    <section className="spectrum-panel lesson-panel working-panel" aria-labelledby="eigen-working">
      <h3 id="eigen-working">Step-by-step solution</h3>
      <details>
        <summary>1. Set up the characteristic equation</summary>
        <KatexEquation latex={String.raw`Av=\lambda v\quad\Longrightarrow\quad (A-\lambda I)v=0`} fallback="Av = λv gives (A − λI)v = 0." />
        <p>A nonzero v exists when det(A − λI) = 0.</p>
        {working.matrix && <WorkingMatrix label="Given matrix A" rows={working.matrix} />}
        {exact && <>
          <WorkingMatrix label="Identity I" rows={exact.identity} />
          <WorkingMatrix label="Subtract λ from each diagonal entry of A" rows={exact.shifted} />
        </>}
      </details>
      <details>
        <summary>2. Find the eigenvalues</summary>
        {exact ? (
          <>
            {exact.expansion && <p>Expand the determinant <code>{exact.expansion} = 0</code>.</p>}
            {exact.cofactors.length > 0 && <>
              <p>Expand along the first row. Sum each entry times its signed minor determinant.</p>
              <WorkingMatrix label="Column, cofactor sign, entry, minor determinant"
                rows={exact.cofactors.map(({ column, sign, entry, minor_determinant }) => [column, sign, entry, minor_determinant])} />
            </>}
            <p>Characteristic polynomial</p>
            <KatexEquation latex={exact.polynomial_latex && exact.polynomial_latex + '=0'} fallback={exact.polynomial + ' = 0'} />
            <p>Factored form</p>
            <KatexEquation latex={exact.factored_latex && exact.factored_latex + '=0'} fallback={exact.factored + ' = 0'} />
            {exact.roots.length > 0
              ? <ul>{exact.roots.map((root) => <li key={root.value}>λ = {root.value}, multiplicity {root.multiplicity}</li>)}</ul>
              : <p>The roots of this polynomial are evaluated numerically in the results above.</p>}
          </>
        ) : (
          <>
            <p>{working.method} The resulting eigenvalues are listed above.</p>
          </>
        )}
        {working.schur && <>
          <p>In the complex Schur factorization A = QTQ*, the diagonal entries of the upper triangular T give a numerical spectrum.</p>
          <WorkingMatrix label="Schur matrix T" rows={working.schur} />
        </>}
      </details>
      {vectors && (
        <details>
          <summary>3. Find and verify the eigenvectors</summary>
          <p>For each eigenvalue, solve the homogeneous system (A − λI)v = 0 and normalize a nonzero solution by dividing by its length.</p>
          {exact?.roots.map((root) => (
            <details key={root.value}>
              <summary>Row reduction for λ = {root.value}</summary>
              <WorkingMatrix label="Substitute λ into A − λI" rows={root.shifted} />
              {root.operations.map((operation, i) => <WorkingMatrix key={i} label={operation.operation} rows={operation.matrix} />)}
              <WorkingMatrix label="Reduced row echelon form" rows={root.rref} />
              <p>Free variables: {root.free_variables.join(', ')}.</p>
              {root.geometric_multiplicity !== undefined && (
                <p>Eigenspace dimension {root.geometric_multiplicity}, algebraic multiplicity {root.multiplicity}.
                  {root.geometric_multiplicity < root.multiplicity && ' This matrix is defective because this eigenvalue has fewer independent eigenvectors than its multiplicity.'}
                </p>
              )}
              <p>Set one free variable to 1 and the others to 0 to obtain each basis vector.</p>
              <ul>{root.basis.map((basis, i) => (
                <li key={i}>
                  v = ({basis.vector.join(', ')}), length = {basis.norm}, so the unit vector is v / ({basis.norm}).
                  Multiplying gives Av = ({basis.product.join(', ')}) = ({root.value})v.
                </li>
              ))}</ul>
            </details>
          ))}
          {pair ? (
            <>
              <p>Numerical check for the selected eigenvalue λ ≈ {eigenvalue}.</p>
              {pair.scale !== 1 && <p>Divide both sides by {pair.scale} to keep the check within numerical range.</p>}
              {pair.shifted
                ? <WorkingMatrix label={pair.scale === 1 ? 'A − λI' : '(A − λI) / scale'} rows={pair.shifted} />
                : <p>The tables show the first {pair.product.length} entries. The residual above uses the complete eigenvector.</p>}
              <WorkingMatrix label={pair.scale === 1 ? 'Av' : 'Av / scale'} rows={pair.product.map((entry) => [entry])} />
              <WorkingMatrix label={pair.scale === 1 ? 'λv' : 'λv / scale'} rows={pair.target.map((entry) => [entry])} />
            </>
          ) : <p>Use the eigenvector selector above to inspect each unit vector and its relative residual.</p>}
        </details>
      )}
    </section>
  );
}

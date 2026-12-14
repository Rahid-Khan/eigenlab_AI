"""Group 5. Run python eigenlab.py --help for options. CSV files must be numeric without headers."""
import argparse
import numpy as np
import sympy as sp
from pathlib import Path

def validate(a):
    a=np.asarray(a,dtype=float)
    if a.ndim!=2 or not a.size or not np.isfinite(a).all():
        raise ValueError("Expected a nonempty rectangular array of finite numbers.")
    return a

def eigen(a):
    a=validate(a)
    n,m=a.shape
    if n!=m: raise ValueError("Eigenanalysis requires a square matrix. For observations use pca.")
    print("A =",a,sep="\n")
    if n<=3 and np.max(abs(a))<1e6 and np.all(a==np.round(a,4)):
        M=sp.Matrix([[sp.Rational(str(z)) for z in row] for row in a])
        t=sp.Symbol('t')
        p=M.charpoly(t).as_expr()
        print("det(tI-A) =",p,"=",sp.factor(p))
        if all(root.is_rational for root in sp.polys.polytools.all_roots(p)):
            for root,mult,basis in M.eigenvects():
                print("Eigenvalue",root,"multiplicity",mult,"RREF(A-tI)",M.__sub__(root*sp.eye(n)).rref()[0],"basis",basis)
    w,V=(np.linalg.eigh(a) if np.array_equal(a,a.T) else np.linalg.eig(a))
    for i,z in enumerate(w):
        v=V[:,i]
        r=np.linalg.norm(a@v-z*v)/max(np.linalg.norm(a)+abs(z),1e-300)
        print("Eigenvalue",z,"unit vector",v,"relative residual",r)
    print("Numerical eigenvector rank",np.linalg.matrix_rank(V),"of",n,"condition number",np.linalg.cond(V))
    if np.linalg.cond(V)>1e8: print("Unstable or incomplete eigenbasis. Avoid diagonalization.")
    return w,V

def pca(a,k=None,standardize=False):
    a=validate(a)
    n,d=a.shape
    if n<2: raise ValueError("Sample covariance requires at least two observations.")
    mu=a.mean(axis=0)
    scale=np.ones(d)
    if standardize:
        scale=a.std(axis=0,ddof=1)
        if np.any(scale==0): raise ValueError("Remove constant features before standardizing.")
    X=(a-mu)/scale
    if np.all(a==a[0]): raise ValueError("No variance. Explained variance ratios are undefined.")
    C=X.T@X/(n-1)
    w,V=np.linalg.eigh(C)
    w,V=w[::-1].copy(),V[:,::-1].copy()
    # Fix arbitrary signs for repeatable display.
    for v in V.T:
        if v[np.argmax(abs(v))]<0: v*=-1
    tol=1e-10*max(abs(w))
    if min(w)<-tol: raise ArithmeticError("Unexpected negative covariance eigenvalue.")
    w=np.maximum(w,0)
    if not w.sum()>0: raise ArithmeticError("Rescale the input and retry.")
    share=w/w.sum()
    if k is None: k=min(d,int(np.searchsorted(share.cumsum(),.90-1e-14))+1)
    if not 1<=k<=d: raise ValueError("k must lie between one and the feature count.")
    W=V[:,:k]
    Z=X@W
    approx=Z@W.T
    restored=approx*scale+mu
    mse=np.mean((a-restored)**2)
    sv=np.linalg.svd(X,compute_uv=False)
    ref=np.pad(sv**2/(n-1),(0,d-len(sv)))
    residual=np.linalg.norm(C@V-V*w)/np.linalg.norm(C)
    checks=[residual<1e-8,np.allclose(V.T@V,np.eye(d)),np.allclose(w,ref,atol=tol,rtol=1e-8),
            np.isclose(np.sum((X-approx)**2)/(n-1),w[k:].sum(),atol=tol,rtol=1e-8)]
    if not all(checks): raise ArithmeticError(f"Verification failed {checks}")
    for label,item in [('Observations',a),('Mean',mu),('Scale',scale),('Centered / scaled',X),
                       ('Sample covariance',C),('Eigenvalues',w),('Eigenvectors by column',V),
                       ('Variance %',100*share),('Cumulative %',100*share.cumsum()),
                       ('Components retained',k),('Scores',Z),('Reconstructed data',restored),
                       ('Errors',a-restored),('Original-unit MSE',mse),('Relative eigen residual',residual)]:
        print(label,item,sep='\n')
    print("Verified eigenpairs, orthogonality, SVD spectrum and discarded variance.")
    print(f"Retained {100*share[:k].sum():.5g}% of variance. Raw values {n*d}, scores {n*k}, model values {d*k+d+(d if standardize else 0)}.")
    if k<d and abs(w[k-1]-w[k])<=tol: print("Tied components at cutoff. The selected directions may vary.")
    return dict(mean=mu,scale=scale,covariance=C,eigenvalues=w,eigenvectors=V,shares=share,scores=Z,reconstruction=restored,mse=mse)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode',choices=['demo','eigen','pca'],nargs='?',default='demo')
    parser.add_argument('csv',nargs='?')
    parser.add_argument('-k',type=int,help='Default is the smallest count retaining 90 percent')
    parser.add_argument('--standardize',action='store_true')
    parser.add_argument('--save',help='New .npz path for PCA arrays')
    args=parser.parse_args()
    np.set_printoptions(precision=7,suppress=False)
    try:
        if (args.mode=='demo') != (args.csv is None): parser.error("Use demo alone or eigen/pca with a CSV path.")
        if args.mode=='eigen' and (args.k is not None or args.standardize or args.save): parser.error("PCA options require pca or demo.")
        a=[[1,2],[2,1],[4,5],[5,4]] if args.mode=='demo' else np.loadtxt(args.csv,delimiter=',',ndmin=2)
        with np.errstate(over='raise',invalid='raise',divide='raise'):
            if args.mode=='eigen': eigen(a)
            else:
                result=pca(a,args.k,args.standardize)
                if args.mode=='demo': print('For hand calculation use B = 3C. Divide its eigenvalues by 3.'); eigen(3*result['covariance'])
                if args.save:
                    with Path(args.save).open('xb') as out: np.savez(out,**result)
    except (ValueError,OSError,ArithmeticError,np.linalg.LinAlgError) as e: parser.error(str(e))

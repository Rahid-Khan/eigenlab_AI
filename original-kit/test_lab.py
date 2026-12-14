import numpy as np
from eigenlab import pca,eigen
a=np.array([[1,2],[2,1],[4,5],[5,4]])
r=pca(a)
assert np.allclose(r['shares'],[.9,.1]) and np.isclose(r['mse'],.25)
assert np.allclose(pca(a,2)['reconstruction'],a)
for m in [[[1,0],[0,1]],[[0,-1],[1,0]],[[1,1],[0,1]],[[1,2],[2,4]],[[0]],[[1,1],[1,0]],np.eye(5)]:
 w,V=eigen(m)
 assert np.allclose(m@V,V*w)
for m in [np.arange(15).reshape(3,5),a,[[1],[2],[3]]]: pca(m,standardize=True)
for f,args in [(eigen,([[1,2]],)),(pca,([[1],[1]],)),(pca,(a,3)),(pca,([[np.nan],[0]],)),(pca,([[1,2]],)),(pca,([[1,1],[1,2]],1,True))]:
 try:f(*args)
 except ValueError:continue
 raise AssertionError(args)
print('All checks passed')

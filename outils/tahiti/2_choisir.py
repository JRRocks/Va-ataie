import json,rasterio,numpy as np,concurrent.futures as cf
from rasterio.windows import from_bounds
from scipy import ndimage as nd
from grille import *
Hh=np.fromfile('H.bin','<i2').reshape(H,W); X=IX+OX+np.arange(W)*6; Z=IZ+OZ+np.arange(H)*6
xx,zz=np.meshgrid(X,Z); e,n=utm(xx,zz); g=80; sh=(int((N1-N0)/g),int((E1-E0)/g)); T=np.zeros(sh,bool); m=Hh>0; T[np.clip(((N1-n[m])/g).astype(int),0,sh[0]-1),np.clip(((e[m]-E0)/g).astype(int),0,sh[1]-1)]=1; T=nd.binary_closing(T,iterations=2)
an=nd.binary_dilation(T,iterations=30)&~nd.binary_erosion(T,iterations=5); np.save('an.npy',an); print(T.sum()*.0064,'km2',an.sum())
S=json.load(open('scenes.json')); S=[s for s in S if s[2] is not None and s[2]<45 and int(s[1].split('_')[2][:4])>=2021]; print(len(S))
B='/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def f(s):
    try:
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='3'), rasterio.open(B+s[0]+'SCL.tif') as d: a=d.read(1,window=from_bounds(E0,N0,E1,N1,d.transform),out_shape=sh)
        ok=np.isin(a,[2,4,5,6,7,11]); return [float((ok&an).sum()/an.sum()),float(((a>0)&an).sum()/an.sum()),s[0],np.bincount(a[an],minlength=12).tolist()]
    except Exception as x: return None
with cf.ThreadPoolExecutor(32) as ex: R=[r for r in ex.map(f,S) if r]
R.sort(reverse=True); json.dump(R,open('notes.json','w'))
for r in R[:26]: print('%.3f %.2f %s'%(r[0],r[1],r[2][22:]),r[3])

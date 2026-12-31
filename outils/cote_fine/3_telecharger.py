import json,rasterio,numpy as np,concurrent.futures as cf,os
from rasterio.windows import from_bounds
from grille import *
R=json.load(open('notes.json'));vu=set();P=[]
for r in R:
    d=r[2].split('_')[-3]
    if d in vu: continue
    vu.add(d);P.append((r[2],d))
    if len(P)==14: break
json.dump(P,open('choix.json','w'))
B='/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def f(q):
    (p,d),b=q;o=f'b/{d}_{b}.npy'
    if os.path.exists(o): return
    for k in range(3):
        try:
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='4',GDAL_HTTP_MULTIPLEX='YES',GDAL_CACHEMAX=128), rasterio.open(B+p+b+'.tif') as s: a=s.read(1,window=from_bounds(E0,N0,E1,N1,s.transform))
            np.save(o+'.tmp.npy',a); os.rename(o+'.tmp.npy',o); return
        except Exception as x: e=x
    print('raté',o,e)
with cf.ThreadPoolExecutor(12) as ex: list(ex.map(f,[(p,b) for b in ['B02','B03','B04','B08','SCL','B11'] for p in P]))
print(len(os.listdir('b')))

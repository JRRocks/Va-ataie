import numpy as np,json,os
from scipy import ndimage as nd
from skimage.registration import phase_cross_correlation as pc
from concurrent.futures import ThreadPoolExecutor as TP
P=[d for _,d in json.load(open('choix.json'))]; L=lambda d,b:np.load(f'b/{d}_{b}.npy',mmap_mode='r')
sh=L(P[0],'B02').shape; an=np.load('an.npy'); an=np.kron(an,np.ones((8,8),bool)); an=np.pad(an,((0,8),(0,8)),mode='edge')[:sh[0],:sh[1]]; print(sh,an.shape)
ref=P[0]; D={}
zones=[(700,500),(1100,300),(3300,1400),(3500,3300),(4300,4600),(3200,5300)]
for d in P:
    q=[]
    for y,x in zones:
        a=np.log(L(ref,'B03')[y:y+600,x:x+600].astype('f4')+50);b=np.log(L(d,'B03')[y:y+600,x:x+600].astype('f4')+50);q.append(pc(a,b,upsample_factor=20)[0])
    D[d]=np.median(q,0)
SC=[]
def nuage(d):
    s=np.asarray(L(d,'SCL'));m=np.isin(s,[0,1,3,8,9,10]);m=nd.binary_opening(m,iterations=1);m=nd.binary_dilation(m,iterations=4);return np.pad(np.kron(m,np.ones((2,2),bool)),((0,2),(0,2)),mode='edge')[:sh[0],:sh[1]]
with TP(4) as ex: N=list(ex.map(nuage,P))
prof=~nd.binary_dilation(an[::8,::8],iterations=6)
def bande(b):
    X=np.zeros((len(P),)+sh,'f4' if 0 else 'i2')
    for i,d in enumerate(P):
        a=np.asarray(L(d,b)).astype('f4'); 
        if b=='B11': a=np.pad(np.kron(a,np.ones((2,2),'f4')),((0,2),(0,2)),mode='edge')[:sh[0],:sh[1]]
        o=np.percentile(a[::8,::8][prof&(a[::8,::8]>0)],20); a=nd.shift(a,D[d],order=1,mode='nearest')-o; a[N[i]]=-9999; X[i]=np.clip(a,-9999,20000)
        if b=='B03': print(d,np.round(D[d],2),'fond',o,'nuage côte %.3f'%N[i][an].mean(),flush=True)
    R=np.zeros(sh,'f4')
    def bloc(y):
        q=X[:,y:y+250];q=np.where(q<-9000,32000,q).astype('i2');q.sort(axis=0);n=(q<32000).sum(0);k=np.clip((n-1)*.42,0,None);a=np.floor(k).astype(int);b=np.minimum(a+1,np.maximum(n-1,0));f=k-a
        A=np.take_along_axis(q,a[None],0)[0].astype('f4');B=np.take_along_axis(q,b[None],0)[0].astype('f4');R[y:y+250]=np.where(n>0,A*(1-f)+B*f,0)
    with TP(4) as ex: list(ex.map(bloc,range(0,sh[0],250)))
    np.save(f'm_{b}.npy',R.astype('f4'))
import sys
for b in sys.argv[1:]: bande(b)

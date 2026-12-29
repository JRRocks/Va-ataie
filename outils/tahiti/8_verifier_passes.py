import os,numpy as np,re,json
from scipy import ndimage as nd
from grille import *
z=np.load('fin.npz');S,C,R=z['S'],z['C'],z['R'];dur=((R&32)>0)|((R&7)>3);bloque=dur|(S/4-15>-.2)
t=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../sources/carte/passes_carte.js')).read();P=json.loads(re.search(r'const PASSES_CARTE = (\{.*?\});',t,re.S).group(1))['Tahiti'];print(len(P))
X0,Z0=IX+OX-60,IZ+OZ-60;d=nd.distance_transform_edt(~bloque)
libre=d>1.6;lab,n=nd.label(libre);sz=np.bincount(lab.ravel());sz[0]=0;oc=sz.argmax()
prof=nd.distance_transform_edt(~((R&7)>1)&(S/4-15<-1)) 
for x,zz,nom in P:
    i,j=int(round(x-X0)),int(round(zz-Z0));w=d[j-25:j+26,i-25:i+26];k=lab[j-6:j+7,i-6:i+7];print('%-26s terre/récif à %3d m, largeur autour %4d m, eau libre reliée au large: %s'%(nom,d[j,i]*10,2*w.max()*10,(k==oc).any()), 'case centrale',('bloquée' if bloque[j,i] else 'ok'))
# lagon atteignable sans traverser le récif
print('eau libre isolée >1ha:',(sz>100).sum()-1)

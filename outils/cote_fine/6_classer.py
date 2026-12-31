import numpy as np
from scipy import ndimage as nd
from PIL import Image
from grille import *
b2,b3,b4,b8=[np.load(f'g_{b}.npy') for b in ['B02','B03','B04','B08']]
Hh=np.fromfile('H.bin','<i2').reshape(H,W);Lg=np.fromfile('L.bin','u1');O0=Lg[LW*LH:].reshape(LH,LW)
jj,ii=np.meshgrid(np.arange(FH,dtype='f4'),np.arange(FW,dtype='f4'),indexing='ij')
gros=nd.map_coordinates((Hh>0).astype('f4'),[(jj-60)/6,(ii-60)/6],order=1,cval=0)
r=b8/(np.maximum(b3,0)+60);t=np.clip((b8-.62*b3-170)/260,-1,1)   # > 0 : terre, car l'eau absorbe l'infrarouge
sol=(t>0)&((r>1.4)|(gros>.35)|(b8>2600))
lab,n=nd.label(sol,np.ones((3,3)));sz=np.bincount(lab.ravel());sz[0]=0;main=sz.argmax()
g=np.bincount(lab.ravel(),gros.ravel())/np.maximum(np.bincount(lab.ravel()),1);nir=np.bincount(lab.ravel(),b8.ravel())/np.maximum(np.bincount(lab.ravel()),1)
k=(np.arange(n+1)==main)|((sz>=5)&((nir>1100)|(g>.35)));k[0]=0;terre=k[lab]
# trous : lacs intérieurs, ombres ; on ne remplit que loin de la mer
eau=~terre;le,ne=nd.label(eau);se=np.bincount(le.ravel());se[0]=0;mer=le==se.argmax();terre=~mer
terre=nd.binary_opening(terre,np.ones((2,2)))|(terre&(b8>1500))
# platier découvert derrière les vagues et paquets d'écume : bandes étroites, hors de l'ancienne terre, infrarouge plus faible que la végétation
yy,xx=np.mgrid[-4:5,-4:5];etroit=terre&~nd.binary_opening(terre,xx*xx+yy*yy<=17)
platier=etroit&(((b8<1650)&(gros<.35))|((r<1)&(gros<.05)));print('platier pris pour de la terre, cases :',platier.sum())
if not R.get('platier'): platier[:]=False
terre&=~platier
vis=(b2+b3+b4)/3
ec=np.clip((vis-420)/900,0,1)*np.clip((b8-60)/300,0,1)*~terre
# clarté (faible profondeur), d'après le vert puis le rouge, vite absorbé
c=np.maximum(np.interp(b3,[70,110,200,450,1400],[0,.15,.3,.55,.8]),np.interp(b4,[45,100,250,600],[0,.62,.8,1.]))*~terre
large=nd.uniform_filter((b3<110).astype('f4'),41)
# récif : fond dur peu profond. Le sable est clair en bleu-vert ; corail et platier sont sombres pour la même profondeur
somb=1-np.clip((b2+b3-620)/700,0,1)
pro=np.clip((b4-45)/90,0,1)
rec=np.clip(np.maximum(pro*somb,ec*1.2),0,1)*~terre
haut=np.clip((b4-330)/200,0,1)*np.clip((1.9-b3/(b4+1))/.5,0,1)*~terre      # platier presque à sec : le rouge revient
ecm=nd.maximum_filter(ec,9);haut[platier]=1;rec=np.maximum(rec,haut*.9);
np.savez('cl.npz',terre=terre,ec=ec.astype('f4'),c=c.astype('f4'),rec=rec.astype('f4'),haut=haut.astype('f4'))
o3=nd.zoom(np.pad(O0,0),3,order=0);A=np.zeros((FH,FW),'u1');y,x=58,58;A[y:y+o3.shape[0],x:x+o3.shape[1]]=o3[:FH-y,:FW-x]
np.save('O0.npy',A)
print('terre',terre.sum()/1e4,'ancien récif km2',(A>0).sum()/1e4,'rec>.5',(rec>.5).sum()/1e4,'ec>.4',(ec>.4).sum()/1e4,'ancien écume',((A&2)>0).sum()/1e4)

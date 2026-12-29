import os,numpy as np,zlib,base64,io,json
from scipy import ndimage as nd
from PIL import Image
from grille import *
X0,Z0=IX+OX-60,IZ+OZ-60;FW,FH=5696,4736
z=np.load('cl.npz');terre,ec,c,rec,haut=[z[k].copy() for k in ['terre','ec','c','rec','haut']]
b2,b3,b4,b8=[np.load(f'g_{b}.npy') for b in ['B02','B03','B04','B08']]
# grand large : eau profonde, loin de tout. réduit pour aller vite
p=4;f=((b3<130)&~terre)[::p,::p];d=nd.distance_transform_edt(np.pad(f,1))[1:-1,1:-1]>30/p*1.0
lab,n=nd.label(d);sz=np.bincount(lab.ravel());sz[0]=0;oc=lab==sz.argmax();dl=nd.distance_transform_edt(~oc)*p
dl=nd.zoom(dl,p,order=1)[:FH,:FW]                     # distance au large
ec*=dl<75;ec[(dl>=75)]=0
dt=nd.distance_transform_edt(~nd.binary_dilation(terre[::2,::2]|(rec[::2,::2]>.5),iterations=1))*2;dt=nd.zoom(dt,2,order=1)[:FH,:FW]
bruit=(dt>14)&(b3<260);c[bruit&(dl<120)]=0
m=nd.median_filter(c,3);c=np.where((m<.35)&(c>m+.15),m,c)            # bouées et bateaux
gros=nd.binary_opening(rec>.5,np.ones((2,2)));rec=np.where(gros,rec,rec*.45)
# ligne de côte : signe de la distance, calculé deux fois plus fin sur un champ adouci
t=nd.gaussian_filter(np.where(terre,1.,-1.).astype('f4'),.7);v=nd.zoom(t,2,order=1,grid_mode=True,mode='nearest')>0
di=nd.distance_transform_edt(v).astype('f4');de=nd.distance_transform_edt(~v).astype('f4');s=(di-de)/2;s+=np.where(s>0,-.25,.25);s=s.reshape(FH,2,FW,2).mean((1,3));del di,de,v
S=np.clip(np.round((s+15)*4),0,255).astype('u1')
bande=((s>-12)&(s<44))|((c>.12)|(rec>.3)|(ec>.1))&(s<1)
# tuiles
T=64;nw,nh=FW//T,FH//T;bt=bande.reshape(nh,T,nw,T).any((1,3))|(((s>0)!=(np.roll(s,1,0)>0)).reshape(nh,T,nw,T).any((1,3)))
print('tuiles',bt.sum(),'sur',nw*nh)
tu=np.argwhere(bt);G=lambda A:A.reshape(nh,T,nw,T,*A.shape[2:]).swapaxes(1,2)[bt]
C=np.round(np.clip(c,0,1)*31).astype('u1');R=(np.round(np.clip(rec,0,1)*7).astype('u1'))|(np.round(np.clip(ec*1.3,0,1)*3).astype('u1')<<3)
R|=((haut>.35)|(ec>.35)).astype('u1')<<5                      # à fleur d'eau
C[terre]=0;R[terre]=0
def pred(A):
    q=G(A).astype('i2');o=q.copy();o[:,1:,:]-=q[:,:-1,:];o[:,:,1:]-=q[:,:,:-1];o[:,1:,1:]+=q[:,:-1,:-1];return (o&255).astype('u1')
raw=b''.join(pred(A).tobytes() for A in (S,C,R));Zz=zlib.compressobj(9,zlib.DEFLATED,-15);z1=Zz.compress(raw)+Zz.flush();print('plans Ko',len(z1)//1024)
# couleur
im=np.stack([b4,b3,b2],-1)/1e4;ex=(~terre)&(ec>.12);ix=nd.distance_transform_edt(ex[::1,::1],return_distances=False,return_indices=True);im=im[ix[0],ix[1]]
im=np.clip(im*2.7,0,1)**.5;hors=nd.binary_dilation(bande[::4,::4],iterations=2);hors=~np.kron(hors,np.ones((4,4),bool))
im[hors&terre]=(.33,.44,.2);im[hors&~terre]=(.1,.24,.26)
Q8=np.pad((im*255).round().astype('u1'),((8,8),(8,8),(0,0)),mode='edge');n=len(tu);cw=48;ch=-(-n//cw);A=np.zeros((ch*80,cw*80,3),'u1')   # 8 cases de marge autour de chaque carreau : la compression ne laisse pas de ligne
for i,(a,b) in enumerate(tu):A[i//cw*80:i//cw*80+80,i%cw*80:i%cw*80+80]=Q8[a*T:a*T+80,b*T:b*T+80]
Image.fromarray(A).save('atlas.png')
o=io.BytesIO();Image.fromarray(A).save(o,'WEBP',quality=90,method=6)
idx=[int(a*nw+b) for a,b in tu];b64=lambda b:base64.b64encode(b).decode()
js="\n// Tahiti au pas de 10 m : ligne de côte, récif, écume, clarté et couleur. Fichier produit par outils/tahiti/7_ecrire.py, ne pas modifier à la main.\n// Contient des données Copernicus Sentinel modifiées (2021-2025) : médiane de 14 passages de Sentinel-2.\nconst TAHITI_FIN = "+json.dumps(dict(x=round(X0-IX,3),z=round(Z0-IZ,3),nw=nw,nh=nh,cw=cw,i=idx,d=b64(z1),c=b64(o.getvalue())),separators=(',',':'))+";\n"
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../sources/carte/tahiti_fin.js'),'w').write(js);print('fichier Ko',len(js)//1024)
np.savez('fin.npz',S=S,C=C,R=R)

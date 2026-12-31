# Réglages par île et passage carte du jeu -> UTM. L'île vient de la variable ILE (défaut : Tahiti) ; info.json est écrit par 0_exporter.js.
import json,os,numpy as np
from rasterio.warp import transform
ILE=os.environ.get('ILE','Tahiti')
ILES={
 'Tahiti':dict(tuile='6/K/TF',epsg=32706,fenetre=(218000,8017000,280500,8069500),zones=[(700,500),(1100,300),(3300,1400),(3500,3300),(4300,4600),(3200,5300)],large=30,const='TAHITI_FIN',fichier='tahiti_fin.js'),
 'Moorea':dict(tuile='5/K/RA',epsg=32705,large=60,platier=True,const='MOOREA_FIN',fichier='moorea_fin.js'),
 'Bora Bora':dict(tuile='5/K/PB',epsg=32705,large=60,platier=True,const='BORA_BORA_FIN',fichier='bora_bora_fin.js'),
}
R=ILES[ILE];I=json.load(open('info.json'));assert I['n']==ILE
D=np.pi/180;LAT0=-17.535;LON0=-149.5696;K=6371008.8*np.cos(LAT0*D)/10;M0=np.log(np.tan(np.pi/4+LAT0*D/2))
IX,IZ,OX,OZ,W,H,LW,LH=[I[k] for k in ('x','z','ox','oz','w','h','lw','lh')]
X0,Z0=IX+OX-60,IZ+OZ-60;FW,FH=[-(-(n*6+120)//64)*64 for n in (W,H)]     # grille fine : 1 case = 1 unité du jeu = 10 m ; multiples de 64
def utm(x,z):
    lat=(2*np.arctan(np.exp(M0-z/K))-np.pi/2)/D;lon=LON0+x/K/D
    a,b=transform('EPSG:4326','EPSG:%d'%R['epsg'],np.ravel(lon),np.ravel(lat));return np.reshape(a,np.shape(x)),np.reshape(b,np.shape(x))
if 'fenetre' in R: E0,N0,E1,N1=R['fenetre']
else:                                                                  # fenêtre commune, pixels de 10 m, avec 1,5 km de marge
    _e,_n=utm(np.array([X0,X0+FW,X0,X0+FW]),np.array([Z0,Z0,Z0+FH,Z0+FH]));E0,N0,E1,N1=[int(v//80*80) for v in (_e.min()-1500,_n.min()-1500,_e.max()+1580,_n.max()+1580)]
def zones(an):                                                         # six fenêtres de 400 pixels réparties sur la côte, pour aligner les images
    if 'zones' in R: return R['zones'],600
    y,x=np.nonzero(an[::8,::8]);c=np.arctan2(y-y.mean(),x-x.mean());Z=[]
    for k in range(6): m=np.abs(np.angle(np.exp(1j*(c-k*np.pi/3))))<.3;Z.append((int(np.clip(np.median(y[m])*8-200,0,an.shape[0]-400)),int(np.clip(np.median(x[m])*8-200,0,an.shape[1]-400))))
    return Z,400

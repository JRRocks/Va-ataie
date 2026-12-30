import numpy as np
from scipy import ndimage as nd
from grille import *
# grille fine : 1 case = 1 unité du jeu ; centre de la case (i,j) = X0+i, Z0+j
X0,Z0=IX+OX-60,IZ+OZ-60; FW,FH=5696,4736      # multiples de 64
gx=np.arange(0,FW+64,64.);gz=np.arange(0,FH+64,64.);a,b=np.meshgrid(X0+gx,Z0+gz);e,n=utm(a,b)
jj,ii=np.meshgrid(np.arange(FH),np.arange(FW),indexing='ij')
u=nd.map_coordinates(e,[jj/64,ii/64],order=1);v=nd.map_coordinates(n,[jj/64,ii/64],order=1)
c=(u-E0)/10-.5;r=(N1-v)/10-.5
for b in ['B02','B03','B04','B08']:
    np.save(f'g_{b}.npy',nd.map_coordinates(np.load(f'm_{b}.npy'),[r,c],order=3,mode='nearest').astype('f4'));print(b,flush=True)
print(X0,Z0)

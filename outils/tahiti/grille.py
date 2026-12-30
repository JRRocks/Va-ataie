import numpy as np
from rasterio.warp import transform
D=np.pi/180;LAT0=-17.535;LON0=-149.5696;K=6371008.8*np.cos(LAT0*D)/10;M0=np.log(np.tan(np.pi/4+LAT0*D/2))
IX,IZ,OX,OZ,W,H=2071.0,1745.1,-2782.2,-2299.3,928,767
def utm(x,z):
    lat=(2*np.arctan(np.exp(M0-z/K))-np.pi/2)/D;lon=LON0+x/K/D
    a,b=transform('EPSG:4326','EPSG:32706',np.ravel(lon),np.ravel(lat));return np.reshape(a,np.shape(x)),np.reshape(b,np.shape(x))
def jeu_coarse(xx,zz,pas=16):   # coordonnees UTM d'une grille reguliere, par interpolation
    from scipy.ndimage import zoom
E0,N0,E1,N1=218000,8017000,280500,8069500   # fenetre commune, pixels de 10 m

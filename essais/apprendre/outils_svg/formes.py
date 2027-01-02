import sys,cv2,numpy as np,potrace,json
from concurrent.futures import ProcessPoolExecutor
INV=1
K=15.  # pixels par unité de dessin (case 160 x 100)
CO={(1,0):'#5f321b',(1,1):'#8a4b28',(1,2):'#a8521c',(1,3):'#dd7b2b',(2,0):'#e6c684',(2,1):'#d8b169',(3,0):'#8f5c30',(4,0):'#d3a267',(5,0):'#a8713d',(6,0):'#e9d6a4',(7,0):'#b9783c',(8,0):'#5b301b',(8,1):'#84502f',(9,0):'#1d1512',(10,0):'#b3261f',(10,1):'#e5392f',(11,0):'#c98d15',(11,1):'#ffc52e',(12,0):'#22458f',(12,1):'#3a6fd0',(13,0):'#147066',(13,1):'#23a392',(14,0):'#c9bb98',(14,1):'#fbf3dc',(15,0):'#dfe8ea',(16,0):'#22262b',(17,0):'#22262b'}
HOLO={(1,0):'#bda982',(1,1):'#f2e5c5',(2,0):'#d6342b',(2,1):'#f4e3bd'}
EP={6:4,3:5,5:3,7:7,16:3,17:5}   # épaisseur minimale gardée aux pièces fines
def lisse(M,s):return cv2.GaussianBlur(M.astype(np.float32),(0,0),s)>.5
def chemin(M,tol,mn):
    d=''
    f=lambda p:f'{p.x/K:.1f} {p.y/K:.1f}'.replace('.0 ',' ').removesuffix('.0')
    for c in potrace.Bitmap(np.asarray(M)==0 if INV else M).trace(turdsize=mn,alphamax=1.05,opticurve=True,opttolerance=tol):
        d+='M'+f(c.start_point)
        for s in c.segments:d+=('L'+f(s.c)+' '+f(s.end_point)) if s.is_corner else ('C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
        d+='z'
    return d
def formes(b,v,petit=False):
    a=cv2.imread(f'{b}_{v}.png',-1);I=np.round(a[...,2]/12).astype(int)*(a[...,3]>99);T=np.round((a[...,1].astype(int)-20)/60).astype(int);C={**CO,**(HOLO if b=='holopuni' else {})}
    s=2.6 if petit else 2.1;mn=60 if petit else 40;tol=2.6;k=1.6 if petit else 1;o=[]
    def dil(M,e):return cv2.dilate(M.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(e)|1,)*2))>0
    S=I>0
    petit_c=petit or v=='4p'
    if petit_c:S=S&(I!=6)
    sil=chemin(lisse(dil(S,3),s),tol,mn)
    # ordre : grandes surfaces, puis pièces fines, puis marins
    for i in (2,1,4,15,5,14,7,3,16,17,6,10,11,12,13,8,9):
        if petit_c and i==6:continue
        P=I==i
        if P.sum()<30:continue
        if i==15:P=cv2.morphologyEx(P.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((23,23),np.uint8))>0
        if i in EP:P=dil(P,EP[i]*k)
        # la pièce entière d'abord, puis son second ton par-dessus : aucune fente entre les deux
        tons=sorted((t for t in range(4) if (i,t) in C and ((I==i)&(T==t)).sum()>25),key=lambda t:-((I==i)&(T==t)).sum())
        if not tons:continue
        P=dil(P,3) if i not in EP else P
        L=[(C[(i,tons[0])],chemin(lisse(P,s),tol,mn))]
        for t in tons[1:]:
            Q=(I==i)&(T==t);Q=lisse(Q,s*1.5)&P
            L.append((C[(i,t)],chemin(Q,tol,mn*3)))
        o.append([i,L])
    e=cv2.imread(f'{b}_{v}_eau.png',-1);E=lisse(dil(e[...,3]>99,3),3)
    return dict(sil=sil,f=o,eau=chemin(E,2,150))
def job(a):return a,formes(a[0],a[1],a[1][0] in'256')
if __name__=='__main__':
    sf={'camakau':'','pahi':'p','holopuni':'h'};J=[(b,v) for b,x in sf.items() for v in['0'+x,'1'+x,'3'+x,'4'+x,'2pres','2trav','2larg','5a','6a']]
    if len(sys.argv)>1:J=[q for q in J if q[1][0]==sys.argv[1]]
    with ProcessPoolExecutor(3) as ex:R=[[*a,r] for a,r in ex.map(job,J)]
    if len(sys.argv)>1:R=[q for q in json.load(open('formes.json')) if q[1][0]!=sys.argv[1]]+R
    json.dump(R,open('formes.json','w'));print(len(json.dumps(R))//1024,'ko')

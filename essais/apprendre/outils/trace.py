import cv2,numpy as np,sys
def trace(f,k=13,eps=.55,mn=7,seed=3):
    im=cv2.imread(f,-1)
    im=cv2.resize(im,(800,500),interpolation=cv2.INTER_AREA).astype(np.float32);a=im[...,3]/255
    rgb=im[...,:3]/np.maximum(a,.02)[...,None] if False else im[...,:3]
    m=a>.42
    if m.sum()<20:return ''
    q=np.clip(rgb,0,255).astype(np.uint8);q=cv2.bilateralFilter(cv2.bilateralFilter(q,9,30,5),9,26,5)
    lab=cv2.cvtColor(q,cv2.COLOR_BGR2LAB).astype(np.float32)*np.array([1,1.6,1.6],np.float32)
    X=lab[m];cv2.setRNGSeed(seed);rs=np.random.RandomState(seed)
    # échantillon équilibré : les petites zones colorées (habits, peau) ne sont pas noyées par la voile
    b=(X//14).astype(int);_,inv,n=np.unique(b,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel();p=1/np.sqrt(n[inv]);p/=p.sum();S=X[rs.choice(len(X),min(20000,len(X)),p=p)].astype(np.float32)
    _,_,C=cv2.kmeans(S,k,None,(3,40,.2),4,cv2.KMEANS_PP_CENTERS)
    L=np.full(m.shape,-1,int);L[m]=np.argmin(((X[:,None]-C[None])**2).sum(-1),1)
    o=[]
    def path(M,col,st=.35):
        cs,h=cv2.findContours(cv2.resize(M.astype(np.uint8)*255,None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR)//128*255,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);d=''
        for c in cs:
            if cv2.contourArea(c)<mn*4:continue
            c=cv2.approxPolyDP(c,eps*2,True)[:,0]
            if len(c)<3:continue
            P=np.round(c*.1).astype(float) if False else np.round(c*1.0).astype(int)
            D=np.diff(P,axis=0);d+=f'M{P[0][0]} {P[0][1]}l'+' '.join(f'{x} {y}' for x,y in D).replace(' -','-')+'z'
        if d:o.append(f'<path fill="{col}" stroke="{col}" stroke-width="{st*10:g}" d="{d}"/>')
    cols=[];
    for i in range(k):
        M=L==i
        if M.sum()<mn:continue
        c=np.median(q[M],axis=0).astype(int);cols.append((M.sum(),i,'#%02x%02x%02x'%(c[2],c[1],c[0])))
    cols.sort(reverse=True)
    dark=[c for c in cols if c[0]>60] ;base=min(dark,key=lambda c:sum(int(c[2][j:j+2],16) for j in(1,3,5))) if dark else cols[0]
    path(m,cols[0][2] if k<3 else '#6b4526',.2)
    for _,i,c in cols:path(L==i,c)
    return '<g transform="scale(.1)" fill-rule="evenodd" stroke-linejoin="round">'+''.join(o)+'</g>'
if __name__=='__main__':
    for f in sys.argv[1:]:print(f,len(trace(f)))

import json,os
R={(a,b):r for a,b,r in json.load(open('formes.json'))}
sf={'camakau':'','pahi':'p','holopuni':'h'};INK='#2a1710'
TR=1;JAUNE='#ffe11a'
def bat(b,v,tr='',k=1,hl=''):
    # hl : pièces surlignées (v voile, r rame, e équipiers qui font contrepoids)
    r=R[(b,v)];H=r['hl'];z=10/k;o=f'<g transform="{tr} scale(.1)" stroke-linejoin="round">'
    if r['eau']:o+=f'<path d="{r["eau"]}" fill="#06384a" opacity=".38"/>'
    def lum(q):
        d=H.get(q)
        return f'<path d="{d}" fill="{JAUNE}" stroke="{INK}" stroke-width="{z*5.6:.0f}"/><path d="{d}" fill="{JAUNE}" stroke="{JAUNE}" stroke-width="{z*4:.0f}"/>' if d else ''
    o+=f'<path d="{r["sil"]}" fill="{INK}" stroke="{INK}" stroke-width="{z*1.5:.0f}"/>'
    if 'r' in hl and H.get('rb'):o+=f'<path d="{H["rb"]}" fill="#8a5a2c" stroke="{JAUNE}" stroke-width="{z*3.2:.0f}" paint-order="stroke" opacity=".75"/>'
    fait=''
    for i,L in r['f']:
        for q,c in(('v',(2,)),('r',(7,)),('e',(8,9,10,11,12,13))):
            if q in hl and q not in fait and i in c:o+=lum(q);fait+=q
        for n,(c,d) in enumerate(L):
            if not d:continue
            st=f' stroke="{INK}" stroke-width="{z*.42:.1f}"' if n==0 and i in(1,2,4,14,15,10,11,12,13,8,7) else ''
            o+=f'<path d="{d}" fill="{c}"{st}/>'
    return o+'</g>'
def petit(b,v,x,y,s,f=1,hl=''):return bat(b,v,f'translate({x} {y}) scale({s*f} {s}) translate(-80 -62)',s,hl)
def nuage(x,y,s):return f'<path transform="translate({x} {y}) scale({s})" d="M-26 7a7 7 0 0 1 1-14 10 10 0 0 1 17-6 12 12 0 0 1 21 4 8 8 0 0 1 12 16z" fill="#fff"/>'
def ile(x,y,s,f=1):return f'<g transform="translate({x} {y}) scale({s*f} {s})"><path d="M-54 0C-40-3-36-16-27-19-21-22-20-33-15-33-10-33-10-26-6-27-2-28-2-47 3-47 9-47 8-32 14-31 18-31 19-26 24-22 32-16 38-4 54 0z" fill="#3f9a5c"/><path d="M3-47C9-47 8-32 14-31 18-31 19-26 24-22 32-16 38-4 54 0H10C16-8 9-14 11-22 12-30 3-34 3-47zM-15-33C-10-33-10-26-6-27-8-18-4-12-8 0H-20C-14-8-17-14-15-20z" fill="#2c7a4b"/></g>'
def vag(y,c,a=2,l=20,x0=-10):
    return f'<path d="M{x0} {y}q{l/2} {-a} {l} 0'+f't{l} 0'*int(190/l)+f'V101H{x0}z" fill="{c}"/>'
def ciel():return '<rect width="160" height="100" fill="#8fd0ea"/><path d="M0 26q40-8 80 0t80 0V101H0z" fill="#b5e1ee"/><path d="M0 40q40-5 80 0t80 0V101H0z" fill="#dcf1f0"/>'
def refl(L,c='#fff',o=.55):return ''.join(f'<path d="M{x} {y}q{l/4} -1.600 {l/2} 0t{l/2} 0" stroke="{c}" stroke-opacity="{o}" stroke-width="1.400" stroke-linecap="round" fill="none"/>' for x,y,l in L)
def mer(h):return f'<rect y="{h}" width="160" height="{100-h}" fill="#1fa3b3"/>'+vag(h+9,'#178fa6',1.6,18)+vag(h+22,'#0f7995',2.2,24,-4)+vag(h+37,'#0b6482',2.8,32,-14)+refl([(8,h+6,10),(140,h+6,12),(12,h+30,14),(134,h+31,16),(4,h+46,14)])
def eau():return '<rect width="160" height="100" fill="#22adb6"/><path d="M-5 20q20-10 44-2t52-4 42 6 40-4v16q-20 8-42 0t-44 4-50-4-42 4z" fill="#35bcbf" opacity=".7"/><path d="M-5 68q24-8 48 0t46-2 44 4 40-4v18q-22 6-44 0t-44 2-48-2-42 2z" fill="#1a9dac" opacity=".7"/>'+refl([(6,12,12),(50,10,10),(136,14,12),(10,46,12),(60,60,12),(140,58,14),(20,84,14),(66,92,12),(132,90,14)])
def fl(d,c='#ffd21f',w=3.6):return f'<path d="{d}" fill="none" stroke="{INK if TR else "#0a4a5c"}" stroke-width="{w+2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def bouee(x,y,s=1):
    k=f' stroke="{INK}" stroke-width="1.200" stroke-linejoin="round"' if TR else ''
    return f'<g transform="translate({x} {y}) scale({s})"><ellipse cy="2" rx="9" ry="2.600" fill="#fff" opacity=".5"/><path d="M0-4V-25" stroke="{INK if TR else "#6b3d20"}" stroke-width="2" stroke-linecap="round"/><path d="M1-25l14 4.500-14 5z" fill="#f2382c"{k}/><path d="M-6-4h12L4 2q-4 1.600-8 0z" fill="#ff7a2f"{k}/></g>'
def souffle(x,y,s=1):   # rafales : traînées qui s'épaississent dans le sens du vent (vers le bas)
    return f'<g transform="translate({x} {y}) scale({s})" fill="#fff">'+''.join(f'<path d="M{a} {b}l1.700 {h}a1.700 1.700 0 0 1-3.400 0z"/>' for a,b,h in((-8,-10,19),(0,-16,27),(8,-10,19)))+'</g>'
def trace(d):return f'<path d="{d}" fill="none" stroke="#fff" stroke-width="2.200" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round"/>'
def ecume(d):return f'<path d="{d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>'
def s0(b):
    return ciel()+nuage(26,15,.7)+nuage(140,20,.45)+ile(26,45,.66)+ile(142,45,.34,-1)+mer(44)+bat(b,'0'+sf[b],hl='v')+ecume({'camakau':'M104 92q14 3 30 1M114 96.500q12 2 24 0','pahi':'M118 90q12 3 26 1M112 95q14 2 30 0','holopuni':'M112 89q12 3 26 1M112 94.500q14 2 28 0'}[b])
def s1(b):return eau()+ecume('M4 84q12 3 26 1M0 91q16 3 34 1')+bat(b,'1'+sf[b],hl='r')
def s2(b):
    s={'camakau':.56,'pahi':.52,'holopuni':.58}[b]
    return eau()+f'<path d="M80 54L54-2h52z" fill="#f2382c" opacity=".88" stroke="{INK}" stroke-width="1.200"/>'+souffle(80,20,.9)+petit(b,'2pres',117,38,s,hl='v')+petit(b,'2trav',42,58,s,-1,hl='v')+petit(b,'2larg',100,80,s,hl='v')
def s3(b):return ciel()+nuage(18,13,.5)+nuage(142,14,.45)+ile(138,47,.5)+mer(46)+bat(b,'3'+sf[b],hl='e')+ecume({'camakau':'M56 96q12 2 26 0','pahi':'M50 94q12 2 24 0M88 94.500q10 2 18 0','holopuni':'M66 96q12 2 26 0'}[b])
def s4(b):
    if b=='camakau':return ciel()+nuage(24,15,.65)+nuage(134,22,.45)+ile(134,51,.5)+ile(22,51,.32)+mer(50)+bat(b,'4','translate(3 6) scale(.96)',.96,'v')
    return eau()+trace('M24 94Q92 78 95 54 94 34 36 20')+bat(b,'4'+sf[b],'translate(95 58) scale(.86) translate(-80 -62)',.86,'v')+souffle(126,24)
def s5(b):return eau()+trace('M62 98L122 62 50 41 104 27 84 17')+souffle(36,26)+bouee(82,19,.72)+petit(b,'5a',95,80,{'camakau':.82,'pahi':.74,'holopuni':.84}[b],hl='r')
def s6(b):
    ch=f'<g transform="translate(41 31) scale(.72)"><path d="M-3-12.500h6M0-12v3M7-8.500l1.800-1.800" stroke="{INK}" stroke-width="2.800" stroke-linecap="round"/><circle r="9.500" fill="#fff" stroke="{INK}" stroke-width="2.400"/><path d="M0-5.500V0l3.800 2.600" stroke="#f2382c" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'
    # tout tient entre x 30-130 et y 21-79 : la vignette est très large, l'image de présentation presque carrée
    return ciel()+ch+nuage(118,29,.34)+ile(84,42,.5)+ile(122,42,.24,-1)+mer(41)+trace('M37 75L123 76 117 51 45 49z')+bouee(45,49,.5)+bouee(117,51,.5)+bouee(123,77,.75)+bouee(37,76,.75)+petit(b,'6a',80,71,{'camakau':.66,'pahi':.58,'holopuni':.68}[b],hl='vr')
S=[s0,s1,s2,s3,s4,s5,s6]
if __name__=='__main__':
    A={b:[f(b).replace('translate( ','translate(') for f in S] for b in sf};os.makedirs('svg',exist_ok=True)
    for b in sf:
        for i,x in enumerate(A[b]):open(f'svg/{b}_{i+1}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">{x}</svg>')
    js='// Dessins des leçons, une série par pirogue : Voile, Rame, Allure, Flotteur, Demi-tour, Zigzag, Tour. Produit par essais/apprendre/outils_svg (formes prises sur les modèles 3D du jeu), ne pas modifier à la main.\nconst LECONS_DESSINS='+json.dumps(A,ensure_ascii=False).replace('\\"',"'")+';\n'
    open('lecons_dessins.js','w').write(js);print(len(js)//1024,'ko')
    open('pl.html','w').write('<style>body{margin:0;background:#f6e6c4;display:grid;grid-template-columns:repeat(3,480px);gap:8px;padding:8px;width:1456px}img{width:480px;height:300px;border-radius:14px}</style>'+''.join(f'<img src="svg/{b}_{i}.svg">' for i in range(1,8) for b in sf))

import json,os
R={(a,b):r for a,b,r in json.load(open('formes.json'))}
sf={'camakau':'','pahi':'p','holopuni':'h'};INK='#2a1710'
TR=0
def bat(b,v,tr='',k=1):
    r=R[(b,v)];o=f'<g transform="{tr}">' if tr else '<g>'
    if r['eau']:o+=f'<path d="{r["eau"]}" fill="#06384a" opacity=".38"/>'
    w=.9/k
    if TR:o+=f'<path d="{r["sil"]}" fill="{INK}" stroke="{INK}" stroke-width="{w*1.9:.2f}" stroke-linejoin="round"/>'
    for i,L in r['f']:
        for n,(c,d) in enumerate(L):
            if not d:continue
            st=f' stroke="{INK}" stroke-width="{w*.5:.2f}" stroke-linejoin="round"' if TR and n==0 and i in(1,2,4,14,15,10,11,12,13,8) else ''
            o+=f'<path d="{d}" fill="{c}"{st}/>'
    return o+'</g>'
def petit(b,v,x,y,s,f=1):return bat(b,v,f'translate({x} {y}) scale({s*f} {s}) translate(-80 -62)',s)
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
def vent(x,y,s=1):return f'<g transform="translate({x} {y}) scale({s})">'+fl('M0-9V9M-6 3L0 9.500 6 3','#fff',3.8)+'</g>'
def ecume(d):return f'<path d="{d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>'
def s0(b):
    t={'camakau':'M140 44Q136 66 119 75M119.500 64.500L118 75.500l11-.5','pahi':'M137 48Q136 67 121 77M122 66.500l-1.500 11 11-.5','holopuni':'M136 48Q134 68 115 76M116.500 65.500l-2 11 11 .3'}[b]
    return ciel()+nuage(26,15,.7)+nuage(140,20,.45)+ile(26,45,.66)+ile(142,45,.34,-1)+mer(44)+bat(b,'0'+sf[b])+ecume({'camakau':'M104 92q14 3 30 1M114 96.500q12 2 24 0','pahi':'M118 90q12 3 26 1M112 95q14 2 30 0','holopuni':'M112 89q12 3 26 1M112 94.500q14 2 28 0'}[b])+fl(t)
def s1(b):
    a={'camakau':'M143 64V34M137 40l6-7 6 7M137 58l6 7 6-7','pahi':'M147 66V36M141 42l6-7 6 7M141 60l6 7 6-7','holopuni':'M144 64V34M138 40l6-7 6 7M138 58l6 7 6-7'}[b]
    return eau()+bat(b,'1'+sf[b])+ecume('M122 89q14 4 32 3M116 95q16 4 40 2')+fl(a)
def s2(b):
    z='<path d="M80 62L46-2h68z" fill="#f2382c" opacity=".88"/>'+(f'<path d="M80 62L46-2h68z" fill="none" stroke="{INK}" stroke-width="1.200"/>' if TR else '')
    s={'camakau':.72,'pahi':.66,'holopuni':.74}[b]
    return eau()+z+vent(80,22,1.15)+petit(b,'2pres',126,35,s)+petit(b,'2trav',31,54,s,-1)+petit(b,'2larg',110,84,s)
def s3(b):
    a={'camakau':'M68 20H44M50 13.500L43 20l7 6.500','pahi':'M66 24H42M48 17.500L41 24l7 6.500','holopuni':'M68 24H44M50 17.500L43 24l7 6.500'}[b]
    return ciel()+nuage(18,13,.5)+nuage(142,14,.45)+ile(138,47,.5)+mer(46)+bat(b,'3'+sf[b])+ecume({'camakau':'M56 96q12 2 26 0','pahi':'M50 94q12 2 24 0M88 94.500q10 2 18 0','holopuni':'M66 96q12 2 26 0'}[b])+fl(a)
def s4(b):
    if b=='camakau':return ciel()+nuage(24,15,.65)+nuage(134,22,.45)+ile(134,51,.5)+ile(22,51,.32)+mer(50)+bat(b,'4','translate(3 3) scale(.96)',.96)+fl('M42 90Q80 100 116 91M107 85l10.500 5.500L111 100')
    return eau()+fl('M24 94Q92 78 95 54 94 34 36 20M45.500 13L35 20l8 10')+bat(b,'4'+sf[b],'translate(95 58) scale(.86) translate(-80 -62)',.86)+vent(138,20,1.1)
def s5(b):return eau()+fl('M62 98L122 62 50 41 104 27 84 17',w=3)+vent(22,20,1.15)+bouee(82,19,.72)+petit(b,'5a',95,80,{'camakau':.82,'pahi':.74,'holopuni':.84}[b])
def s6(b):
    ch=f'<g transform="translate(20 16)"><path d="M-3-12.500h6M0-12v3M7-8.500l1.800-1.800" stroke="{INK}" stroke-width="2.800" stroke-linecap="round"/><circle r="9.500" fill="#fff" stroke="{INK}" stroke-width="2.400"/><path d="M0-5.500V0l3.800 2.600" stroke="#f2382c" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'
    return ciel()+ch+nuage(130,12,.42)+ile(80,31,.62)+ile(140,31,.28,-1)+mer(30)+fl('M34 88L128 92 138 52 34 48z',w=2.8)+bouee(34,48,.55)+bouee(138,52,.6)+bouee(130,92,.95)+bouee(30,90,.95)+petit(b,'6a',82,88,{'camakau':.82,'pahi':.72,'holopuni':.84}[b])
S=[s0,s1,s2,s3,s4,s5,s6]
def tout(tr):
    global TR;TR=tr
    return {b:[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">{f(b)}</svg>' for f in S] for b in sf}
if __name__=='__main__':
    for tr in(0,1):
        A=tout(tr);os.makedirs(f'svg{tr}',exist_ok=True);print('style',tr,sum(len(x) for L in A.values() for x in L)//1024,'ko')
        for b in sf:
            for i,x in enumerate(A[b]):open(f'svg{tr}/{b}_{i+1}.svg','w').write(x)
        open(f'pl{tr}.html','w').write('<style>body{margin:0;background:#f6e6c4;display:grid;grid-template-columns:repeat(3,480px);gap:8px;padding:8px;width:1456px}img{width:480px;height:300px;border-radius:14px}</style>'+''.join(f'<img src="svg{tr}/{b}_{i}.svg">' for i in range(1,8) for b in sf))

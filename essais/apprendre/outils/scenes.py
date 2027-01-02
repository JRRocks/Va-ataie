import json,os,sys
from comp import *
R={(a,b):(t,e) for a,b,t,e in json.load(open('traces.json'))}
sf={'camakau':'','pahi':'p','holopuni':'h'};TXT=['Voile','Rame','Vent','Équilibre','Demi-tour','Zigzag','Tour du lagon']
def bat(b,v,tr=''):
    t,e=R[(b,v)];return place(e+t,tr)
def petit(b,v,x,y,s,f=1):  # centre de la pirogue (80,~62 dans la vue) posé en x,y
    return bat(b,v,f'translate({x} {y}) scale({s*f} {s}) translate(-80 -62)')
def s0(b):
    k={'camakau':('M121 46Q116 70 86 72','M128 50l8 12M127 64l9-2-1-9'),'pahi':('M108 82Q100 90 92 84',''),'holopuni':('','')}[b]
    tire={'camakau':'M138 46Q134 66 118 74M118 64l-1.500 10.500 10.500-.5','pahi':'M134 50Q134 66 120 75M120.500 65l-1.500 10.500 10.500-.5','holopuni':'M134 50Q132 68 114 74M115.500 64l-2 10.500 10.500 0'}[b]
    return ciel(44)+nuage(26,16,.75)+nuage(138,24,.55,.9)+ile(28,44.5,.62)+ile(140,44.5,.34,-1)+mer(44)+bat(b,'0'+sf[b])+ecume({'camakau':'M104 91q14 3 30 1M112 95q12 2 26 0','pahi':'M118 88q12 3 26 1M112 93q14 2 30 0','holopuni':'M112 88q12 3 26 1M112 93q14 2 28 0'}[b])+fl(tire)
def s1(b):
    a={'camakau':'M143 64V34M137 40l6-7 6 7M137 58l6 7 6-7','pahi':'M146 66V36M140 42l6-7 6 7M140 60l6 7 6-7','holopuni':'M144 64V34M138 40l6-7 6 7M138 58l6 7 6-7'}[b]
    return mer(-12)+bat(b,'1'+sf[b])+ecume('M118 88q14 4 32 3M112 94q16 4 40 2')+fl(a)
def s2(b):
    z='<path d="M80 62L46 0h68z" fill="#ff4a3a" opacity=".82"/><path d="M80 62L46 0M80 62L114 0" stroke="#fff" stroke-width="1.200" stroke-dasharray="3 2.500" opacity=".8"/>'
    s={'camakau':.66,'pahi':.62,'holopuni':.68}[b]
    return eau()+z+vent(80,22,1.15)+petit(b,'2pres',124,36,s)+petit(b,'2trav',30,54,s,-1)+petit(b,'2larg',108,84,s)
def s3(b):
    a={'camakau':'M70 22H46M52 15.500L45 22l7 6.500','pahi':'M66 26H42M48 19.500L41 26l7 6.500','holopuni':'M70 26H46M52 19.500L45 26l7 6.500'}[b]
    return ciel(46)+nuage(20,13,.6)+nuage(140,12,.5)+ile(138,46.5,.5)+mer(46)+bat(b,'3'+sf[b])+ecume({'camakau':'M58 95q12 2 26 0','pahi':'M52 92.500q12 2 24 0M86 93q10 2 18 0','holopuni':'M66 95q12 2 26 0'}[b])+fl(a)
def s4(b):
    if b=='camakau':return ciel(50)+nuage(24,14,.7)+nuage(136,20,.5)+ile(134,50.5,.5)+ile(22,50.5,.3)+mer(50)+bat(b,'4','translate(8 6) scale(.9)')+fl('M44 88Q80 99 114 89M105 83.500l10 5-6 9.500')
    return eau()+fl('M26 94Q92 78 95 54 94 34 36 20M45.500 13L35 20l8 10')+bat(b,'4'+sf[b],'translate(95 58) scale(.8) translate(-80 -62)')+vent(136,20,1.1)
def s5(b):
    return eau()+fl('M66 97L122 62 52 41 102 27 84 17',w=2.6)+vent(24,18,1.1)+bouee(82,18,.68)+petit(b,'5a',97,80,{'camakau':.72,'pahi':.66,'holopuni':.74}[b])
def s6(b):
    return ciel(30)+'<g transform="translate(20 16)"><path d="M-3-12.500h6M0-12v3M7-8.500l1.800-1.800" stroke="#04262e" stroke-width="2.600" stroke-linecap="round"/><circle r="9.500" fill="#fff" stroke="#04262e" stroke-width="2.200"/><path d="M0-5.500V0l3.800 2.600" stroke="#c8401c" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'+nuage(128,9,.45)+ile(80,31,.62)+ile(140,31,.28,-1)+mer(30)+'<path d="M0 44Q80 32 160 44V100H0z" fill="#35c0bd" opacity=".35"/>'+fl('M34 88L128 92 138 52 34 48z',w=2.4)+bouee(34,48,.55)+bouee(138,52,.6)+bouee(130,92,.95)+bouee(32,90,.95)+petit(b,'6a',82,88,{'camakau':.72,'pahi':.66,'holopuni':.74}[b])
S=[s0,s1,s2,s3,s4,s5,s6]
if __name__=='__main__':
    os.makedirs('svg',exist_ok=True);tot=0
    for b in sf:
        for i,f in enumerate(S):
            x=svg(f(b),TXT[i]);tot+=len(x);open(f'svg/{b}_{i+1}.svg','w').write(x)
    print('total ko',tot//1024)
    h='<style>body{margin:0;background:#f6e6c4;display:grid;grid-template-columns:repeat(3,480px);gap:8px;padding:8px;width:1456px}img{width:480px;height:300px;border-radius:14px}</style>'+''.join(f'<img src="svg/{b}_{i}.svg">' for i in range(1,8) for b in sf)
    open('pl.html','w').write(h)

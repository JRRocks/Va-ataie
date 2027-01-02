import json,sys,os
from trace import trace
from concurrent.futures import ProcessPoolExecutor
def T(b,v):return trace(f'{b}_{v}.png',13,(.8 if v[0] in'0134' else .95),(11 if v[0] in'0134' else 12))
def E(b,v):
    s=trace(f'{b}_{v}_eau.png',4,1.1,14);return f'<g opacity=".38">{s}</g>' if s else ''
def job(a):return a,T(*a),E(*a)
g=lambda i,a,b,*m:f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{a}"/>'+''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in m)+f'<stop offset="1" stop-color="{b}"/></linearGradient>'
def nuage(x,y,s,o=1):return f'<g transform="translate({x} {y}) scale({s})" opacity="{o}"><path d="M-24 6c-5 0-6-7 0-8 0-7 9-9 12-5 3-8 16-8 18 0 5-4 12 0 11 5 6 0 7 8 1 8z" fill="#fff"/><path d="M-24 6c-4 0-5-4-3-6 6 4 12 1 16 3 8-3 13 2 20 0 5 2 7 0 11-1 3 2 1 4-2 4z" fill="#c9dfe8"/></g>'
# île haute, arêtes et versants à l'ombre
def ile(x,y,s,f=1):return f'<g transform="translate({x} {y}) scale({s*f} {s})"><path d="M-52 0c7-2 11-8 17-10 5-7 9-9 12-18l4-3 4 7 5-2 6-17 4-4 5 12 6 5 5-3 6 11 9 7c5 6 12 11 21 15z" fill="#4f9a5b"/><path d="M-19-31l4 7 1 9-4 15h-9l4-12zM1-47l5 12-1 12 4 9-2 14h-12l5-16-3-9zM22-27l6 11 2 8 7 8H20l1-10-3-8z" fill="#35784a"/><path d="M-19-31l-3 14-5 9-4 1 8-20zM1-47l-3 16-6 8-3 11-2-1 4-15 6-15zM22-27l-4 9-5 4 2-10z" fill="#7cbd72"/><path d="M-56 1q56-5 112 0v1h-112z" fill="#f0dfae"/></g>'
def ciel(h):return f'<rect width="160" height="{h+1}" fill="url(#ci)"/>'
def mer(h):
    o=f'<rect y="{h}" width="160" height="{100-h}" fill="url(#me)"/><path d="M0 {h}h160v1.200H0z" fill="#0f6f8c"/>'
    import random;r=random.Random(h);y=h+3.
    while y<99:
        k=(y-h)/(100-h);n=int(9-5*k)
        for _ in range(n):
            x=r.uniform(-5,155);l=4+r.uniform(5,16)*k+2;e=.25+1.1*k
            o+=f'<path d="M{x:.1f} {y:.1f}q{l/2:.1f}-{e*1.6:.1f} {l:.1f} 0q-{l/2:.1f}-{e*.5:.1f}-{l:.1f} 0z" fill="{r.choice(["#8fdcd8","#0d7f96","#0d7f96"])}" opacity=".75"/>'
        y+=2.5+5*k
    return o
def eau():
    import random;r=random.Random(5);o='<rect width="160" height="100" fill="url(#la)"/>'
    for _ in range(46):
        x,y=r.uniform(-4,156),r.uniform(2,98);l=r.uniform(7,15);o+=f'<path d="M{x:.1f} {y:.1f}q{l/2:.1f}-1.800 {l:.1f} 0q-{l/2:.1f}-.6-{l:.1f} 0z" fill="{r.choice(["#7fe0d6","#128da0"])}" opacity=".6"/>'
    return o
DEFS='<defs>'+g('ci','#3f9fd6','#e6f4f2',(.6,'#a9d9ec'))+g('me','#1688a2','#0a5a78',(.35,'#149aa9'))+g('la','#1a9db0','#1fb0b4')+'</defs>'
def fl(d,c='#ffd93b',w=3.2):return f'<path d="{d}" fill="none" stroke="#08323b" stroke-opacity=".45" stroke-width="{w+1.8}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def bouee(x,y,s=1):return f'<g transform="translate({x} {y}) scale({s})"><ellipse cx="0" cy="1.500" rx="8" ry="2.200" fill="#fff" opacity=".55"/><path d="M0-4V-24" stroke="#5a3a20" stroke-width="1.500"/><path d="M.5-24c4-2 7 2 12 0v8c-5 2-8-2-12 0z" fill="#ff4f3e"/><path d="M6-23.600c2 .7 4 .5 6.500-.4v8c-2.500.9-4.500 1-6.500.3z" fill="#cf3326"/><path d="M-5-3.500h10L3.600 1.500q-3.600 1.500-7.200 0z" fill="#ff7a3c"/><path d="M1.500-3.500H5L3.600 1.500q-1 .6-2.600.8z" fill="#cf4a1c"/></g>'
def vent(x,y,s=1):return f'<g transform="translate({x} {y}) scale({s})">'+fl('M0-9V9M-6 3L0 9.500 6 3','#fff',3.6)+'</g>'
def svg(c,t=''):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" role="img" aria-label="{t}">{DEFS}{c}</svg>'
def place(s,tr):return f'<g transform="{tr}">{s}</g>'
def ecume(d,w=1.6,o=.9):return f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{w}" stroke-linecap="round" opacity="{o}"/>'
def main():
    BB=['camakau','pahi','holopuni'];sf={'camakau':'','pahi':'p','holopuni':'h'};jobs=[]
    for b in BB:
        x=sf[b];jobs+=[(b,v) for v in['0'+x,'1'+x,'3'+x,'4'+x,'2pres','2trav','2larg','5a','6a']]
    with ProcessPoolExecutor(3) as ex:R={a:(t,e) for a,t,e in ex.map(job,jobs)}
    json.dump([[*a,*r] for a,r in R.items()],open('traces.json','w'))
if __name__=='__main__':main()

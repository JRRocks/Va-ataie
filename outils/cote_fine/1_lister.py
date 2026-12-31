from grille import R
import urllib.request,re,concurrent.futures as cf,json,sys
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def get(u):
    for _ in range(4):
        try: return urllib.request.urlopen(u,timeout=30).read().decode()
        except Exception as e: x=e
    return ''
def pre(p): return re.findall(r'<Prefix>([^<]*)</Prefix>',get(B+'?list-type=2&delimiter=/&prefix='+p))[1:]
S=[]
with cf.ThreadPoolExecutor(24) as ex:
  for T in [R['tuile']]:
    ys=pre(f'sentinel-s2-l2a-cogs/{T}/'); ms=sum(ex.map(pre,ys),[]); sc=sum(ex.map(pre,ms),[]); print(T,len(sc),ys[:1],ys[-1:])
    def info(p):
        n=p.rstrip('/').split('/')[-1]
        try: j=json.loads(get(B+p+n+'.json')); q=j['properties']; return [p+n if 0 else p,n,q.get('eo:cloud_cover'),q.get('proj:bbox') ,j.get('bbox')]
        except Exception: return [p,n,None,None,None]
    S+=list(ex.map(info,sc))
S.sort(key=lambda s:(s[2] is None,s[2])); json.dump(S,open('scenes.json','w'))
for s in S[:8]: print(s)
print(len(S))

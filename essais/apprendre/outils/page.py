import json
from scenes import *
NOM={'camakau':['Voile','Rame','Vent','Flotteur','Demi-tour','Zigzag','Tour du lagon'],'pahi':['Voiles','Rame','Vent','Équilibre','Demi-tour','Zigzag','Tour du lagon'],'holopuni':['Voile','Rame','Vent','Balanciers','Demi-tour','Zigzag','Tour du lagon']}
N={b:[open(f'svg/{b}_{i+1}.svg').read().replace(DEFS,'') for i in range(7)] for b in sf}
D=open('/home/user/Va-ataie/sources/interface/dessins.js').read()
H='''<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nouveaux dessins « Apprendre »</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6e6c4;color:#04262e;font:600 16px system-ui,sans-serif;padding:12px;max-width:620px;margin:auto}h1{font-size:22px;text-align:center;margin:4px 0 12px}
.r{display:flex;gap:8px;margin-bottom:10px}.r button{flex:1;min-height:48px;border:2px solid transparent;border-radius:12px;background:#fff;color:inherit;font:inherit;cursor:pointer}.r .on{background:#36c3bd;border-color:#04262e}
.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.t{padding:0;border:0;border-radius:14px;overflow:hidden;background:#fff;color:inherit;font:inherit;cursor:pointer}.t svg{display:block;width:100%;height:auto;aspect-ratio:8/5}.t span{display:block;padding:8px 4px}.t.grand{grid-column:1/-1}p{font-weight:400;text-align:center}button:focus-visible{outline:3px solid #c8401c}
</style><svg width="0" height="0" style="position:absolute" aria-hidden="true">@DEFS</svg><h1>Apprendre</h1><div class="r" id="a"></div><div class="r" id="b"></div><div class="g" id="g"></div><p>Touche un dessin pour l’agrandir.</p>
<script>@D</script><script>const N=@LES,NOM=@NOM;let b='camakau',v=1,z=-1;const q=i=>document.getElementById(i);
function f(){q('a').innerHTML=[[1,'Nouveaux dessins'],[0,'Dessins actuels']].map(([k,t])=>`<button data-v="${k}" aria-pressed="${k===v}" class="${k===v?'on':''}">${t}</button>`).join('');q('b').innerHTML=['camakau','pahi','holopuni'].map(k=>`<button data-b="${k}" aria-pressed="${k===b}" class="${k===b?'on':''}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('');
const A=DESSINS.LD(b);q('g').innerHTML=NOM[b].map((t,i)=>`<button class="t ${i===6||i===z?'grand':''}" data-i="${i}">${v?N[b][i]:`<svg viewBox="0 0 160 100">${A[i]}</svg>`}<span>${t}</span></button>`).join('')}
document.onclick=e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;if(d.v)v=+d.v;if(d.b)b=d.b;if(d.i)z=z===+d.i?-1:+d.i;f()};f()</script></html>'''
open('apercu_apprendre.html','w').write(H.replace('@DEFS',DEFS).replace('<script>@D<','<script>'+D+'<').replace('@NOM',json.dumps(NOM,ensure_ascii=False)).replace('@LES',json.dumps(N,ensure_ascii=False).replace('</','<\\/')))

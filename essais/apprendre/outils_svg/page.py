import json,sys
import scenes as Z
sys.argv=['x']
t=open('../lg/page.py').read();NOM=eval(t[t.index("NOM={")+4:t.index("\nN={")])
D=open('/home/user/Va-ataie/sources/interface/dessins.js').read();N=[Z.tout(0),Z.tout(1)]
H=t[t.index("H='''")+5:t.index("'''\nopen")]
H=H.replace("Nouveaux dessins « Apprendre »","Styles SVG pour « Apprendre »").replace('<svg width="0" height="0" style="position:absolute" aria-hidden="true">@DEFS</svg>','')
H=H.replace("let b='camakau',v=1,","let b='camakau',v=1,").replace("[[1,'Nouveaux dessins'],[0,'Dessins actuels']]","[[1,'A. Aplats'],[2,'B. Avec trait'],[0,'Actuel']]").replace("v?N[b][i]","v?N[v-1][b][i]")
i=H.index("<script>@D<");H=H.replace("<script>@D<","<script>"+D+"<").replace("@LES",json.dumps(N,ensure_ascii=False).replace('</','<\\/')).replace("@NOM",json.dumps(NOM,ensure_ascii=False))
assert '@' not in H.split('const N=')[0][-50:];open('apercu_styles.html','w').write(H)

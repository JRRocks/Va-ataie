
// Ciel, nuages, pluie, lumière : montre l'état du moteur météo (meteo.js) en navigation libre. Les leçons gardent le ciel de monde.js.
const TUILE = 60;                                                    // maille de la carte d'air envoyée à l'eau, m
function creerCiel(scene, monde, leger, sol, amb) {
  const U = monde.U, V3 = (a, b, c) => new THREE.Vector3(a, b, c), W = { astre: { value: V3(0, 1, 0) }, lune: { value: V3(0, -1, 0) }, cirrus: { value: 0 }, alto: { value: 0 }, voile: { value: 0 }, strato: { value: 0 }, gris: { value: 0 }, event: { value: new THREE.Vector3() }, phase: { value: 0 }, clair: { value: V3(1, 1, 1) }, ombre: { value: V3(.5, .5, .6) }, derA: { value: new THREE.Vector2() }, derC: { value: new THREE.Vector2() }, vert: { value: 0 }, dirV: { value: new THREE.Vector2(-1, 0) }, dec: { value: new THREE.Vector2() } };
  const UU = { ...U, ...W }, racine = new THREE.Group(); racine.visible = false; scene.add(racine); const hors = o => { o.layers.set(1); o.frustumCulled = false; racine.add(o); return o; };
  let M = null, actif = false, tps = 0;

  // ---------- voûte : Soleil, nuages en couche ; étoiles et Lune : nuit.js ----------
  const voute = hors(new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: UU,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: GLSL_CIEL + `varying vec3 d;uniform sampler2D tex;uniform float t,cirrus,alto,voile,strato,gris,phase,vert;uniform vec3 astre,lune,clair,ombre,event;uniform vec2 derA,derC,dirV;
    float n(vec2 p){return texture2D(tex,p).b;}
    vec3 arc(float x){return clamp(vec3(1.-abs(x-.05)*1.9,1.-abs(x-.45)*2.6,1.-abs(x-.9)*2.4),0.,1.);}
    void main(){vec3 v=normalize(d);vec3 c=ciel(v);float y=v.y,bas=smoothstep(.0,.09,y);
      float as=dot(v,astre);float D=smoothstep(mix(.99966,.99984,smoothstep(.05,.3,astre.y)),mix(.99973,.99989,smoothstep(.05,.3,astre.y)),as);
      vec3 cd=mix(vec3(1.,.90,.70)*4.,vec3(1.9,.62,.10),1.-smoothstep(.0,.22,astre.y));cd=mix(cd,vec3(.05,1.5,.45),vert*smoothstep(.0,.006,v.y-astre.y-.012));c=mix(c,cd,D*step(-.0015,y));
      if(y>.0){vec2 p=v.xz/(y+.10);vec3 dl=lune.y>.05&&astre.y<.0?lune:astre;float ag=acos(clamp(dot(v,dl),-1.,1.))*57.296,fort=dl==astre?1.:.34*phase;
        if(cirrus>.01){vec2 q=(p+derC)*mat2(.86,.5,-.5,.86);q.y+=(n(q*.05)-.5)*.8;float f=n(vec2(q.x*.11,q.y*.9))*.55+n(vec2(q.x*.31+.4,q.y*2.3))*.45;float o=cirrus*smoothstep(mix(.50,.46,cirrus),mix(.86,.72,cirrus),f+.22*(n(q*.045+.3)-.5))*smoothstep(.42,.66,n(q*.05+.7));float fi=smoothstep(.55,.95,cirrus);if(fi>.01){vec2 w=q;w.y+=(n(q*vec2(.045,.035)+.6)-.5)*1.1;float g=n(vec2(w.x*.10+.3,w.y*2.3))*.6+n(vec2(w.x*.33,w.y*5.7))*.4;float o2=smoothstep(.47,.82,g)*smoothstep(.46,.66,n(vec2(q.x*.07,q.y*.15)+.2));o=max(o*(.50+.75*smoothstep(.35,.65,g)*fi+.5*(1.-fi)),o2*.85*fi);}c=mix(c,clair*.98,o*bas*.9);}
        if(event.z>.01){float da=atan(sin(atan(v.x,-v.z)-event.x),cos(atan(v.x,-v.z)-event.x));float a=atan(y+.03,da),r=length(vec2(da,y));float f=n(vec2(a*.42,r*.05+.1))*.6+n(vec2(a*1.1,r*.12))*.4;c=mix(c,clair*.95,event.z*smoothstep(.45,.75,f)*smoothstep(1.9,.2,r)*smoothstep(.0,.05,y)*.8);}
        if(voile>.01){c=mix(c,mix(clair,vec3(dot(c,vec3(.33)))*1.3,.5)*.82,voile*.42*bas);
          float h=(ag-21.6)/1.5;vec3 hc=arc(h*.55+.25);float hi=exp(-pow(max(-h,0.)*2.6,2.))*exp(-max(h,0.)*.75);c+=voile*fort*hi*mix(vec3(1.),hc*1.5,.55)*.34*clair*bas;c*=1.-.10*voile*smoothstep(21.5,19.5,ag)*smoothstep(8.,18.,ag);
          float el=asin(clamp(dl.y,-1.,1.)),az=atan(v.x*dl.z-v.z*dl.x,v.x*dl.x+v.z*dl.z)*57.296*cos(el);if(el<.75){float ph=exp(-pow((abs(az)-22.5)/1.3,2.)-pow((asin(y)-el)*57.296/1.1,2.));c+=voile*fort*ph*mix(vec3(1.),arc((abs(az)-21.5)/2.5),.6)*1.2*clair;}}
        if(alto>.01){vec2 q=p+derA;float b=smoothstep(.35,.62,n(q*.05+.2)*.6+n(q*.13)*.4);b=max(b,.95*exp(-ag*ag/260.)*step(.7,alto)*step(fort,.5));float g=n(q*mat2(1.25,.35,-.6,1.5))*.72+n(q*3.1)*.28;float o=alto*b*smoothstep(.46,.60,g);c=mix(c,mix(clair,ombre*1.35,smoothstep(.60,.78,g)*.6),o*bas*.93);
          float co=alto*b*fort;c+=co*clair*(.55*exp(-pow(ag/2.4,2.))+.30*exp(-pow((ag-3.6)/.75,2.))*vec3(1.,.55,.32)+.13*exp(-pow((ag-5.2)/.9,2.))*vec3(.5,.9,.75)+.10*exp(-pow((ag-6.8)/.7,2.))*vec3(1.,.55,.4))*(fort<.5?6.:.5);}
        if(gris>.01){vec2 q=p+derA*.6;float g=n(q*.13)*.6+n(q*vec2(.31,.47))*.4;float uni=smoothstep(.85,.98,gris);vec3 k=cH*mix(mix(.62,1.05,smoothstep(.34,.68,g)),.80+.10*(n(q*.05+.3)-.5)+.05*(g-.5),uni);k*=.74+.26*smoothstep(.45,.0,y);k+=clair*.55*exp(-pow(ag/9.,2.))*fort*(1.-smoothstep(.75,1.,gris)*.7);c=mix(c,k,gris*smoothstep(-.02,.10,y)*.97);}
        if(strato>.01){vec2 q=v.xz/(y+.055)*.55+derA*1.4;vec2 r=vec2(dot(q,dirV),dot(q,vec2(-dirV.y,dirV.x)));float s=.5+.5*sin(r.x*4.6+n(q*.11)*9.+n(q*.33)*3.);float g=s*.5+n(q*.42)*.32+n(q*1.3)*.18;float o=strato*smoothstep(.16,.36,g);c=mix(c,mix(clair*.93,ombre*.92,smoothstep(.34,.82,g)),o*smoothstep(-.01,.05,y));}
      }
      gl_FragColor=vec4(c,1.);${FIN}}` })));
  voute.renderOrder = -10;

  // ---------- nuages en volume : boules floues, posées une à une ----------
  const NB = leger ? 1100 : 2300, geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const A = ['a', 'b', 'c'].map(k => { const q = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4); q.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, q); return q; });
  // a : x, y, z, taille · b : aplatissement, base, hauteur du nuage, opacité · c : reflet vert, noirceur, graine, éclair (négatif : bord lisse)
  const nuages = hors(new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: UU,
    vertexShader: `attribute vec4 a,b,c;uniform vec2 dec;varying vec2 q;varying vec4 B,C;varying float wy,dist,E;varying vec3 vd;void main(){q=position.xy;E=clamp(a.w/55.,1.,2.6);B=b;C=c;vec3 P=a.xyz;P.xz+=dec;wy=P.y+position.y*a.w*b.x;vec4 m=viewMatrix*vec4(P,1.);m.xy+=position.xy*vec2(a.w,a.w*b.x);dist=length(m.xyz);vd=(vec4(m.xyz,0.)*viewMatrix).xyz;gl_Position=projectionMatrix*m;if(b.w<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: GLSL_CIEL + `uniform sampler2D tex;uniform vec3 clair,ombre,astre,lune;uniform float t;varying vec2 q;varying vec4 B,C;varying float wy,dist,E;varying vec3 vd;
    float tx(vec2 p){return texture2D(tex,p).b;}
    void forme(){                                                    // C.w = -2 : lentille en assiettes empilées ; -3 : enclume, C.z = côté où elle s'étire (-1 à 1)
      vec3 V=normalize(vd),co=vec3(0.);float o=0.;
      if(C.w>-2.5){for(int i=0;i<3;i++){float f=float(i),X=(q.x-.10*sin(C.z*9.+f*2.4))/(i==0?.50:i==1?.86:.72),y=q.y-.42+f*.33+.05*X*sin(C.z*7.),m=max(1.-X*X,0.),ht=.44*pow(m,1.15),bs=-.20*pow(m,1.6);
          float e=smoothstep(0.,.13,ht-y)*smoothstep(0.,.11,y-bs)*smoothstep(.02,.45,m),h=clamp((y-bs)/(ht-bs+.01),0.,1.);float u=smoothstep(.12,1.0,h+.25*(tx(vec2(X*.10+C.z,y*.9))-.5));
          vec3 k=mix(ombre*1.02,clair,u);float t2=e+o*(1.-e);if(t2>.001)co=(k*e+co*o*(1.-e))/t2;o=t2;}
        if(o>.01){float g=pow(max(dot(V,soleil),0.),24.);co+=clair*g*.3;}}
      else{float x0=-.34*C.z,dx=q.x-x0,ex=dx>0.?1.-x0:1.+x0,X=clamp(abs(dx)/ex,0.,1.);float sg=dx>0.?1.:-1.;
        float n1=tx(vec2(q.x*.22+sg*.1,q.y*.9)),n2=tx(vec2(q.x*.5+.3,q.y*2.3)),n3=tx(vec2(q.x*.9,.4)),tp=.62-.10*X*X+.07*(n3-.5),bs=mix(-.95,.30,pow(X,.60))+.22*(n3-.5);
        o=smoothstep(0.,.16,tp-q.y)*smoothstep(-.06,.30,q.y-bs+(n1-.5)*.45)*(1.-smoothstep(.62,1.,X+.30*(n2-.5)))*mix(1.,.62+.7*n2,smoothstep(.3,.95,X));
        float h=clamp((q.y-bs)/(tp-bs+.01),0.,1.);co=mix(mix(ombre*.92,ombre*1.25,X),clair,smoothstep(.10,.80,h*.75+.40*(n1*.6+n2*.4)-.05));co+=vec3(.75,.80,1.)*max(C.x,0.);}
      o*=B.w;if(o<.004)discard;co=mix(co,ciel(normalize(vec3(V.x,max(V.y,.01),V.z))),1.-exp(-pow(dist/6800.,1.5)));gl_FragColor=vec4(co,o);${FIN}}
    void main(){if(C.w<-1.5){forme();return;}float r=length(q);if(r>1.)discard;float s=C.z,li=step(C.w,-.5),gr=E,n=texture2D(tex,q*.09*gr+s).b*.55+texture2D(tex,q*.25*gr+s*1.7+t*.0006).b*.30+texture2D(tex,q*.62*gr+s*.7).b*.15;
      float o=mix(smoothstep(.0,.26,(1.-r)*1.5-n*.95),smoothstep(0.,.45,1.-r)*.9,li);float h=clamp((wy-B.y)/B.z,0.,1.);o*=smoothstep(-.05,.07,(wy-B.y)/B.z+(n-.5)*.10)*B.w;if(o<.004)discard;
      vec3 N=normalize(vec3(q*.8+(n-.5)*1.1,sqrt(max(1.-r*r,.02))));vec3 S=(viewMatrix*vec4(soleil,0.)).xyz;float l=dot(N,S)*.5+.5;
      float k=smoothstep(.14,1.12,l*.60+pow(h,.7)*.52-(n-.5)*.62);vec3 co=mix(ombre*(1.-.72*C.y*(1.-.55*h)),clair*(1.-.42*C.y),k*(1.-.35*C.y));
      co=mix(co,vec3(.22,.80,.68)*dot(clair,vec3(.36)),C.x*(1.-smoothstep(.12,.72,h))*.95);
      vec3 V=normalize(vd);float g=pow(max(dot(V,soleil),0.),24.);co+=clair*g*(1.-o)*mix(.22,1.1,smoothstep(.55,1.,h));co+=vec3(.75,.80,1.)*max(C.w,0.)*(1.3-.5*r);
      co=mix(co,ciel(normalize(vec3(V.x,max(V.y,.01),V.z))),1.-exp(-pow(dist/6800.,1.5)));gl_FragColor=vec4(co,o);${FIN}}` })));
  nuages.renderOrder = 5;
  const h1 = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  // boules d'un cumulus, une fois pour toutes : [x, y (0 à 1), z, taille]
  const modele = (n, g, tour) => Array.from({ length: n }, (_, i) => { const y = tour ? h1(i, g) ** .75 : h1(i, g) ** 1.5 * .75, l = tour ? .62 - .22 * y + .16 * Math.sin(y * 9 + g) : (1 - y * .8) * .72, a = h1(i, g + 1) * 6.283, d = Math.sqrt(h1(i, g + 2)) * l; return [Math.cos(a) * d, y, Math.sin(a) * d, (tour ? .50 - .14 * y - .10 * h1(i, g + 3) : .50 - .16 * h1(i, g + 3) - .12 * d)]; });
  const NC = leger ? 26 : 46, NPC = leger ? 9 : 14, CUM = Array.from({ length: NC }, (_, i) => ({ u: h1(i, 1), w: h1(i, 2), g: h1(i, 3), k: .7 + h1(i, 4) * .7, m: modele(NPC, i + 7) })), LONG = 7400;
  const RUE = modele(8, 71).map(p => [p[0] * .78, p[1] * .7, p[2] * .58, p[3]]).sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2])), TOUR = [0, 1, 2, 3].map(i => modele(leger ? 32 : 60, i * 3 + 90, true)), PETIT = modele(12, 55); let L = [], nb = 0, ordre = null, triT = 0;
  const poser = (x, y, z, s, pl, base, haut, al, ver, noir, gr, ec) => { if (nb < NB && al > .01) { const q = L[nb] || (L[nb] = []); q[0] = x; q[1] = y; q[2] = z; q[3] = s; q[4] = pl; q[5] = base; q[6] = haut; q[7] = al; q[8] = ver; q[9] = noir; q[10] = gr; q[11] = ec; nb++; } };
  const bloc = (m, x, z, l, base, haut, al, ver, noir, gr, ec = 0) => { const co = Math.cos(gr * 6), si = Math.sin(gr * 6); m.forEach((p, i) => poser(x + (p[0] * co - p[2] * si) * l, base + p[1] * haut + p[3] * l * .32, z + (p[0] * si + p[2] * co) * l, p[3] * l, .86, base, haut + l * .3, al, ver, noir.length ? mel(noir[0], noir[1], Math.min(1, p[1] * 1.6)) : noir, gr + i * .137, ec * (.15 + .85 * h1(i, 77) ** 2))); };
  const vert = [];                                                   // îles à lagon proches
  const lagonDessous = (x, z) => { let v = 0; for (const I of vert) v = Math.max(v, 1 - doux(I.r * .75, I.r * 1.15, Math.hypot(x - I.x, z - I.z))); return v * U.jour.value * doux(.25, .55, W.astre.value.y); };
  // Contour des nuages vu autour du Soleil, par secteur : r = où le bord s'arrête (en 0,9 rad), g = creux du bord, d'où sort un rayon.
  const NR = 128, bordT = new THREE.DataTexture(new Uint8Array(NR * 4), NR, 1), bord = new Float32Array(NR); bordT.wrapS = THREE.RepeatWrapping; bordT.magFilter = bordT.minFilter = THREE.LinearFilter;
  function contour(P) {
    const S = W.astre.value, h = Math.hypot(S.x, S.z) + 1e-6, ex = -S.z / h, ez = S.x / h, l = []; bord.fill(0);
    const F = [-ez * S.y, ez * S.x - ex * S.z, ex * S.y];
    for (let i = 0; i < nb; i++) { const q = L[i]; if (q[7] < .4) continue; const a = q[0] - P.x, b = q[1] - 3, c = q[2] - P.z, d = Math.hypot(a, b, c), k = (a * S.x + b * S.y + c * S.z) / d; if (k < .75) continue; const R = q[3] * .72 / d, r = Math.acos(Math.min(1, k)); l.push([r - R, r, R, Math.atan2(a * ex + c * ez, -(a * F[0] + b * F[1] + c * F[2]))]); }
    l.sort((a, b) => a[0] - b[0]);
    for (const [pres, r, R, p] of l) for (let j = 0; j < NR; j++) { const t = ang((j + .5) / NR * 2 * Math.PI - Math.PI - p), s = r * Math.sin(t); if (Math.abs(s) > R) continue; const w = Math.sqrt(R * R - s * s), m = r * Math.cos(t); if (m + w > bord[j] && m - w < bord[j] + .03) bord[j] = m + w; }
    const D = bordT.image.data; for (let j = 0; j < NR; j++) { let m = 0; for (let k = -9; k <= 9; k++) m += bord[(j + k + NR) % NR] / 19; D[j * 4] = borne(bord[j] / .9 * 255, 0, 255); D[j * 4 + 1] = 255 * doux(-.10, .16, (m - bord[j]) / (m + .02)); } bordT.needsUpdate = true;
  }
  let couvreSoleil = 0;
  function remplir(P) {
    nb = 0; const p = M.p, { x: dx, z: dz } = M.dir, S = W.astre.value, jourIle = doux(10, 13, M.heure) * (1 - doux(16, 18.3, M.heure)); couvreSoleil = 0; const V = [];
    const cache = (x, y, z, l) => { const a = x - P.x, b = y - 3, c = z - P.z, q = Math.hypot(a, b, c), k = (a * S.x + b * S.y + c * S.z) / q; if (k > 0) { const e = Math.acos(Math.min(1, k)) * q / l; if (e < 1.1) couvreSoleil = Math.max(couvreSoleil, 1 - doux(.5, 1.1, e)); } };
    for (const c of M.cellules) {
      const k = Math.sqrt(borne(c.i * 1.1, 0, 1)), H = c.haut * mel(.35, 1, doux(0, .3, c.age / c.vie)), m = TOUR[c.graine % 4], noir = c.type === 'virga' ? .35 : c.force > 4 ? .95 : .6, g = (c.graine % 997) / 997; bloc(m, c.x, c.z, c.R * 1.55, c.base, H, k, 0, c.orage ? [1.28, .12] : noir, g, c.eclair * (.5 + .5 * Math.sin(M.t * 60))); cache(c.x, c.base + H * .4, c.z, c.R); V.push([c.x, c.z, c.R * 1.25, .95 * k]);
      if (c.orage) {                                                 // enclume : une seule nappe de glace, étirée par le vent d'altitude (vers l'est, comme les cirrus), à plat vue de loin, ronde vue d'en dessous
        const e = doux(.12, .29, c.age / c.vie) * k, a = c.x - P.x, b = c.z - P.z, d = Math.hypot(a, b) + 1, cote = -b / d * .97 - a / d * .22, el = c.base + H, pl = mel(.30, .75, doux(.5, 1.4, el / d)), T = c.R * 3.7 * (.35 + .65 * e); if (e > .02) poser(c.x + T * .34 * .97 - a / d * c.R * .5, el - T * pl * .16, c.z - T * .34 * .22 - b / d * c.R * .5, T, pl, 0, 1, e * .97, c.eclair * .3, 0, cote, -3);
      }
      if (c.force > 4) { const n = 17; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2.3, q = c.R * 1.22, X = dx * Math.cos(a) - dz * Math.sin(a), Z = dz * Math.cos(a) + dx * Math.sin(a); poser(c.x + X * q, 118 + 10 * Math.sin(i * 2.2), c.z + Z * q, c.R * .34, .26, 84, 90, k * .92 * Math.cos(a * .75), 0, 1.15, h1(i, 31), -1); } }   // rouleau sombre au-dessus du front
    }
    if (M.tenu?.soleil && S.y > .1) {                                // fiche « rayons » : un nuage tenu devant le Soleil
      const b = 235, k = (b + 75) / S.y, x = P.x + S.x * k, z = P.z + S.z * k, n = Math.hypot(S.x, S.z), ux = -S.z / n, uz = S.x / n; [[-.95, 1], [0, 2], [.9, 3]].forEach(([d, i]) => bloc(CUM[i].m, x + ux * d * 170, z + uz * d * 170, 150 - 35 * Math.abs(d), b, 135 - 40 * Math.abs(d), 1, 0, .5, h1(i, 51))); cache(x, b + 75, z, 150); V.push([x, z, 190, .8]);
    }
    const SX = M.saut.x, SZ = M.saut.z, Q = { x: P.x - SX, z: P.z - SZ };
    if (p.rues > .5) {                                               // rues : files serrées de petits cumulus, tous les 380 m, qui glissent dans le vent
      const kr = 2 * p.rues - 1, NF = leger ? 5 : 7, N = leger ? 24 : 31, L2 = 5600, bP = -Q.x * dz + Q.z * dx, aP = Q.x * dx + Q.z * dz, av = (M.der.x * dx + M.der.z * dz) * .92, f0 = Math.round(bP / 380) - (NF >> 1);
      for (let f = f0; f < f0 + NF; f++) for (let i = 0; i < N; i++) {
        const g = h1(i, 61 + (f & 63)), g2 = h1(i, 131 + (f & 63)); if (g2 < .12) continue; const a = (((i + g * .7) / N * L2 + f * 97 + av - aP) % L2 + L2) % L2 - L2 / 2, b = f * 380 + 190 + (g2 - .5) * 44 + 16 * Math.sin((a + aP - av) / 420 + f), x = (aP + a) * dx - b * dz + SX, z = (aP + a) * dz + b * dx + SZ;
        const l = (74 + 58 * g) * p.taille * 1.2, al = kr * (1 - doux(.78, 1, Math.abs(a) / L2 * 2)) * Math.min(1, p.cum * 1.1) * (1 - doux(.8, 1, Math.abs(b - bP) / (NF * 190))), bs = 226 + 8 * g; if (al < .02) continue; bloc(RUE.slice(i % 2, (leger ? 5 : 6) + i % 2), x, z, l, bs, l * .55, al, lagonDessous(x, z), .16, g); cache(x, bs + l * .2, z, l * .6); if (Math.abs(a) < 1500) V.push([x, z, l * .75, .55 * al]);
      }
    }
    if (p.rues < .5) CUM.forEach((c, i) => {
      const al0 = borne(p.cum * NC - i, 0, 1), al = al0 * (1 - 2 * borne(p.rues, 0, .5)); if (!al) return; let x = Q.x + ((c.u * LONG + M.der.x * .92 - Q.x) % LONG + LONG) % LONG - LONG / 2, z = Q.z + ((c.w * LONG + M.der.z * .92 - Q.z) % LONG + LONG) % LONG - LONG / 2; let bord = 1 - doux(.8, 1, Math.max(Math.abs(x - Q.x), Math.abs(z - Q.z)) / LONG * 2);
      x += SX; z += SZ;
      const l = (125 + 105 * c.g) * c.k * p.taille * (.85 + .15 * Math.sin(M.t * .03 + i)), h = l * mel(.55, 1.05, doux(1, 1.6, p.taille)) * .8, b = 225 + 15 * c.g; bloc(c.m, x, z, l, b, h, al * bord, lagonDessous(x, z), p.taille > 1.2 ? .25 : .06, c.g); cache(x, b + h * .4, z, l * .62); V.push([x, z, l * .6, .55 * al]);
    });
    for (const I of M.iles) {
      const dist = Math.hypot(I.x - P.x, I.z - P.z); if (dist > (I.haute ? 9000 : 5200) + I.r) continue; const r = I.r;
      if (I.haute) {                                                 // nuage accroché : naît au vent, disparaît sous le vent, reste en place
        const n = leger ? 20 : 34, force = mel(.25, 1, Math.max(jourIle, .55 * U.jour.value)) * borne(M.U / 4, .3, 1) * (1 - .6 * p.gris), b0 = I.H * .66; for (let i = 0; i < n; i++) { const u = (h1(i, 5) + M.t * M.U * .28 / r) % 1, a = mel(-.42, .40, u) * r, b = (h1(i, 6) - .5) * .75 * r, y = b0 + (12 + 46 * h1(i, 7)) * Math.sin(Math.PI * Math.min(1, u * 1.15)) + (1 - Math.abs(b) / r * 2) * I.H * .16; poser(I.x + dx * a - dz * b, y, I.z + dz * a + dx * b, r * (.12 + .07 * h1(i, 8)), .62, b0 - 12, 120, .9 * force * Math.sin(Math.PI * u) ** .6, 0, .16, h1(i, 9), 0); }
        const le = Math.max(M.lent || 0, .85 * doux(8.3, 10, M.U) * (1 - p.gris) * (1 - p.strato)); if (le > .02) [[.75, 1.75, .62, .30], [1.75, 1.62, .46, .24], [2.75, 1.55, .36, .22]].forEach((q, i) => poser(I.x + dx * q[0] * r, I.H * q[1] + r * .06, I.z + dz * q[0] * r, r * q[2], q[3], 0, 1, le * (.97 - .08 * i), 0, 0, .31 * i + .1, -2));   // assiettes immobiles sur les crêtes de l'onde
      }
      const si = I.haute ? Math.max(M.tenu?.sillage || 0, .7 * p.strato) * doux(2, 4, M.U) : 0; if (si > .02) for (const T of M.tourbillons(I)) for (let i = 0; i < 12; i++) {   // nuages bas enroulés dans les tourbillons du sillage
        if (T.f < .05) break; const q = .22 + .06 * (i >> 1), g = (i & 1) * Math.PI + T.e * (q * 5 - M.t * 1.1 * M.U / r), a = T.a + Math.cos(g) * q * r, b = T.b + Math.sin(g) * q * r; bloc(PETIT.slice(0, leger ? 4 : 6), I.x + dx * a - dz * b, I.z + dz * a + dx * b, r * (.10 + .05 * h1(i, 14)), 228, 42, si * T.f * .9, 0, .06, h1(i, 15));
      }
      const ile = jourIle * p.brise * (I.haute ? doux(2, 4.5, M.U) * (1 - doux(8.5, 11, M.U)) : I.r > 200 ? .95 : 0) * (1 - Math.max(p.gris, p.strato)); if (ile < .02) continue;
      if (!I.haute) { const v = lagonDessous(I.x, I.z); bloc(TOUR[0].slice(0, 22), I.x + dx * r * .15, I.z + dz * r * .15, r * .52, 240, 130, ile, v, .08, .3); }
      const n = I.haute ? leger ? 11 : 20 : 6; for (let i = 0; i < n; i++) { const a = (i + (M.t * M.U * .8 / 120) % 1) * 120 + r * (I.haute ? .75 : .6), k = Math.min(1, a / 900), b = (bruit2(a / 260 - M.t * M.U * .8 / 260, I.x) - .5) * 130, l = mel(100, 185, k) * (.8 + .4 * h1(i, 13)), f = ile * Math.min(1, (n - i) / 4) * (I.haute ? 1 : .8); bloc(PETIT.slice(0, leger ? 5 : 8), I.x + dx * a - dz * b, I.z + dz * a + dx * b, l, 228, l * .7, f, 0, .05, h1(i, 12)); }
    }
    if (M.trombe) { const q = M.trombe; for (let i = 0; i < 12; i++) { const a = i * 2.4 + M.t * 1.5, d = 9 * Math.sqrt(h1(i, 41)); poser(q.x + Math.cos(a) * d, 2 + 6 * h1(i, 42), q.z + Math.sin(a) * d, 7 + 4 * h1(i, 43), .8, -4, 14, .55 * doux(.35, .8, q.i), 0, 0, h1(i, 44), 0); } }
    return V;
  }
  function envoyerNuages(P, dt) {
    if ((triT -= dt) < 0 || !ordre || ordre.length !== nb) { triT = .35; ordre = Array.from({ length: nb }, (_, i) => i); const D = ordre.map(i => (L[i][0] - P.x) ** 2 + (L[i][2] - P.z) ** 2 + L[i][1] ** 2); ordre.sort((a, b) => D[b] - D[a]); }
    const [a, b, c] = A.map(q => q.array); ordre.forEach((i, j) => { const q = L[i]; j *= 4; for (let k = 0; k < 4; k++) { a[j + k] = q[k]; b[j + k] = q[k + 4]; c[j + k] = q[k + 8]; } }); geo.instanceCount = nb; for (const q of A) q.needsUpdate = true;
  }

  // ---------- rideaux de pluie, gouttes, foudre, trombe ----------
  const gR = new THREE.CylinderGeometry(1, 1, 1, 40, 6, true); gR.translate(0, .5, 0);
  const rideaux = [0, 1, 2, 3].map(() => { const u = { ...UU, f: { value: new THREE.Vector4() }, pen: { value: new THREE.Vector2() } }; const m = hors(new THREE.Mesh(gR, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'uniform vec2 pen;varying vec3 p,N,w;void main(){p=position;N=vec3(position.x,0.,position.z);vec4 q=modelMatrix*vec4(position,1.);q.xz+=pen*position.y;w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: GLSL_CIEL + 'uniform sampler2D tex;uniform float t;uniform vec4 f;uniform vec3 clair,ombre;varying vec3 p,N,w;void main(){vec3 V=normalize(cameraPosition-w);float a=atan(p.z,p.x),n=texture2D(tex,vec2(a*.42+p.y*.02,p.y*.05+t*.05)).b*.55+texture2D(tex,vec2(a*1.27,p.y*.07+t*.11)).b*.45;float b=smoothstep(.05,.75,abs(dot(normalize(N.xz),normalize(V.xz))));float o=f.x*b*smoothstep(.15,.75,n)*mix(1.,smoothstep(.22,.85,p.y+(n-.5)*.4),f.y)*smoothstep(1.,.9,p.y);vec3 c=mix(ombre*.62,ciel(normalize(vec3(-V.x,.05,-V.z))),.22);gl_FragColor=vec4(c,min(o*1.05,.93));' + FIN + '}' }))); m.renderOrder = 4; m.u = u; return m; });
  const NG = leger ? 260 : 520, gG = new THREE.InstancedBufferGeometry(); gG.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); gG.setIndex([0, 1, 2, 0, 2, 3]); gG.setAttribute('r', new THREE.InstancedBufferAttribute(new Float32Array(NG * 3).map(() => Math.random()), 3)); gG.instanceCount = NG;
  const uG = { t: U.t, pluie: { value: 0 }, vit: { value: new THREE.Vector2() }, jour: U.jour }, gouttes = hors(new THREE.Mesh(gG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uG,
    vertexShader: 'attribute vec3 r;uniform float t;uniform vec2 vit;varying float a;void main(){vec3 T=vec3(26.,16.,26.),v=vec3(vit.x,-11.,vit.y);vec3 p=mod(r*T+v*t-cameraPosition,T)-T*.5+cameraPosition;vec3 e=normalize(v)*-.75*position.y;vec3 d=normalize(cross(v,p-cameraPosition));a=1.-abs(p.y-cameraPosition.y)/8.;gl_Position=projectionMatrix*viewMatrix*vec4(p+e+d*position.x*.022,1.);}',
    fragmentShader: 'uniform float pluie,jour;varying float a;void main(){gl_FragColor=vec4(vec3(.80,.86,.92)*(.15+.85*jour),.34*pluie*a);' + FIN + '}' }))); gouttes.renderOrder = 7;
  const gF = new THREE.BufferGeometry(), eclair = hors(new THREE.Mesh(gF, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 6), transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }))); eclair.renderOrder = 6; eclair.visible = false; let foudre = null;
  function tracer(c, P) { const f = c.foudre, p = [], ix = [], a0 = Math.atan2(c.x - P.x, c.z - P.z), rx = Math.cos(a0), rz = -Math.sin(a0), br = (x, y, z, fin, l, g) => { const n = 13, y0 = y; let X = x, Z = z; for (let i = 0; i <= n; i++) { const b = p.length / 3; p.push(X - rx * l, y, Z - rz * l, X + rx * l, y, Z + rz * l); if (i) ix.push(b - 2, b - 1, b, b - 1, b + 1, b); if (i === 5 && l > 1.4) br(X, y, Z, y * .35, l * .5, g + 7); X += (h1(i, g) - .5) * 46; Z += (h1(i, g + 1) - .5) * 46; y = mel(y0, fin, (i + 1) / n); } }; br(c.x + f.x, c.base + 25, c.z + f.z, 0, 1.6 + Math.hypot(c.x - P.x, c.z - P.z) / 900, f.g % 100); gF.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gF.setIndex(ix); }
  const gT = new THREE.CylinderGeometry(1, 1, 1, 20, 34, true); gT.translate(0, .5, 0); const uT = { ...UU, i: { value: 0 } }, trombe = hors(new THREE.Mesh(gT, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uT,
    vertexShader: 'uniform float i,t;varying vec3 N,w;varying vec2 q;void main(){float bas=max(0.,1.-i*1.35),y=mix(bas,1.,position.y),r=mix(3.2,8.,y)+46.*pow(y,7.)*smoothstep(0.,.4,i);r*=mix(.35,1.,smoothstep(0.,.10,position.y+step(bas,.001)));vec3 p=vec3(position.x*r,y*245.,position.z*r);p.x+=sin(y*3.1+t*.21)*26.*(1.-y)+sin(y*7.+t*.6)*3.;p.z+=sin(y*2.3+t*.17+1.)*20.*(1.-y);q=vec2(atan(position.z,position.x),y);N=vec3(position.x,0.,position.z);vec4 m=modelMatrix*vec4(p,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
    fragmentShader: 'uniform sampler2D tex;uniform float t,i;uniform vec3 clair,ombre;varying vec3 N,w;varying vec2 q;void main(){vec3 V=normalize(cameraPosition-w);float b=abs(dot(normalize(N),normalize(vec3(V.x,0.,V.z))));float n=texture2D(tex,vec2(q.x*.16+t*.22+q.y*.5,q.y*.35)).b;float o=smoothstep(.0,.5,b)*(.55+.45*n)*smoothstep(0.,.12,i);vec3 c=mix(ombre*.42,clair*.34,b*.35+n*.35);gl_FragColor=vec4(c,o*.85);' + FIN + '}' }))); trombe.renderOrder = 6;

  // ---------- lumière devant la pluie : arc-en-ciel et rayons ----------
  const uO = { ...UU, pl: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, plH: { value: new THREE.Vector3() }, rayons: { value: 0 }, bordT: { value: bordT }, arcF: { value: 0 } }, optique = hors(new THREE.Mesh(new THREE.SphereGeometry(520, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uO,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec4 pl[3];uniform vec3 plH,astre,clair;uniform float rayons,arcF,t;uniform sampler2D tex,bordT;varying vec3 d;
    vec3 sp(float x){return clamp(vec3(smoothstep(.45,.95,x)+.35*smoothstep(.22,.0,x),1.-abs(x-.52)*2.7,1.-abs(x-.22)*3.4),0.,1.)*smoothstep(0.,.12,x)*smoothstep(1.,.9,x);}
    void main(){vec3 v=normalize(d);if(v.y<-.004)discard;vec3 c=vec3(0.);
      if(arcF>.01){float a=acos(clamp(dot(v,-astre),-1.,1.))*57.296,m=0.;vec2 h=normalize(v.xz);for(int i=0;i<3;i++)m=max(m,pl[i].w*smoothstep(pl[i].z,mix(pl[i].z,1.,.35),dot(h,pl[i].xy))*(1.-smoothstep(plH[i]*.8,plH[i]*1.1,v.y)));
        c+=arcF*m*(sp((a-40.2)/2.4)*.40+sp((53.8-a)/3.6)*.13+vec3(.05)*smoothstep(41.,34.,a))*min(clair,1.);}
      if(rayons>.01){vec3 e=normalize(cross(astre,vec3(0.,1.,0.))),f=cross(e,astre);float x=dot(v,e),y=dot(v,f),p=atan(x,-y),r=acos(clamp(dot(v,astre),-1.,1.));vec4 B=texture2D(bordT,vec2(p/6.28318+.5,.5));float b=B.x*.9,n=texture2D(tex,vec2(p*.61,.71)).b;c+=rayons*clair*B.y*(.55+.9*n)*smoothstep(b-.03,b+.05,r)*exp(-max(r-b,0.)*2.4)*.6;}
      gl_FragColor=vec4(c,1.);}` }))); optique.renderOrder = 8;
  const mirages = [0, 1, 2].map(() => { const m = hors(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...UU, f: { value: 0 } }, vertexShader: 'varying vec2 q;varying vec3 w;void main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: GLSL_CIEL + 'uniform float f;varying vec2 q;varying vec3 w;void main(){vec3 V=normalize(w-cameraPosition);float o=smoothstep(0.,.12,q.x)*smoothstep(1.,.88,q.x)*smoothstep(1.,.75,q.y)*f;gl_FragColor=vec4(ciel(normalize(vec3(V.x,.012,V.z)))*1.04,o);' + FIN + '}' }))); m.renderOrder = 3; return m; });

  // ---------- carte d'air : vent, ombre, clapot, écume autour de la pirogue ----------
  const n = leger ? 56 : 76, tex2 = () => { const T = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; return T; }; let av = { T: tex2(), x: 0, z: 0, dx: 0, dz: 0 }, ar = { T: tex2(), x: 0, z: 0, dx: 0, dz: 0 }, lig = 0, taches = []; const o1 = {}, o2 = {};
  function ligne(j) { const d = ar.T.image.data; for (let i = 0; i < n; i++) { const x = ar.x + (i + .5) * TUILE, z = ar.z + (j + .5) * TUILE, k = (j * n + i) * 4; M.vent(x, z, o1); const c = M.courant(x, z, o2), cv = Math.hypot(c.x, c.z); let om = o1.pluie * .75; for (const q of taches) { const e = Math.hypot(x - q[0], z - q[1]) / q[2]; if (e < 1.5) om = Math.max(om, q[3] * (1 - doux(.55, 1.45, e))); }
    let lag = 1; if (o1.I && !o1.I.haute && o1.d < o1.I.r * .85) lag = .3; d[k] = borne(o1.v * 10.2, 0, 255); d[k + 1] = borne(om * 255, 0, 255); d[k + 2] = borne((borne(o1.v / M.U, .12, 1.7) ** 1.2 * .5 * lag + cv * .55 - .22 * o1.abri) * 255, 8, 255); d[k + 3] = borne((cv * .8 + o1.front * .5) * 255, 0, 255); } }
  function air(P, tout) {
    for (let r = tout ? n : leger ? 3 : 5; r > 0; r--) { if (lig === 0) { ar.x = (Math.round(P.x / TUILE) - n / 2) * TUILE; ar.z = (Math.round(P.z / TUILE) - n / 2) * TUILE; ar.dx = W.dec.value.x; ar.dz = W.dec.value.y; } ligne(lig++); if (lig >= n) { lig = 0; ar.T.needsUpdate = true; [av, ar] = [ar, av]; } }
    U.airT.value = av.T; U.airP.value.set(av.x + av.dx, av.z + av.dz, 1 / (n * TUILE), 0);
  }
  const lireAir = (x, z, c) => { const u = borne((x - av.dx - av.x) / TUILE - .5, 0, n - 1.001), v = borne((z - av.dz - av.z) / TUILE - .5, 0, n - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, d = av.T.image.data, k = (j * n + i) * 4 + c, m = n * 4; return mel(mel(d[k], d[k + 4], f), mel(d[k + m], d[k + m + 4], f), g) / 255; };

  // ---------- couleurs selon la hauteur du soleil ----------
  const PAL = [   // sinus de la hauteur : horizon, milieu, zénith, rougeoiement, halo du soleil, nuage éclairé, nuage à l'ombre, lumière (couleur, force), ambiance, clarté
    [-.22, [.026, .042, .072], [.014, .025, .058], [.006, .012, .034], [0, 0, 0], [.03, .035, .05], [.13, .155, .21], [.022, .029, .048], [.62, .74, 1], .75, .55, .12],
    [-.07, [.20, .17, .24], [.085, .11, .25], [.02, .04, .13], [.62, .20, .05], [.35, .12, .04], [.40, .22, .25], [.085, .085, .15], [.7, .6, .8], .22, .5, .16],
    [.03, [.50, .29, .19], [.22, .23, .37], [.045, .09, .25], [.95, .27, .04], [1.0, .36, .08], [1.15, .44, .20], [.25, .17, .24], [1, .50, .22], 1.5, .95, .42],
    [.22, [.60, .68, .68], [.22, .43, .68], [.035, .16, .43], [.24, .12, .03], [1.1, .75, .4], [1.16, .97, .78], [.42, .47, .57], [1, .80, .56], 2.8, 1.45, .85],
    [.5, [.50, .70, .78], [.17, .45, .76], [.03, .16, .46], [0, 0, 0], [1, .82, .55], [1.16, 1.12, 1.05], [.45, .55, .67], [1, .87, .70], 3.3, 1.7, 1]];
  const mix3 = (a, b, k) => a.map((v, i) => mel(v, b[i], k)), poserV = (u, a) => u.value.set(a[0], a[1], a[2]), gris3 = (a, g, cible) => mix3(a, cible.map(c => c * (a[0] + a[1] + a[2]) / 3), g), etat = { ombre: 0, pluie: 0, couvert: 0 };
  function lumiere(dt, P) {
    const s = M.astre, y = s[1]; W.astre.value.set(...s); W.lune.value.set(...M.lune); const cl = M.part ** 1.6 * doux(-.02, .2, M.lune[1]); W.phase.value = M.part; let i = 1; while (i < PAL.length - 1 && y > PAL[i][0]) i++; const a = PAL[i - 1], b = PAL[i], k = borne((y - a[0]) / (b[0] - a[0]), 0, 1), f = j => mix3(a[j], b[j], k), g = j => mel(a[j], b[j], k), p = M.p;
    const fn = y < -.07 ? mel(1, .4 + .6 * cl, doux(.07, .2, -y)) : 1; const om = lireAir(P.x + W.dec.value.x, P.z + W.dec.value.y, 1), pl = P.air?.pluie || 0, q = 1 - Math.exp(-dt * 1.2); etat.ombre += (om - etat.ombre) * q; etat.pluie += (pl - etat.pluie) * q;
    const couv = borne(Math.max(p.gris, p.strato * .8, etat.pluie * .85), 0, 1), hc = [.92, 1, 1.06];
    const H = gris3(f(1), couv * .85, hc).map(v => v * (1 - .22 * couv)); poserV(U.cH, H); poserV(U.cM, gris3(f(2), couv * .9, hc).map(v => v * (1 - .1 * couv))); poserV(U.cZ, gris3(f(3), couv * .9, hc).map(v => v * (1 + .5 * couv))); poserV(U.cR, f(4).map(v => v * (1 - .8 * couv) * (1 + .5 * p.eventail))); const nuit = y < -.07; poserV(U.cS, f(5).map(v => v * (1 - .85 * couv) * (nuit ? cl : 1))); poserV(W.clair, gris3(f(6), couv * .5, hc).map(v => v * (1 - .3 * couv) * fn)); poserV(W.ombre, gris3(f(7), couv * .5, hc).map(v => v * (1 - .12 * couv) * fn));
    const dl = nuit ? W.lune.value : W.astre.value, passage = doux(.0, .06, Math.abs(y + .07)), lum = g(9) * (nuit ? cl : 1) * (1 - .82 * couv) * (1 - .72 * etat.ombre) * (.15 + .85 * passage); SOLEIL.copy(dl); if (SOLEIL.y < .08) { SOLEIL.y = .08; SOLEIL.normalize(); } sol.color.setRGB(...f(8)); sol.intensity = lum; amb.intensity = g(10) * (1 - .18 * couv) * fn; amb.color.setRGB(...mix3([.64, .81, 1], [H[0] * 1.2, H[1] * 1.2, H[2] * 1.2], .35));
    const jour = g(11); U.jour.value = U.eauJ.value = jour * (1 - .2 * couv) * fn; SOLEIL.force = borne(lum / 3, .02, 1); etat.couvert = 1 - (1 - p.gris) * (1 - .92 * p.strato) * (1 - .55 * p.alto) * (1 - .35 * p.voile) * (1 - .25 * p.cirrus) * (1 - .85 * etat.pluie); U.disque.value.set(...f(8)).multiplyScalar(lum / 3.3 * (nuit ? .9 : 1)); scene.fog.color.setRGB(H[0] * .72 + U.cR.value.x * .2, H[1] * .76 + U.cR.value.y * .2, H[2] * .82); scene.fog.density = .00019 + .0011 * etat.pluie ** 1.5 + .00006 * p.gris; U.brume.value = .00042 * (1 + 2.6 * etat.pluie ** 1.5 + .3 * p.gris);
    W.vert.value = (1 - couv) * (1 - doux(-.009, -.003, y)) * doux(-.030, -.027, y); if (M.eclat > .01) { amb.intensity += M.eclat * 1.6; }
  }

  return {
    racine, W, etat, get actif() { return actif; }, lireAir, get nb() { return nb; },
    activer(oui, moteur) {
      if (moteur) M = moteur; actif = racine.visible = oui; monde.dome.visible = !oui; U.large.value = oui ? 1 : 0;
      if (!oui) { SOLEIL.set(-.38, .62, -.58).normalize(); U.cH.value.set(.50, .70, .78); U.cM.value.set(.17, .45, .76); U.cZ.value.set(.03, .16, .46); U.cS.value.set(1, .82, .55); U.cR.value.set(0, 0, 0); U.jour.value = U.eauJ.value = SOLEIL.force = 1; U.disque.value.set(1, .9, .7); U.brume.value = .00042; scene.fog.color.set(0x86b4c8); scene.fog.density = .00019; sol.color.set(0xffe6c0); sol.intensity = 3.3; amb.color.set(0xd2e8ff); amb.intensity = 1.7; }
    },
    net(P) { lig = 0; taches = []; MER.air = null; air(P, true); ordre = null; etat.ombre = etat.pluie = 0; for (let i = 0; i < 40; i++) lumiere(.1, P); },
    // Houle, clapot et îles : à appeler avant la physique de la pirogue. P : position sur la carte.
    mer(P, dt) {
      const v = VAGUES, co = Math.cos(M.deMoyen), si = Math.sin(M.deMoyen), k = borne(.8 + M.U * .62, 1, 6.3); for (let i = 0; i < 5; i++) { const o = MER.o[i], w = v[i]; o.kx = w[1] * co - w[2] * si; o.kz = w[1] * si + w[2] * co; o.a = i === 4 ? .34 * doux(6.5, 12, M.U) : w[0] * k; }
      const D = W.dec.value; MER.iles = M.iles.map(I => ({ x: I.x + D.x, z: I.z + D.y, r: I.r * (I.haute ? 1.02 : 1), w: I.haute ? 1 : .35, d: Math.hypot(I.x - P.x, I.z - P.z) / I.r })).sort((a, b) => a.d - b.d).slice(0, leger ? 2 : NI_HOULE); MER.air = (x, z) => lireAir(x, z, 2) * 2;
      vert.length = 0; for (const I of M.iles) if (!I.haute && I.r > 200) vert.push(I);
    },
    maj(P, dt, cam) {
      if (!actif) return; tps += dt; const p = M.p, D = W.dec.value, S = W.astre.value; U.avant.value.set(M.dir.x, M.dir.z); U.vm.value = M.U; W.dirV.value.set(M.dir.x, M.dir.z);
      for (const k of ['cirrus', 'alto', 'voile', 'strato', 'gris']) W[k].value = p[k]; W.event.value.set((M.houle.de) * DEG, 0, p.eventail); W.derA.value.set(-M.der.x * .00016, -M.der.z * .00016); W.derC.value.set(-M.t * .0053, M.t * .0012);
      taches = remplir(P).map(q => { const k = 225 / Math.max(.3, S.y); return [q[0] - S.x * k, q[1] - S.z * k, q[2], q[3] * (S.y > .1 ? 1 : .3)]; }); envoyerNuages(P, dt); air(P); lumiere(dt, P); for (const o of [voute, optique]) o.position.copy(cam.position); voute.position.y = 0;
      M.cellules.forEach(c => { if (c.type === 'virga' || c.pluie) c.vu = 1; }); rideaux.forEach((m, i) => { const c = M.cellules[i]; m.visible = !!c && c.i * c.pluie > .03; if (!m.visible) return; m.position.set(c.x + D.x, 0, c.z + D.y); m.scale.set(c.R * .82, c.base + 20, c.R * .82); m.u.f.value.set(c.pluie * doux(.15, .7, c.i), c.virga ? 1 : 0, 0, 0); m.u.pen.value.set(M.dir.x * M.U * 7, M.dir.z * M.U * 7); });
      U.front.value.forEach((v, i) => { const c = M.cellules.filter(c => c.force > 4)[i]; c ? v.set(c.x + D.x, c.z + D.y, c.R * 1.35, c.i) : v.set(0, 0, 0, 0); });
      gouttes.visible = etat.pluie > .03; uG.pluie.value = etat.pluie; if (P.air) uG.vit.value.set(P.air.vx * .6, P.air.vz * .6);
      M.eclat = 0; for (const c of M.cellules) { M.eclat = Math.max(M.eclat, c.eclair * (1 - doux(800, 3500, Math.hypot(c.x - P.x, c.z - P.z)))); if (c.foudre && c.foudre !== foudre) { foudre = c.foudre; tracer(c, P); } } eclair.visible = !!foudre && M.t - foudre.t < .28 && Math.sin((M.t - foudre.t) * 55) > -.45; eclair.position.set(D.x, 0, D.y);
      trombe.visible = !!M.trombe; if (M.trombe) { trombe.position.set(M.trombe.x + D.x, 0, M.trombe.z + D.y); uT.i.value = M.trombe.i; }
      const el = S.y, pls = M.cellules.filter(c => c.pluie * c.i > .1).slice(0, 3); uO.pl.value.forEach((v, i) => { const c = pls[i]; if (!c) return v.set(0, 1, 2, 0); const a = c.x - P.x, b = c.z - P.z, d = Math.hypot(a, b) + 1, la = Math.min(1.5, Math.atan2(c.R * .95, Math.max(1, d - c.R * .3))); v.set(a / d, b / d, Math.cos(la), c.pluie * c.i * (c.virga ? .5 : 1)); uO.plH.value.setComponent(i, borne(c.base / Math.max(60, d - c.R), .1, .95)); });
      uO.arcF.value = pls.length ? doux(.02, .12, el) * (1 - doux(.60, .67, el)) * (1 - p.gris) * (1 - .8 * etat.pluie) : 0; const r = couvreSoleil * (.8 + (M.rayons || 0)); if (r > .01) contour(P); uO.rayons.value += ((el > .03 ? r * (1 - p.gris) * (1 - doux(.55, .8, el)) : 0) - uO.rayons.value) * Math.min(1, dt * .8); optique.visible = uO.arcF.value > .01 || uO.rayons.value > .01;
      const mi = Math.max(M.mirage || 0, doux(11, 12, M.heure) * (1 - doux(15, 16, M.heure)) * (1 - doux(2.5, 4, M.U))), bas = mi > .02 ? M.iles.filter(I => !I.haute).map(I => [Math.hypot(I.x - P.x, I.z - P.z) - I.r, I]).filter(q => q[0] > 700).sort((a, b) => a[0] - b[0]) : []; mirages.forEach((m, i) => { const q = bas[i]; m.visible = !!q; if (!q) return; const I = q[1], a = Math.atan2(I.x - P.x, I.z - P.z), k = I.r + 45; m.position.set(I.x + D.x - Math.sin(a) * k, .9, I.z + D.y - Math.cos(a) * k); m.rotation.y = a; m.scale.set(I.r * 2.5, 3.1, 1); m.material.uniforms.f.value = mi * doux(700, 1000, q[0]); });
    },
  };
}

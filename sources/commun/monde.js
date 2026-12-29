
// Décor : ciel, eau, îles, bouées, sillage, vent visible. Unités : mètres.
const SOLEIL = new THREE.Vector3(-.38, .62, -.58).normalize();
// Vagues : mer.js. Ciel : réglages dans UCIEL, conduits par ciel.js en navigation libre ; les valeurs ci-dessous sont celles du lagon des leçons.
const UCIEL = { cH: { value: new THREE.Vector3(.50, .70, .78) }, cM: { value: new THREE.Vector3(.17, .45, .76) }, cZ: { value: new THREE.Vector3(.03, .16, .46) }, cS: { value: new THREE.Vector3(1, .82, .55) }, cR: { value: new THREE.Vector3() }, jour: { value: 1 }, eauJ: { value: 1 }, disque: { value: new THREE.Vector3(1, .9, .7) }, brume: { value: .00042 } };

const GLSL_CIEL = `
uniform vec3 soleil,cH,cM,cZ,cS,cR,disque;uniform float jour,eauJ,brume;   // jour : clarté de l'écume et des objets ; eauJ : clarté de l'eau
vec3 ciel(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(cH,cM,smoothstep(0.,.25,h));
  c=mix(c,cZ,smoothstep(.15,.9,h));
  float s=max(dot(d,soleil),0.);float az=max(dot(normalize(d.xz+1e-5),normalize(soleil.xz+1e-5)),0.);
  return c+cR*(.35+.65*az*az)*exp(-h*7.)+cS*(.22*pow(s,7.)+.35*pow(s,60.));
}`;
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

function alea(g) { return () => (g = (g * 16807) % 2147483647) / 2147483647; }

// Relief d'eau répétable : somme de sinus à fréquences entières -> rg = pente, b = hauteur
function textureEau(n = 256) {
  const r = alea(7), S = [];
  for (let i = 0; i < 46; i++) { const k = 2 + Math.floor(r() * r() * 26), a = r() * 6.283; S.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.283, 1 / Math.pow(k, 1.05)]); }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let gx = 0, gy = 0, h = 0;
    for (const s of S) { const a = 6.283185 * (s[0] * x + s[1] * y) / n + s[2], c = Math.cos(a) * s[3]; h += Math.sin(a) * s[3]; gx += c * s[0]; gy += c * s[1]; }
    const i = (y * n + x) * 4; d[i] = borne(128 + gx * 13, 0, 255); d[i + 1] = borne(128 + gy * 13, 0, 255); d[i + 2] = borne(128 + h * 50, 0, 255); d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}

function creerMonde(scene, leger) {
  const U = { soleil: { value: SOLEIL }, t: { value: 0 }, tex: { value: textureEau() }, refl: { value: null }, reflM: { value: new THREE.Matrix4() }, centre: { value: new THREE.Vector2() }, bateau: { value: new THREE.Vector4() },
    reel: { value: 0 }, lag0: { value: null }, lag1: { value: null }, lagP0: { value: new THREE.Vector4() }, lagP1: { value: new THREE.Vector4() }, ...UMER, ...UCIEL, front: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, avant: { value: new THREE.Vector2() }, vm: { value: 6 } };   // lagons : mêmes noms que la branche carte
  const sansLagon = new THREE.DataTexture(new Uint8Array(4), 1, 1); sansLagon.needsUpdate = true; U.lag0.value = U.lag1.value = U.airT.value = sansLagon;
  const horsReflet = o => { o.layers.set(1); return o; };

  // ciel
  const dome = horsReflet(new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: GLSL_CIEL + `varying vec3 d;uniform sampler2D tex;uniform float t;
    float n(vec2 p){return texture2D(tex,p).b;}
    void main(){vec3 v=normalize(d);vec3 c=ciel(v);
      if(v.y>.012){vec2 p=v.xz/(v.y+.09)*.028+t*.00012;float f=n(p)*.55+n(p*2.3+.3)*.28+n(p*5.1+.7)*.17;float o=smoothstep(.66,.95,f)*smoothstep(.012,.14,v.y);
        vec3 b=mix(vec3(.72,.80,.86),vec3(1.12,1.08,1.02),smoothstep(.5,.72,n(p+soleil.xz*.004)*.6+f*.4));c=mix(c,b,o*.8*eauJ);}
      float s=dot(v,soleil);c+=vec3(1.,.9,.7)*smoothstep(.9993,.9997,s)*3.*smoothstep(.1,.3,eauJ);gl_FragColor=vec4(c,1.);${FIN}}`
  })));
  U.dome = dome; dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  // eau : disque à mailles de plus en plus larges, centré sur le bateau
  const R = leger ? 70 : 110, N = leger ? 96 : 150, pos = [], idx = [];
  for (let i = 0; i <= R; i++) { const r = i === 0 ? 0 : .5 * i + 10500 * Math.pow(i / R, 5.6); for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx);
  const eau = horsReflet(new THREE.Mesh(ge, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: U,
    vertexShader: GLSL_VAGUES + `uniform vec2 centre;uniform float t;uniform mat4 reflM;varying vec3 w;varying vec4 r;
    void main(){vec3 p=position;p.xz+=centre;vec2 g;float d=length(position.xz);p.y=vagueF(p.xz,g,1.-smoothstep(mix(120.,90.,large),mix(320.,240.,large),d),1.-smoothstep(300.,1100.,d));w=p;r=reflM*vec4(p.x,niveau,p.z,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: GLSL_CIEL + GLSL_VAGUES + `uniform sampler2D tex,refl;uniform float t;uniform vec4 bateau,lagP0,lagP1,front[3];uniform vec2 avant;uniform float vm;uniform float reel;uniform sampler2D lag0,lag1;varying vec3 w;varying vec4 r;
    vec3 lagon(sampler2D l,vec4 p){vec2 q=(w.xz+(texture2D(tex,w.xz*.021).rg-.5)*7.-p.xy)*p.zw;return p.z>0.&&q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.?texture2D(l,q).rgb:vec3(0.);}
    vec3 teinteEau(float c){return c<.3?mix(vec3(.004,.115,.165),vec3(.008,.21,.30),c/.3):c<.62?mix(vec3(.008,.21,.30),vec3(.02,.40,.45),(c-.3)/.32):mix(vec3(.02,.40,.45),vec3(.22,.66,.58),(c-.62)/.38);}   // eau profonde, turquoise, sable à fleur d'eau
    void main(){
      vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 g;float hv=vagueF(w.xz,g,exp(-D*.006),1.);vec4 air=airEn(w.xz);float vent=air.r*25.,ris=smoothstep(1.06,1.5,vent/vm)*large,rug=mix(1.,mix(.22,1.45,smoothstep(.5,11.,vent))+ris*.7,large);
      vec2 a=texture2D(tex,w.xz*.021+vec2(.004,-.011)*t).rg-.5,b=texture2D(tex,w.zx*.083+vec2(-.022,.012)*t).rg-.5,c=texture2D(tex,w.xz*.31+vec2(.03,-.07)*t).rg-.5;
      float pres=exp(-D*.012);
      vec2 n=g*mix(mix(.3,.9,large),.9,pres)+rug*(a*.05+b*.13*mix(.4,1.,pres)+c*.17*pres)+rug*(texture2D(tex,w.zx*.9+vec2(.09,-.05)*t).rg-.5)*.1*exp(-D*.05);
      vec3 N=normalize(vec3(-n.x,1.,-n.y));
      float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F=min(F,.86);
      vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y);vec3 s=ciel(Rf);
      vec4 m=texture2DProj(refl,r+vec4(n*r.w*.13,0.,0.));s=mix(s,m.rgb,m.a);
      float gf=texture2D(tex,w.xz*.00115+.31).b*.65+texture2D(tex,w.zx*.0037).b*.35;float haut=smoothstep(.5,.72,gf)*(1.-reel);
      vec3 fond=mix(vec3(.004,.115,.165),vec3(.03,.42,.42),haut);vec3 lg=max(lagon(lag0,lagP0),lagon(lag1,lagP1));
      if(reel>.5){vec2 rq=mat2(.80,.60,-.60,.80)*w.xz,rp=mat2(.28,.96,-.96,.28)*w.xz;float gr=texture2D(tex,rq*.0113+.2).b*.36+texture2D(tex,rp*.0371).b*.36+texture2D(tex,rq*.143).b*.28;fond=teinteEau(clamp(lg.x+(gr-.5)*.10*smoothstep(.1,.4,lg.x),0.,1.));
        fond=mix(fond,mix(vec3(.045,.075,.05),vec3(.17,.20,.10),smoothstep(.40,.60,gr)),smoothstep(.36,.62,lg.y)*.86);}   // récif et corail vivant : sombres, à fleur d'eau
      fond*=1.-large*(.34*smoothstep(4.,14.,vent)*(1.-lg.x)+.5*air.g);fond*=1.-.38*ris;
      fond+=vec3(.0,.10,.09)*smoothstep(-.05,.35,n.y+n.x*.4)*(1.-F);
      vec2 q=w.xz-bateau.xy;float ca=cos(bateau.z),sa=sin(bateau.z);vec2 l=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca);
      fond*=1.-.55*exp(-pow(l.x/.75,2.)-pow(l.y/4.6,4.))-.35*bateau.w*exp(-pow((l.x-2.25)/.4,2.)-pow(l.y/2.3,4.));
      fond*=eauJ;s=mix(s,vec3(dot(s,vec3(.33)))*.62,air.g*.8*large)*(1.-.22*ris);vec3 col=mix(fond,s,F*(1.-.45*smoothstep(.4,.6,lg.y)));
      float sp=max(dot(Rf,soleil),0.);col+=disque*vec3(1.,.98,.94)*(pow(sp,900.)*9.+pow(sp,120.)*.35)*(1.-air.g*large);
      float ec=smoothstep(.3,.8,lg.z)*reel;if(ec>.02){float h1=texture2D(tex,w.xz*.031+vec2(.013,-.02)*t).b,h2=texture2D(tex,w.zx*.13+vec2(-.05,.03)*t).b,h3=texture2D(tex,w.xz*.61+vec2(.05,.09)*t).b;float hl=.5+.5*sin(t*.8+h1*16.);
        col=mix(col,vec3(.80,.88,.89)*(.10+.9*jour),ec*smoothstep(.46,.78,h1*.34+h2*.36+h3*.30+.16*hl)*.88);}   // houle qui casse
      if(large>.5){
        vec2 dv=avant,q1=vec2(dot(w.xz,dv),dot(w.xz,vec2(-dv.y,dv.x)));float e1=texture2D(tex,w.xz*.037+dv*t*-.006).b*.5+texture2D(tex,w.zx*.113+t*.004).b*.32+texture2D(tex,w.xz*.41).b*.18;
        float cr=clamp(hv*.9,-.2,.35),lo=smoothstep(120.,900.,D),k=smoothstep(3.6,15.,vent)*mix(1.,.35,lg.x);
        float se=mix(.84,.56,k)-air.a*.16;float zone=smoothstep(se,se+.13,e1+cr*.22);vec2 fl=w.xz+n*3.;float d1=abs(texture2D(tex,fl*.105+t*.003).b-.5),d2=abs(texture2D(tex,fl.yx*.27-t*.005).b-.5),d3=texture2D(tex,fl*.83).b;float dent=smoothstep(.20,.02,min(d1,d2*1.25)-(zone-.55)*.13)*smoothstep(.25,.6,d3+zone*.25);
        float m=zone*mix(dent,.55,lo)*smoothstep(3.2,5.,vent+air.a*9.);
        float st=texture2D(tex,vec2(q1.x*.006,q1.y*.09)+.2).b*.6+texture2D(tex,vec2(q1.x*.017,q1.y*.23)).b*.4;m=max(m,.55*smoothstep(12.,17.,vent)*smoothstep(.55,.7,st));
        for(int i=0;i<3;i++){if(front[i].w<.02)continue;vec2 q=w.xz-front[i].xy;float dq=length(q),av=dot(q/dq,dv);float b1=(dq-front[i].z)/16.+(e1-.5)*4.;m=max(m,front[i].w*smoothstep(-.05,.45,av)*exp(-b1*b1)*smoothstep(.36,.55,e1+.1));}
        col=mix(col,vec3(.86,.93,.93)*(.12+.88*jour)*(1.-.35*air.g),clamp(m,0.,1.)*mix(.86,.6,lo));}
      float fog=1.-exp(-pow(D*brume,1.5));col=mix(col,ciel(normalize(vec3(-V.x,.015,-V.z))),fog);
      gl_FragColor=vec4(col,1.);${FIN}}`
  })));
  eau.frustumCulled = false; eau.renderOrder = 2; scene.add(eau);

  // îles et îlots
  const iles = [], obstacles = [];
  const palmes = [];
  function ile(x, z, r, h, plat, graine) {
    const debut = palmes.length, al = alea(graine), n = leger ? 40 : 64, g = new THREE.PlaneGeometry(2, 2, n, n); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = [], ph = [al() * 9, al() * 9, al() * 9], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i), a = Math.atan2(v, u), d = Math.hypot(u, v) / (1 - .16 * Math.sin(a * 2 + ph[0]) - .1 * Math.sin(a * 5 + ph[1]) - .04 * Math.sin(a * 11 + ph[2]));
      const cote = 1 - d, crete = plat ? 0 : (.55 + .3 * Math.sin(u * 5 + ph[0]) * Math.cos(v * 4 + ph[1]) + .2 * Math.sin(u * 13 + v * 9 + ph[2]) + .09 * Math.sin(u * 29 - v * 23));
      let y = cote * (plat ? 9 : 14); if (y > 1.6) y = 1.6 + (plat ? Math.min((y - 1.6) * .25, 1.4) : 0);
      if (!plat && cote > .12) y += h * Math.pow(borne((cote - .12) / .8, 0, 1), 1.35) * Math.max(.1, crete) * 1.35;
      p.setXYZ(i, x + u * r, Math.max(y, -3), z + v * r);
      if (y < 1.5) c.setRGB(.80, .70, .50); else { const k = al() * .05; c.setRGB(.075 + k + y / h * .06, .19 + k * 1.6 + y / h * .05, .06 + k * .5); }
      col.push(c.r, c.g, c.b);
      if (y > 1.45 && y < (plat ? 9 : 5) && al() < (plat ? .16 : .1)) palmes.push([x + u * r, y - .2, z + v * r, al()]);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(m); iles.push(m); m.userData = { x, z, debut, fin: palmes.length }; obstacles.push([x, z, r * .93]);
  }
  ile(430, -470, 60, 3, true, 11); ile(-420, -170, 48, 3, true, 23); ile(560, 260, 42, 3, true, 5); ile(-260, 470, 55, 3, true, 91);
  ile(1500, -1700, 760, 330, false, 31); ile(-1900, -1300, 820, 390, false, 47); ile(2500, 500, 700, 260, false, 59); ile(-1500, 1900, 760, 300, false, 83); ile(300, -3100, 900, 420, false, 17);

  // cocotiers
  const tronc = new THREE.CylinderGeometry(.1, .19, 7, 5, 6); tronc.translate(0, 3.5, 0); { const p = tronc.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.pow(p.getY(i) / 7, 2) * 1.5); }
  const fe = [], fi = []; for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283 + (k % 2) * .2, L = 3 + (k % 3) * .4, b0 = fe.length / 3; for (let i = 0; i <= 5; i++) { const s = i / 5, rr = s * L, y = 7 + Math.sin(s * 2.1) * .95 - s * s * 2.2, w = .55 * Math.sin(Math.PI * Math.min(1, s * .85 + .12)); for (const e of [-1, 1]) fe.push(1.5 + Math.cos(a) * rr - Math.sin(a) * w * e, y - .22, Math.sin(a) * rr + Math.cos(a) * w * e); if (i) { const q = b0 + i * 2; fi.push(q - 2, q - 1, q, q - 1, q + 1, q); } } }
  const feuilles = new THREE.BufferGeometry(); feuilles.setAttribute('position', new THREE.Float32BufferAttribute(fe, 3)); feuilles.setIndex(fi); feuilles.computeVertexNormals();
  const mt = new THREE.InstancedMesh(tronc, new THREE.MeshLambertMaterial({ color: 0x8a7358 }), palmes.length), mf = new THREE.InstancedMesh(feuilles, new THREE.MeshLambertMaterial({ color: 0x3f7a2c, side: THREE.DoubleSide }), palmes.length), M = new THREE.Matrix4();
  palmes.forEach((q, i) => { const s = .8 + q[3] * .7; M.compose(new THREE.Vector3(q[0], q[1], q[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q[3] * 40), new THREE.Vector3(s, s, s)); mt.setMatrixAt(i, M); mf.setMatrixAt(i, M); });
  mt.frustumCulled = mf.frustumCulled = false; scene.add(mt, mf);

  let copie = null;                                                             // une seule terre posee au large : copie reduite ou agrandie d'une ile existante, avec ses cocotiers
  function terre(i, x, z, k) {                                                  // i : numero d'une ile du lagon, ou silhouette toute prete
    if (copie) { scene.remove(copie); copie.children.forEach(o => o.isInstancedMesh && o.dispose()); copie = null; } if (i == null) return; if (i.isObject3D) { copie = i; i.position.set(x, 0, z); scene.add(i); return; } const q = iles[i].userData, n = q.fin - q.debut; copie = new THREE.Group(); const m = new THREE.Mesh(iles[i].geometry, iles[i].material); m.position.set(x - q.x * k, 0, z - q.z * k); m.scale.setScalar(k); copie.add(m);
    if (n) for (const o of [mt, mf]) { const c = new THREE.InstancedMesh(o.geometry, o.material, n), t = new THREE.Vector3(), r = new THREE.Quaternion(), e = new THREE.Vector3(); for (let j = 0; j < n; j++) { o.getMatrixAt(q.debut + j, M); M.decompose(t, r, e); t.set(x + (t.x - q.x) * k, t.y * k, z + (t.z - q.z) * k); M.compose(t, r, e); c.setMatrixAt(j, M); } c.frustumCulled = false; copie.add(c); } scene.add(copie);
  }

  // bouées
  const mBouee = new THREE.MeshStandardMaterial({ color: 0xe8362f, roughness: .45 }), mBois = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: .8 }), mFan = new THREE.MeshStandardMaterial({ color: 0xffe14d, side: THREE.DoubleSide, roughness: .8, emissive: 0x4d3c00 });
  function bouee() {
    const g = new THREE.Group(), c = new THREE.Mesh(new THREE.SphereGeometry(.85, 20, 14), mBouee), p = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 5, 8), mBois), f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .95, 8, 1), mFan);
    c.scale.y = .75; p.position.y = 2.5; { const a = f.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * (1 - (a.getX(i) + .75) / 1.5 * .95)); } f.geometry.translate(.78, 0, 0); f.position.y = 4.45; g.f = f; g.add(c, p, f); scene.add(g); return g;
  }
  const bouees = []; let marques = [];
  function poserBouees(l) { marques = l; while (bouees.length < l.length) bouees.push(bouee()); bouees.forEach((b, i) => { b.visible = i < l.length; if (l[i]) b.position.set(l[i][0], 0, l[i][1]); }); }

  // sillages
  function sillage(max, larg, ecart, force) {
    const p = new Float32Array(max * 6), a = new Float32Array(max * 4), g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < max - 1; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 2)); g.setIndex(I);
    const m = horsReflet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec2 a;varying vec2 v;varying vec3 w;void main(){v=a;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tex;uniform float t,jour;varying vec2 v;varying vec3 w;void main(){float n=texture2D(tex,w.xz*.16).b*.6+texture2D(tex,w.zx*.47+t*.01).b*.4;float b=1.-abs(v.x);float o=smoothstep(.62-.3*v.y,.95-.2*v.y,n+b*.3)*v.y*smoothstep(0.,.35,b);gl_FragColor=vec4(vec3(.93,.98,.97)*jour,o*.85);' + FIN + '}' })));
    m.frustumCulled = false; m.renderOrder = 3; scene.add(m); let pts = [];
    return { vide() { pts = []; g.setDrawRange(0, 0); }, maj(x, z, v, t, dt) {
      const d = pts[0]; if (!d || Math.hypot(x - d.x, z - d.z) > ecart) pts.unshift({ x, z, f: borne(Math.abs(v) / 4, 0, 1) * force, n: t }); if (pts.length > max) pts.pop();
      const n = pts.length; for (let i = 0; i < n; i++) {
        const q = pts[i], r = pts[Math.max(0, i - 1)], o = pts[Math.min(n - 1, i + 1)]; let tx = r.x - o.x, tz = r.z - o.z, l = Math.hypot(tx, tz) || 1; const age = t - q.n, w = larg * (.5 + Math.min(age * .16, 2.4)), al = q.f * Math.exp(-age * .13) * Math.min(1, (n - 1 - i) / 6) * Math.min(1, (i + .3) / 3); tx /= l; tz /= l;
        for (let e = 0; e < 2; e++) { const j = i * 2 + e, k = e ? 1 : -1, X = q.x - tz * w * k, Z = q.z + tx * w * k; p[j * 3] = X; p[j * 3 + 1] = hauteurEau(X, Z, t) + .035; p[j * 3 + 2] = Z; a[j * 2] = k; a[j * 2 + 1] = al; }
      }
      g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 1) * 6);
    } };
  }
  const s1 = sillage(150, .55, .7, 1), s2 = sillage(110, .3, .7, .8);

  // vent visible : traits qui filent avec le vent
  const NV = leger ? 50 : 90, mv = horsReflet(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide }), NV)), V = [];
  for (let i = 0; i < NV; i++) V.push({ x: 0, y: 0, z: 0, a: Math.random(), d: 0 }); mv.frustumCulled = false; mv.renderOrder = 4; scene.add(mv);

  // rose posée sur l'eau : zone interdite, côté permis, vent qui avance
  const rose = horsReflet(new THREE.Mesh(new THREE.RingGeometry(8.5, 17, 96, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...UMER, t: U.t, jour: U.jour, vent: { value: 0 }, bout: { value: -1 }, op: { value: 1 } },
    vertexShader: GLSL_VAGUES + 'varying vec2 p;void main(){p=position.xz;vec4 q=modelMatrix*vec4(position,1.);vec2 g;q.y+=vagueF(q.xz,g,large,large)+.06*large;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform float t,vent,bout,op,jour;varying vec2 p;void main(){float r=length(p);float a=atan(p.x,-p.y)-vent;a=atan(sin(a),cos(a));float d=abs(a);
      float bord=smoothstep(8.5,9.2,r)*(1.-smoothstep(16.3,17.,r));vec4 c;
      if(d<.72){float ch=smoothstep(.35,.5,abs(fract((r+d*r*.9)*.36+t*.55)-.5)*2.-.2);c=vec4(1.,.25,.22,.30+.38*ch*smoothstep(.72,.55,d));}
      else if(a*bout<0.||bout==0.)c=vec4(.25,1.,.72,.34);else c=vec4(1.,1.,1.,.10);
      float permis=step(.72,d)*step(a*bout,0.);c.a+=permis*(.55*smoothstep(15.9,16.3,r)+.4*(1.-smoothstep(9.,9.5,r)));float f=fract(a/.2618+.5);c.a+=.4*step(15.2,r)*step(abs(f-.5),.03)*step(.72,d);c.a*=bord*op;c.rgb*=.3+.7*jour;gl_FragColor=c;${FIN}}` })));
  rose.geometry.rotateX(-Math.PI / 2); rose.renderOrder = 4; scene.add(rose);
  const fleche = horsReflet(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, 2.6], [1.5, -.7], [0, .1], [-1.5, -.7]].map(q => new THREE.Vector2(...q)))), new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide })));
  fleche.geometry.rotateX(-Math.PI / 2); fleche.renderOrder = 5; scene.add(fleche);

  const Q = new THREE.Quaternion(), O = new THREE.Vector3(), E = new THREE.Vector3(), Ey = new THREE.Euler();
  return {
    U, eau, dome, poserBouees, obstacles, terre, large(o) { for (const m of [...iles, mt, mf]) m.visible = !o; obstacles.forEach(q => { q[3] ??= q[2]; q[2] = o ? 0 : q[3]; }); },   // au large : plus aucune terre
     sansLagon, decor: [...iles, mt, mf], cocotier: { tronc, feuilles, mTronc: mt.material, mFeuilles: mf.material }, vide() { s1.vide(); s2.vide(); },
    maj(s, t, dt, cible, aides, angle) {
      U.t.value = t; U.centre.value.set(s.x, s.z); dome.position.set(s.x, 0, s.z); U.bateau.value.set(s.x, s.z, angle, borne(1 - s.gite * 5, 0, 1));
      bouees.forEach((b, i) => { if (!b.visible) return; b.position.y = hauteurEau(b.position.x, b.position.z, t); b.rotation.x = Math.sin(t * 1.1 + i) * .05; b.rotation.z = Math.cos(t * .9 + i) * .05; b.f.rotation.y = -s.ventDe - Math.PI / 2 + Math.sin(t * 5 + i) * .12; const act = !cible || cible.i == null || cible.i.includes(i); b.scale.setScalar(act ? 1 : .6); });
      const m = s.m, arr = m.u >= 0 ? -1 : 1;
      if (s.pahi) { const rx = -m.f[1] * 1.056, rz = m.f[0] * 1.056, ax = s.x + m.f[0] * 3.6 * arr, az = s.z + m.f[1] * 3.6 * arr; s1.maj(ax + rx, az + rz, m.u, t, dt); s2.maj(ax - rx, az - rz, m.u, t, dt); }   // une trace par coque
      else s1.maj(s.x + m.f[0] * 3.9 * arr, s.z + m.f[1] * 3.9 * arr, m.u, t, dt); const ec = s.holo ? (m.auVent ? 1.94 : -1.94) : 2.25; if (!s.pahi) s2.maj(s.x + m.am[0] * ec + m.f[0] * 1.9 * arr, s.z + m.am[1] * ec + m.f[1] * 1.9 * arr, m.mouille ? m.u : 0, t, dt);
      const wx = -Math.sin(s.ventDe) * s.vent, wz = Math.cos(s.ventDe) * s.vent; mv.position.y = MER.niveau; mv.material.opacity = .42 * (.15 + .85 * U.jour.value); Ey.set(0, -s.ventDe - Math.PI / 2, 0); Q.setFromEuler(Ey);
      V.forEach((v, i) => { v.a += dt / 2.6; if (v.a >= 1) { v.a = 0; v.x = s.x + (Math.random() - .5) * 64 - wx; v.z = s.z + (Math.random() - .5) * 64 - wz; v.y = .5 + Math.random() * Math.random() * 9; } v.x += wx * dt; v.z += wz * dt; const f = Math.sin(v.a * Math.PI); M.compose(O.set(v.x, v.y + Math.sin(v.a * 6 + i) * .1, v.z), Q, E.set(.4 * s.vent * f + .01, .028 * f, 1)); mv.setMatrixAt(i, M); }); mv.instanceMatrix.needsUpdate = true;
      rose.position.set(s.x, .14, s.z); rose.material.uniforms.vent.value = s.ventDe; rose.material.uniforms.bout.value = s.virer ? 0 : s.bout; rose.visible = aides && !s.chavire;
      fleche.visible = !!cible && !s.chavire; if (cible) { const a = Math.atan2(cible.x - s.x, -(cible.z - s.z)), r = 19 + Math.sin(t * 4) * .5; fleche.position.set(s.x + Math.sin(a) * r, .3 + MER.niveau, s.z - Math.cos(a) * r); fleche.rotation.y = -a; }
    }
  };
}

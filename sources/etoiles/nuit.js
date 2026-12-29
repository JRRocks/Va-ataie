
// Ciel de nuit du jeu : etoiles, Voie lactee, Lune, figures, noms et compas d'etoiles. Le calcul est dans astres.js.
// Noms hawaiiens : Polynesian Voyaging Society ; noms tahitiens : All Skies Encyclopaedia, d'apres T. Henry et C. Teriierooiterai. Voir docs/recherche_etoiles.md.
const NOMS_ETOILES = {                                                       // Hipparcos : [Hawai'i, Tahiti, nom usuel]
  24608: ['Hōkūlei', 'Tahi-ariʻi', 'Capella'], 36850: ['Nānāmua', 'Pipiri', 'Castor'], 37826: ['Nānāhope', 'Rehua', 'Pollux'], 37279: ['Puana', 'ʻAna-tahuʻa-vahine', 'Procyon'], 32349: ['ʻAʻā', 'Taʻurua-fau-papa', 'Sirius'], 30438: ['Ke Aliʻi o Kona i ka Lewa', 'Taʻurua-e-tupu-tai-nanu', 'Canopus'],
  21421: ['Hōkūʻula', 'ʻAna-muri', 'Aldébaran'], 27989: ['Kauluakoko', 'ʻAna-varu', 'Bételgeuse'], 24436: ['Puanakau', 'Mere', 'Rigel'], 11767: ['Hōkūpaʻa', 'ʻAna-niʻa', 'Polaire'], 54061: ['Hikukahi', 'ʻAna-tīpū', 'Dubhe'], 69673: ['Hōkūleʻa', 'ʻAna-tahuʻa-taʻata', 'Arcturus'], 65474: ['Hikianalia', 'ʻAna-roto', 'Spica'],
  61084: ['Kaulia', '', 'Gacrux'], 60718: ['Ka Mole Honua', '', 'Acrux'], 68702: ['Kamailemua', '', 'Hadar'], 71683: ['Kamailehope', '', 'Alpha du Centaure'], 80763: ['Lehuakona', 'ʻAna-mua', 'Antarès'], 85927: ['Ka Maka', 'Pipiri', 'Shaula'], 91262: ['Keoe', 'Meremere', 'Véga'], 97649: ['Humu', '', 'Altaïr'], 102098: ['Hawaiki', 'Piraʻe-tea', 'Deneb'],
  677: ['Manokalanipō', '', 'Alpheratz'], 113881: ['Kākuhihewa', '', 'Scheat'], 1067: ['Piʻilani', '', 'Algenib'], 113963: ['Keawe', '', 'Markab'], 3419: ['Piʻikea', '', 'Diphda'], 113368: ['Kūkaniloko', 'Taʻurua Atu-tahi', 'Fomalhaut'], 7588: ['', '', 'Achernar'], 49669: ['', 'ʻAna-roto', 'Régulus'], 46390: ['', 'ʻAna-heuheu-pō', 'Alphard'],
};
const NOMS_FIGURES = {                                                       // ligne d'etoiles de rattachement (1 a 4) et noms
  KOM: [1, 'Ke Kā o Makaliʻi', '', 'l’Écope'], KHK: [1, 'Ka Heihei o nā Keiki', 'Uru-meremere', 'Orion'], MAK: [1, 'Makaliʻi', 'Matariʻi', 'les Pléiades'], IWI: [2, 'Ka Iwikuamoʻo', '', 'l’Épine dorsale'], NAH: [2, 'Nā Hiku', '', 'la Grande Ourse'], MEE: [2, 'Meʻe', 'Metua-ʻai-papa', 'le Corbeau'], HAN: [2, 'Hānaiakamalama', 'Tau-hā', 'la Croix du Sud'], NAK: [2, 'Nā Kuhikuhi', 'Nā-matarua', 'les Pointeurs'],
  MAN: [3, 'Mānaiakalani', 'Matau-a-Māui', 'l’Hameçon (Scorpion)'], NAV: [3, 'Huinakolu', '', 'Triangle du navigateur'], LUP: [4, 'Ka Lupe o Kawelo', '', 'le Cerf-volant (Pégase)'], IWA: [4, 'ʻIwakeliʻi', '', 'Cassiopée'],
};
const MAISONS = ['Lā', 'ʻĀina', 'Noio', 'Manu', 'Nālani', 'Nā Leo', 'Haka'], QUARTIERS = ['Koʻolau', 'Malanai', 'Kona', 'Hoʻolua'], CARDINAUX = ['ʻĀkau', 'Hikina', 'Hema', 'Komohana'], CARD_FR = ['nord', 'est', 'sud', 'ouest'];
function maison(i) {                                                         // i de 0 (nord) a 31, sens horaire
  i = (i % 32 + 32) % 32; const q = i >> 3, r = i % 8; return r ? { nom: MAISONS[(q % 2 ? r : 8 - r) - 1], quartier: QUARTIERS[q] } : { nom: CARDINAUX[q], quartier: '', fr: CARD_FR[q] };
}
const maisonDe = az => maison(Math.round(((az % 360) + 360) % 360 / 11.25));   // azimut en degres

function creerNuit(scene, monde, sol, amb, leger) {
  const O = { actif: false, lumiere: true, voile: 0,            // lumiere : ce fichier eclaire la scene (traversees) ; sinon c'est ciel.js. voile : part du ciel cachee par les nuages
     ms: Date.UTC(2026, 11, 28, 6), lat: -17.535, lon: -149.57, rythme: 30, accent: 1, traces: 1, noms: 1, langue: 0, compas: 1 };
  const RAYON = 8600, G = new THREE.Group(), U = { M: { value: new THREE.Matrix3() }, inv: { value: new THREE.Matrix3() }, nuit: { value: 0 }, lune: { value: 0 }, accent: { value: .5 }, px: { value: 1 }, vp: { value: new THREE.Vector2(1, 1) }, t: monde.U.t, tex: monde.U.tex, op: { value: 1 } };
  G.visible = false; scene.add(G); const poser = (m, ordre) => { m.frustumCulled = false; m.renderOrder = ordre; m.layers.set(1); G.add(m); return m; };
  const REFR = `vec3 lever(vec3 v){float h=degrees(asin(clamp(v.y,-1.,1.)));if(h>-1.5){h+=1.02/tan(radians(h+10.3/(h+5.11)))/60.;float c=cos(radians(h));vec2 a=normalize(v.xz+1e-6);v=vec3(a.x*c,sin(radians(h)),a.y*c);}return v;}`;
  const melange = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  // --- Voie lactee : bande dessinee dans son vrai plan (coordonnees galactiques), grain inventé ; les deux Nuages de Magellan a leur place
  poser(new THREE.Mesh(new THREE.SphereGeometry(RAYON + 100, 32, 20), new THREE.ShaderMaterial({ ...melange, side: THREE.BackSide, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform mat3 inv;uniform float nuit,lune;uniform sampler2D tex;
    float n(vec2 p){return texture2D(tex,p).b;}
    void main(){vec3 v=normalize(d);if(v.y<-.02)discard;vec3 e=inv*v;
      vec3 g=vec3(dot(e,vec3(-.0548756,-.8734371,-.4838350)),dot(e,vec3(.4941094,-.4448296,.7469822)),dot(e,vec3(-.8676661,-.1980764,.4559838)));
      float l=atan(g.y,g.x),b=degrees(asin(clamp(g.z,-1.,1.))),c=max(g.x,0.);vec2 p=vec2(l*.477,b*.011);
      float w=6.5+7.*c*c*c,f=n(p*2.)*.55+n(p*5.+.3)*.3+n(p*12.+.7)*.15;
      float s=exp(-b*b/(w*w))*(.35+.65*pow(.5+.5*g.x,1.5))*(.45+1.1*f);
      s*=1.-.75*smoothstep(.42,.6,n(p*3.+.13)*.6+f*.4)*exp(-pow((b-1.5)/(2.+3.*c),2.))*smoothstep(-.3,.5,g.x);
      float L=degrees(acos(clamp(dot(e,vec3(.0546,.3410,-.9385)),-1.,1.))),S=degrees(acos(clamp(dot(e,vec3(.2879,.0675,-.9553)),-1.,1.)));
      s+=.55*exp(-L*L/7.)*(.5+f)+.4*exp(-S*S/1.8);
      s*=nuit*(1.-.8*lune)*smoothstep(0.,.22,v.y);gl_FragColor=vec4(mix(vec3(.55,.66,.95),vec3(1.,.86,.68),c*c*exp(-b*b/160.))*s*.05,1.);${FIN}}` })), -9.8);

  // --- etoiles, puis les cinq planetes dans les dernieres cases
  const NE = Astres.N, NP = 5, T = NE + NP, pos = new Float32Array(T * 3), mag = new Float32Array(T), teinte = new Float32Array(T * 3), acc = new Float32Array(T);
  const dansFigure = new Set(Object.entries(FIGURES).filter(([k]) => NOMS_FIGURES[k]).flatMap(([, l]) => l.flat()));
  const couleur = bv => { const t = borne((bv + .3) / 2, 0, 1), c = t < .3 ? [.68 + t * 1.07, .80 + t * .67, 1] : [1, 1 - (t - .3) * .62, 1 - (t - .3) * 1.05]; return c; };
  for (let i = 0; i < NE; i++) { const k = i * 7, h = ETOILES[k + 6]; mag[i] = ETOILES[k + 2] / 100; teinte.set(couleur(ETOILES[k + 3] / 100), i * 3); acc[i] = NOMS_ETOILES[h] || dansFigure.has(h) || mag[i] < 1.6 ? 1 : 0; }
  for (let i = 0; i < NP; i++) { teinte.set([[1, .9, .8], [1, .98, .9], [1, .62, .4], [1, .95, .85], [1, .9, .7]][i], (NE + i) * 3); acc[NE + i] = 0; }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('mag', new THREE.BufferAttribute(mag, 1)); ge.setAttribute('teinte', new THREE.BufferAttribute(teinte, 3)); ge.setAttribute('acc', new THREE.BufferAttribute(acc, 1));
  poser(new THREE.Points(ge, new THREE.ShaderMaterial({ ...melange, uniforms: U,
    vertexShader: REFR + `attribute float mag,acc;attribute vec3 teinte;uniform mat3 M;uniform float px,accent,nuit,lune,t;varying vec4 c;
    void main(){vec3 v=lever(M*position);float air=1./(max(v.y,0.)+.09),m=mag+.13*(air-1.);                 // plus bas, plus d'air a traverser
      float I=exp(-.921*m),a=acc*accent,vis=smoothstep(0.,.2,nuit)*smoothstep(0.,1.4,6.2-2.4*lune-7.5*(1.-nuit)-m+a),s=(2.1+7.*pow(I,.5))*(1.+.35*a);
      float sc=1.+.16*sin(t*(5.+fract(mag*91.)*5.)+position.x*900.)*smoothstep(.45,.0,v.y);
      c=vec4(mix(vec3(1.),teinte,.75),min(2.4*pow(I,.34)*(1.+.75*a),2.6)*vis*sc);gl_PointSize=s*px;
      gl_Position=v.y<-.02?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(v*${RAYON}.,1.);}`,
    fragmentShader: `varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;float f=exp(-r*r*7.)*1.2+.16*pow(max(0.,1.-r),2.);gl_FragColor=vec4(c.rgb*f*c.a,1.);${FIN}}` })), -9);

  // --- traits des figures : rubans fins, raccourcis pour laisser respirer les etoiles
  const A = [], B = [], C = [], I = []; for (const [k, lignes] of Object.entries(FIGURES)) if (NOMS_FIGURES[k]) for (const l of lignes) for (let i = 1; i < l.length; i++) { const n = A.length / 3, a = Astres.etoileJ2000(Astres.parHip.get(l[i - 1]), O.ms), b = Astres.etoileJ2000(Astres.parHip.get(l[i]), O.ms); for (const [p, q, e] of [[a, b, -1], [a, b, 1], [b, a, 1], [b, a, -1]]) { A.push(...p); B.push(...q); C.push(e); } I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  const gt = new THREE.BufferGeometry(); gt.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); gt.setAttribute('autre', new THREE.Float32BufferAttribute(B, 3)); gt.setAttribute('cote', new THREE.Float32BufferAttribute(C, 1)); gt.setIndex(I);
  const traits = poser(new THREE.Mesh(gt, new THREE.ShaderMaterial({ ...melange, side: THREE.DoubleSide, uniforms: { ...U, op: { value: .3 } },
    vertexShader: REFR + `attribute vec3 autre;attribute float cote;uniform mat3 M;uniform vec2 vp;uniform float px;varying float h;
    void main(){vec3 a=lever(M*position),b=lever(M*autre);float d=length(b-a);vec3 p=normalize(mix(a,b,min(.3,.014/d)));h=p.y;vec4 P=projectionMatrix*modelViewMatrix*vec4(p*${RAYON}.,1.),Q=projectionMatrix*modelViewMatrix*vec4(b*${RAYON}.,1.);
      if(P.w<=0.&&Q.w>0.)P=mix(P,Q,(1.-P.w)/(Q.w-P.w));else if(Q.w<=0.&&P.w>0.)Q=mix(Q,P,(1.-Q.w)/(P.w-Q.w));
      vec2 u=normalize((Q.xy/Q.w-P.xy/P.w)*vp+1e-5);P.xy+=vec2(-u.y,u.x)/vp*cote*px*1.3*P.w;gl_Position=P;}`,
    fragmentShader: `varying float h;uniform float op,nuit;void main(){gl_FragColor=vec4(vec3(.42,.72,1.)*op*nuit*smoothstep(-.02,.03,h),1.);${FIN}}` })), -9.4);

  // --- etiquettes : une seule image pour tous les textes, un seul dessin
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const texte = new THREE.CanvasTexture(cv); texte.colorSpace = THREE.SRGBColorSpace; texte.generateMipmaps = false; texte.minFilter = THREE.LinearFilter;
  const matE = fixe => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, image: { value: texte }, op: { value: 1 }, M: fixe ? { value: new THREE.Matrix3() } : U.M }, vertexShader: REFR + `attribute vec4 coin;attribute vec2 uvs;uniform mat3 M;uniform vec2 vp;uniform float px;varying vec2 q;varying float h;void main(){q=uvs;vec3 v=${fixe ? 'position' : 'lever(M*position)'};h=${fixe ? '1.' : 'v.y'};vec4 p=projectionMatrix*modelViewMatrix*vec4(v*${fixe ? '25' : RAYON}.,1.);p.xy+=(coin.xy+coin.zw)*2.*px/vp*p.w;gl_Position=p;}`, fragmentShader: `varying vec2 q;varying float h;uniform sampler2D image;uniform float op,nuit;void main(){vec4 c=texture2D(image,q);gl_FragColor=vec4(c.rgb/max(c.a,.01),c.a*op*smoothstep(.0,.05,h));${FIN}}` });
  const etiq = poser(new THREE.Mesh(new THREE.BufferGeometry(), matE(false)), -8), rond = poser(new THREE.Mesh(new THREE.BufferGeometry(), matE(true)), 6); rond.material.depthTest = true;
  function ecrire() {
    const g = cv.getContext('2d'), F = 'Outfit,"Segoe UI",system-ui,sans-serif'; g.clearRect(0, 0, 2048, 1024); g.textBaseline = 'middle'; let X = 4, Y = 4;
    const lots = [{ p: [], c: [], u: [], i: [] }, { p: [], c: [], u: [], i: [] }];
    const mot = (lot, v, t, taille, coul, dx, dy, t2) => {                   // taille en pixels d'ecran, image deux fois plus fine
      if (!t) return; const h = taille * 2.7 + (t2 ? taille * 2 : 0); g.font = `600 ${taille * 2}px ${F}`; let w = g.measureText(t).width; if (t2) { g.font = `500 ${taille * 1.6}px ${F}`; w = Math.max(w, g.measureText(t2).width); } w += 12; if (X + w > 2044) { X = 4; Y += 66; }
      g.textAlign = 'center'; g.shadowColor = 'rgba(0,8,20,.9)'; g.shadowBlur = 7; g.fillStyle = coul; g.font = `600 ${taille * 2}px ${F}`; g.fillText(t, X + w / 2, Y + taille * 1.35); if (t2) { g.font = `500 ${taille * 1.6}px ${F}`; g.globalAlpha = .75; g.fillText(t2, X + w / 2, Y + taille * 3.4); g.globalAlpha = 1; } g.shadowBlur = 0;
      const L = lots[lot], n = L.p.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { L.p.push(...v); L.c.push((a - .5) * w / 2, (.5 - b) * h / 2, dx, dy); L.u.push((X + a * w) / 2048, 1 - (Y + b * h) / 1024); } L.i.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); X += w + 16;
    };
    const k = O.langue, nomme = q => k === 1 ? q[1] || '' : k === 2 ? q[2] : q[0] || q[2];
    for (const [h, q] of Object.entries(NOMS_ETOILES)) mot(0, Astres.etoileJ2000(Astres.parHip.get(+h), O.ms), nomme(q), 11, '#ffe9b8', 0, -15);
    for (const [f, q] of Object.entries(NOMS_FIGURES)) { const m = [0, 0, 0], l = [...new Set(FIGURES[f].flat())]; for (const h of l) Astres.etoileJ2000(Astres.parHip.get(h), O.ms).forEach((x, i) => m[i] += x); const n = Math.hypot(...m), v = m.map(x => x / n), nom = nomme(q.slice(1)); mot(0, v, nom, 13, '#8fc6ff', f === 'NAK' ? 96 : 0, f === 'NAK' ? 4 : f === 'MAK' ? 20 : f === 'HAN' ? 50 : 32, k === 2 ? '' : q[3]); }
    for (let i = 0; i < 32; i++) { const m = maison(i), a = i * Math.PI / 16, card = i % 8 === 0, e = -.021; mot(1, [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], m.nom, card ? 15 : 12.5, card ? '#ffd76a' : '#cfe6ea', 0, -8, card ? m.fr : i % 8 === 4 ? m.quartier : ''); }
    [etiq, rond].forEach((o, i) => { const L = lots[i], b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); b.setAttribute('coin', new THREE.Float32BufferAttribute(L.c, 4)); b.setAttribute('uvs', new THREE.Float32BufferAttribute(L.u, 2)); b.setIndex(L.i); o.geometry.dispose(); o.geometry = b; }); texte.needsUpdate = true; if (Y > 960) console.warn('Etiquettes : image trop petite');
  }

  // --- compas : une bande fine posee sur l'horizon, un trait par limite de maison, un point au centre
  const bande = poser(new THREE.Mesh(new THREE.CylinderGeometry(4150, 4150, 150, 128, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { vise: { value: -9 }, op: { value: 1 } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float vise,op;void main(){float a=atan(p.x,-p.z)*16./3.14159265,y=p.y/4150.;float d=abs(fract(a)-.5),m=abs(fract(a+.5)-.5);
      float l=(1.-smoothstep(.0006,.0014,abs(y+.0015)))*.5;float tr=(1.-smoothstep(.007,.013,d))*step(-.006,y)*step(y,.004)*.75;float c4=abs(fract(a/8.+.5)-.5)*8.;float pt=(1.-smoothstep(.012,.02,m))*step(-.0035,y)*step(y,.0012+.007*step(c4,.4))*.95;
      float v=0.;if(vise>-8.){float q=abs(mod(a-vise+16.,32.)-16.);v=step(q,.5)*step(-.0045,y)*step(y,.0035)*.55;}
      gl_FragColor=vec4(mix(vec3(.62,.86,.9),vec3(1.,.84,.4),max(v>0.?1.:0.,step(c4,.4))),max(max(l,tr),max(pt,v))*op);${FIN}}` })), 5);

  bande.scale.setScalar(25 / 4150);                                             // tout pres, pour passer devant l'eau mais derriere la pirogue

  // --- Lune : disque un peu grossi (x 1,6), eclaire du bon cote
  const mLune = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { L: { value: new THREE.Vector3() }, op: { value: 1 }, tex: U.tex }, vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform vec3 L;uniform float op;uniform sampler2D tex;void main(){float r=length(p)*4.;float halo=.10*pow(max(0.,1.-r/4.),2.5);vec2 q=p*4.;float z=sqrt(max(0.,1.-dot(q,q)));float e=smoothstep(-.06,.12,dot(vec3(q,z),L)),d=1.-smoothstep(.94,1.,r),m=.78+.3*smoothstep(.35,.7,texture2D(tex,q*.045+.2).b);
      gl_FragColor=vec4(mix(vec3(.75,.85,1.),vec3(1.,.97,.9)*m*(.03+1.25*e),d),max(d,halo*(.3+.7*max(L.z*.5+.5,0.)))*op);${FIN}}` });
  const lune = poser(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mLune), -8.5); { const s = RAYON * Math.tan(.2666 * RAD) * 2 * 1.6 * 4; lune.scale.set(s, s, 1); }

  let anneeVue = null, planeteVue = 0, ciel = null; const m3 = (m, a) => m.set(...a[0], ...a[1], ...a[2]), V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  const base = { sol: sol.color.clone(), si: sol.intensity, amb: amb.color.clone(), bas: amb.groundColor.clone(), ai: amb.intensity, soleil: SOLEIL.clone() }, brume = scene.fog.color.clone(), nuitBrume = new THREE.Color(.006, .012, .022), froid = new THREE.Color(.55, .68, 1);
  const JOUR = { cH: [.50, .70, .78], cM: [.17, .45, .76], cZ: [.03, .16, .46], cR: [0, 0, 0], cS: [1, .82, .55], disque: [1, .9, .7] }, NOIR = { cH: [.0040, .0074, .0135], cM: [.0025, .0047, .0096], cZ: [.0010, .0019, .0056] };
  function maj(s, dt, cam, vue) {
    G.visible = O.actif; if (!O.actif) { if (ciel) { ciel = null; SOLEIL.force = 1; for (const k in JOUR) monde.U[k].value.set(...JOUR[k]); monde.U.jour.value = monde.U.eauJ.value = 1; SOLEIL.copy(base.soleil); sol.color.copy(base.sol); sol.intensity = base.si; amb.color.copy(base.amb); amb.groundColor.copy(base.bas); amb.intensity = base.ai; scene.fog.color.copy(brume); } return; }
    O.ms += dt * 1000 * O.rythme;
    const an = Math.floor(Astres.jours(O.ms) / 365.25); if (an !== anneeVue) { anneeVue = an; for (let i = 0; i < NE; i++) pos.set(Astres.etoileJ2000(i, O.ms), i * 3); ge.attributes.position.needsUpdate = true; planeteVue = 0; ecrire(); }
    const M = Astres.matrice(O.ms, O.lat, O.lon); m3(U.M.value, M); U.inv.value.copy(U.M.value).transpose(); ciel = Astres.mobiles(O.ms, O.lat, O.lon);
    if (Math.abs(O.ms - planeteVue) > 6e5) { planeteVue = O.ms; ciel.planetes.forEach((p, i) => { V.set(...p.v).applyMatrix3(U.inv.value); pos.set([V.x, V.y, V.z], (NE + i) * 3); mag[NE + i] = p.mag; }); ge.attributes.position.needsUpdate = ge.attributes.mag.needsUpdate = true; }
    const lim = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, hs = ciel.soleil.haut, jour = lim(-13, 2, hs), l = ciel.lune, cl = Math.pow(l.part, 1.6) * lim(-1, 12, l.haut) * (1 - jour);
    U.nuit.value = (1 - lim(-17, -5, hs)) * (O.lumiere ? 1 : 1 - O.voile); U.lune.value = cl; U.accent.value = [0, .55, 1.25][O.accent]; U.px.value = vue.px; U.vp.value.set(vue.w, vue.h);
    if (O.lumiere) {
    const W = monde.U, j2 = jour * jour, parLune = hs < -7; W.jour.value = j2 + (.10 + .25 * cl) * (1 - j2); W.eauJ.value = j2 + (.022 + .07 * cl) * (1 - j2); for (const k in NOIR) W[k].value.set(...NOIR[k].map((v, i) => v * (1 + 3 * cl) * (1 - j2) + JOUR[k][i] * j2));
    SOLEIL.set(...(parLune ? l.v : ciel.soleil.v)); parLune ? W.cS.value.set(.055, .065, .085).multiplyScalar(cl) : W.cS.value.set(1, .55, .25).multiplyScalar(.12 + jour); W.disque.value.set(1, 1.09, 1.28).multiply(W.cS.value);
    if (parLune) { sol.color.copy(froid); sol.intensity = .10 + .75 * cl; } else { sol.color.copy(base.sol); sol.intensity = base.si * lim(-4, 12, hs); }
    SOLEIL.force = Math.max(jour, .02 + .3 * cl); amb.color.copy(froid).lerp(base.amb, jour); amb.groundColor.copy(nuitBrume).lerp(base.bas, jour); amb.intensity = .42 + .35 * cl + (base.ai - .42) * jour; scene.fog.color.copy(nuitBrume).lerp(brume, j2);
    }
    G.position.set(cam.position.x, Math.max(0, cam.position.y), cam.position.z);
    lune.visible = l.haut > -1; if (lune.visible) { V.set(...l.v); lune.position.copy(V).multiplyScalar(RAYON - 50); X.set(-V.z, 0, V.x).normalize(); Y.crossVectors(X, V).normalize(); lune.matrixAutoUpdate = false; const sx = lune.scale.x; lune.matrix.makeBasis(X, Y, V.clone().negate()).scale(lune.scale).setPosition(lune.position); lune.matrixWorldNeedsUpdate = true; const q = ciel.soleil.v; mLune.uniforms.L.value.set(q[0] * X.x + q[1] * X.y + q[2] * X.z, q[0] * Y.x + q[1] * Y.y + q[2] * Y.z, -(q[0] * V.x + q[1] * V.y + q[2] * V.z)); mLune.uniforms.op.value = lim(-1, 1, l.haut) * (1 - .6 * jour) * (O.lumiere ? 1 : 1 - .85 * O.voile); }
    traits.visible = O.traces > 0 && U.nuit.value > .05; traits.material.uniforms.op.value = [0, .17, .42][O.traces]; etiq.visible = O.noms > 0 && U.nuit.value > .2; bande.visible = rond.visible = O.compas === 1 && (O.lumiere || O.sombre); O.sombre = hs < -6;
  }
  // --- autre presentation du compas : un cadran rond, proue en haut ; les points sont les etoiles connues proches de l'horizon
  function cadran(c, s, but) {
    const k = Math.min(devicePixelRatio, 2.5), W = c.clientWidth; if (!W) return; if (c.width !== Math.round(W * k)) c.width = c.height = Math.round(W * k); const g = c.getContext('2d'); g.setTransform(c.width / 240, 0, 0, c.width / 240, c.width / 2, c.width / 2); g.clearRect(-120, -120, 240, 240); g.fillStyle = 'rgba(3,16,28,.72)'; g.beginPath(); g.arc(0, 0, 119, 0, 7); g.fill();
    const ici = Math.round(((s.cap / RAD) % 360 + 360) % 360 / 11.25) % 32; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 32; i++) { const m = maison(i), a = i * Math.PI / 16 - s.cap, card = i % 8 === 0; g.save(); g.rotate(a); if (i === ici) { g.fillStyle = 'rgba(255,215,106,.22)'; g.beginPath(); g.arc(0, 0, 118, -Math.PI / 2 - Math.PI / 32, -Math.PI / 2 + Math.PI / 32); g.lineTo(0, 0); g.fill(); } g.strokeStyle = 'rgba(207,230,234,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.sin(Math.PI / 32) * 76, -Math.cos(Math.PI / 32) * 76); g.lineTo(Math.sin(Math.PI / 32) * 118, -Math.cos(Math.PI / 32) * 118); g.stroke(); g.translate(0, -98); g.rotate(-Math.PI / 2); if (Math.sin(a) < 0) g.rotate(Math.PI); g.fillStyle = card ? '#ffd76a' : i === ici ? '#fff' : '#cfe6ea'; g.font = `600 ${card ? 11 : 10.5}px Outfit,system-ui,sans-serif`; g.fillText(card ? m.fr : m.nom, 0, 0); g.restore(); }
    if (but != null) { g.save(); g.rotate(but - s.cap); g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(0, -76); g.lineTo(8, -60); g.lineTo(-8, -60); g.fill(); g.restore(); }   // cap a tenir
    g.strokeStyle = 'rgba(207,230,234,.35)'; g.beginPath(); g.arc(0, 0, 76, 0, 7); g.stroke(); for (const h of Object.keys(NOMS_ETOILES)) { const p = Astres.etoile(+h, O.ms, O.lat, O.lon); if (p.haut < 0 || p.haut > 35) continue; const a = p.az * RAD - s.cap, r = 72 - p.haut * .9; g.fillStyle = p.haut < 15 ? '#ffe9b8' : 'rgba(255,233,184,.4)'; g.beginPath(); g.arc(Math.sin(a) * r, -Math.cos(a) * r, p.haut < 15 ? 3 : 2, 0, 7); g.fill(); }
    g.fillStyle = '#c98a58'; g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(7, 0, 0, 26); g.quadraticCurveTo(-7, 0, 0, -26); g.fill();
  }
  return { O, maj, ecrire, cadran, get ciel() { return ciel; }, viser(az) { bande.material.uniforms.vise.value = az == null ? -9 : (Math.round((az % 360 + 360) % 360 / 11.25) % 32 + 16) % 32 - 16; } };
}


// Le Holopuni : pièces de la CAO (modele_holopuni.js), une voile, un balancier de chaque côté, équipage de trois. Outils communs dans pirogue.js.
// Repère coque : x = bâbord, y = haut depuis le dessous de coque, z = avant. La proue est toujours en +z.
function creerHolopuni(scene, T) {
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), lisse = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }, EAU = .206, M = MODELE_HOLOPUNI;
  const racine = new THREE.Group(), corps = new THREE.Group(); racine.rotation.order = 'YXZ'; corps.position.y = -EAU; racine.add(corps); scene.add(racine);
  const forme = n => { const q = M.g[n], p = T.deco(q.p, Int16Array), f = new Float32Array(p.length); for (let i = 0; i < p.length; i++) f[i] = p[i] / M.pas; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(T.deco(q.n, Int8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(T.deco(q.i, Uint16Array), 1)); return g; };
  const piece = (n, mat, pere = corps, deux) => { const m = new THREE.Mesh(forme(n), mat); m.castShadow = m.receiveShadow = true; pere.add(m); if (deux) { const k = new THREE.Mesh(m.geometry, mat); k.scale.x = -1; k.castShadow = k.receiveShadow = true; pere.add(k); } return m; };
  // Peinture : TEINTES et PEINTURE viennent de la page 3D du modèle (Holopuni/Web/index.html). p est en unités de la CAO, b(limite, valeur) passe de 0 à 1.
  const TEINTES = { bois: 0xac5e29, creme: 0xe9dcc0, noir: 0x1a1a1b, rouge: 0xa8322f, beige: 0xc9b396, toile: 0xcfd0cf }, PEINTURE = {
    coque: 'c=mix(creme,bois,b(2.77,p.z));c=mix(c,noir,b(2.5,p.z)*(1.-b(3.5,p.z)));c=mix(c,noir,b(72.4,p.y)*(1.-b(106.,p.y))*b(6.95+.25*smoothstep(80.,90.,p.y)+.36*smoothstep(88.5,97.5,p.y)+.13*(1.-smoothstep(72.7,73.2,p.y)),p.z));c=mix(c,noir,step(.5,vZone)*(1.-b(56.,p.y)*(1.-b(72.85,p.y))*b(5.3,p.z)));',
    ama: 'c=creme;',
    iato: 'c=bois;',
    derive: 'c=bois;',
    raccord: 'c=bois;',
    filet: 'c=toile;',
    mat: 'c=noir;',
    bome: 'c=noir;',
    voile: 'float g=44.81-p.y,d=(p.z-29.71)*.9532-g*.3025,h=(200.-p.z)*.6167-g*.7872;float t=1.-smoothstep(.12,.3,min(abs(g-31.),abs(g-63.)));c=rouge*(1.-.22*t);c=mix(c,beige,max(1.-b(9.+g*.035,d),1.-b(12.,h)));c=mix(rouge*.82,c,b(3.4,g));' };
  const EN_TETE = Object.entries(TEINTES).map(([n, h]) => { const c = new THREE.Color(h); if (!THREE.ColorManagement?.enabled) c.convertSRGBToLinear(); return `const vec3 ${n}=vec3(${[c.r, c.g, c.b].map(x => x.toFixed(5))});`; }).join('') + 'float b(float l,float x){float w=max(fwidth(x),1e-4)*.7;return smoothstep(l-w,l+w,x);}\n';
  const E = 9.144 / 282.12, peindre = (n, z0 = 0) => `{vec3 q=vPos/${E.toFixed(7)},p=vec3(-q.x,q.z+${(6.57 + z0 / E).toFixed(3)},q.y-13.89),c;${PEINTURE[n]}diffuseColor.rgb=c;}`;
  const peinte = (n, pere = corps, deux, z0 = 0) => { const m = new THREE.MeshStandardMaterial({ roughness: n === 'filet' ? .95 : .4 }); m.customProgramCacheKey = () => 'holo' + n; m.onBeforeCompile = s => {
    s.vertexShader = 'attribute float zone;varying vec3 vPos;varying float vZone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos=position;vZone=zone;'); s.fragmentShader = 'varying vec3 vPos;varying float vZone;\n' + EN_TETE + s.fragmentShader.replace('#include <color_fragment>', peindre(n, z0)); };
    const o = piece(n, m, pere, deux), g = o.geometry, z = M.g[n].z; g.setAttribute('zone', new THREE.BufferAttribute(new Float32Array(z ? T.deco(z, Uint8Array) : g.attributes.position.count), 1)); return o; };
  peinte('coque'); peinte('ama', corps, true); peinte('iato'); peinte('raccord'); peinte('derive'); peinte('mat'); peinte('filet', corps, true);

  // cockpits au sec : couvercle invisible, juste au-dessus du niveau de l'eau
  const couvercle = new THREE.Mesh(new THREE.PlaneGeometry(.4, 5.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); couvercle.position.set(0, .49, .28); couvercle.renderOrder = 1; couvercle.layers.set(1); corps.add(couvercle);

  // gréement : bôme de la CAO, voile tendue entre les trois coins relevés sur la CAO, avec un creux du côté sous le vent
  const gree = new THREE.Group(), uni = { batt: { value: 0 }, t: { value: 0 }, solV: T.uni.solV }; gree.position.z = 1.275; corps.add(gree); peinte('bome', gree, false, 1.275);
  const HAUT = v3(0, 6.932, -.039), BAS = v3(0, 1.413, -.039), COIN = v3(0, 2.512, -3.498), nu = 34, nv = 22, p = [], id = [], vs = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu * .998, c = j / nv, a = BAS.clone().lerp(HAUT, u), b = COIN.clone().lerp(HAUT, u), q = a.clone().lerp(b, c), l = a.distanceTo(b);
    p.push(l * .1 * Math.sin(Math.PI * Math.pow(c, .8)) * (1 - .75 * (1 - u) ** 6), q.y, q.z); vs.push(u, c, l);
    if (i && j) { const k = i * (nv + 1) + j; id.push(k, k - 1, k - nv - 1, k - 1, k - nv - 2, k - nv - 1); }
  }
  const gV = new THREE.BufferGeometry(); gV.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gV.setAttribute('vs', new THREE.Float32BufferAttribute(vs, 3)); gV.setIndex(id); gV.computeVertexNormals();
  const mV = new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide });
  mV.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = 'attribute vec3 vs;uniform float batt,t;varying vec3 vPos;varying float vB;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;vPos=position;float bd=smoothstep(.02,.9,vs.y)*smoothstep(0.,.25,vs.z);
      float ph=vs.y*vs.z*2.4-t*11.+vs.x*5.;transformed.x+=(sin(ph)+.6*sin(ph*1.7-t*4.))*batt*bd*.16;vB=batt*bd*cos(ph);`);
    s.fragmentShader = 'uniform vec3 solV;varying vec3 vPos;varying float vB;\n' + EN_TETE + s.fragmentShader.replace('#include <color_fragment>', peindre('voile', 1.275) + 'diffuseColor.rgb*=1.+vB*.16;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat contre=max(-dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),solV),0.);totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.8,.6)*contre*1.2+.16);`);
  };
  const voileM = new THREE.Mesh(gV, mV); voileM.castShadow = true; voileM.frustumCulled = false; gree.add(voileM); let creux = 1;
  // attaches de la voile au mât
  for (let i = 0; i < 6; i++) { const y = 1.62 + i * 1.0, f = T.corde(.012, gree); for (const x of [-.085, .085]) T.corde(.011, gree)(v3(x, y, .06), v3(x * .3, y, -.1)); f(v3(-.085, y, .06), v3(.085, y, .06)); }
  const ecoute = T.corde(.013, corps), PRISE = v3(0, 1.75, -.98), PONT = v3(0, .95, .3), pt = v3(0, 0, 0);
  const flamme = Array.from({ length: 7 }, () => T.corde(.014, corps, new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: 1 })));

  // rame : absente du modèle, ajoutée pour le jeu. Tenue contre la coque, du côté sous le vent.
  const rame = new THREE.Group(), mR = T.bois(0xb98a56, [16, 6, 16], .5); corps.add(rame);
  { const add = (g, y, sx = 1, sz = 1) => { const m = new THREE.Mesh(g, mR); m.position.y = y; m.scale.set(sx, 1, sz); m.castShadow = true; rame.add(m); }; add(new THREE.CylinderGeometry(.017, .019, 1.5, 10), -.2); add(new THREE.CapsuleGeometry(.02, .12, 4, 8).rotateZ(Math.PI / 2), .56); add(new THREE.SphereGeometry(.34, 18, 14), -1.12, .07, .36); }

  // équipage : barreur (cockpit arrière), écoutier (cockpit du milieu), un équipier sur le trampoline au vent
  const bras = [], barreur = T.marin(0, 'siege', corps, bras), ec = T.marin(1, 'siege', corps), leste = T.marin(3, 'filet', corps);
  for (const q of bras) barreur.add(q[0], q[1]); barreur.position.set(0, .56, -2.02); ec.position.set(0, .52, -.08);
  const h1 = v3(0, 0, 0), h2 = v3(0, 0, 0), d = v3(0, 0, 0), X = v3(0, 0, 0), mx = new THREE.Matrix4(), X4 = new THREE.Matrix4(), va = v3(0, 0, 0), vb = v3(0, 0, 0); let bord = null, incl = .6;
  // mains du barreur : un poing sur le manche, un poing sur la poignée
  const poings = bras.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), bras[0][0].material); m.scale.set(1.05, .85, 1.1); m.castShadow = true; rame.add(m); return m; });
  // Le plus bas possible sans rien toucher (demande du 2026-12-26) : trouvé par recherche, marge d'environ 2 cm ; seul le passage du manche par-dessus la tête reste haut.
  // passage de la rame, tous les cinquièmes du demi-geste : direction de la pale (azimut depuis l'avant, hauteur, en degrés) et point tenu (x vers la rame, y, z)
  const CHEMIN = [null, [118, -52, .36, .98, -1.76], [67, -38, .37, .9, -1.55], [75, -13, .15, .96, -1.61], [65, -8, .14, 1.41, -1.56], [0, -21.5, 0, 1.49, -1.56]].map(k => k && { d: [Math.sin(k[0] * RAD) * Math.cos(k[1] * RAD), Math.sin(k[1] * RAD), Math.cos(k[0] * RAD) * Math.cos(k[1] * RAD)], o: k.slice(2) });
  const ax = v3(0, 0, 0), ay = v3(0, 0, 0), az = v3(0, 0, 0), pl = v3(0, 0, 0), D = v3(0, 0, 0), O = v3(0, 0, 0);
  // courbe lisse par des points réguliers ; fin : point suivant le dernier (par défaut, symétrique)
  const courbe = (c, p, fin = c[c.length - 2]) => { const n = c.length - 1, x = Math.min(p * n, n - 1e-6), i = Math.floor(x), t = x - i, b = c[i], d = c[i + 1], a = i ? c[i - 1] : b, e = i + 2 > n ? fin : c[i + 2]; return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); };
  const trajet = (ch, p, d0, o0, sg, D, O) => { for (let j = 0; j < 3; j++) { const m = j ? 1 : -sg, s = j ? 1 : -1, cd = ch.map(k => k ? k.d[j] * m : d0.getComponent(j)), co = ch.map(k => k ? k.o[j] * m : o0.getComponent(j)); D.setComponent(j, courbe(cd, p, s * cd[4])); O.setComponent(j, courbe(co, p, s * co[4])); } };
  const PENTE = .297, angle = s => Math.PI - s.cap;

  return {
    racine, angle, lumiere(vue) { T.uni.solV.value.copy(SOLEIL).transformDirection(vue).multiplyScalar(SOLEIL.force ?? 1); },
    maj(s, t, dt) {
      const b = s.bout; if (bord === null || dt > .5) bord = -b; bord += borne(-b - bord, -dt * .75, dt * .75); const co = lisse((bord + 1) / 2) * 2 - 1;   // +1 : vent à bâbord
      racine.position.set(s.x, hauteurEau(s.x, s.z, t) * .6 + .1 * Math.max(0, Math.abs(Math.sin(s.gite)) - .25), s.z); racine.rotation.set(Math.sin(t * 1.25) * .009 + Math.sin(t * .8) * .006, angle(s), -b * s.gite + Math.sin(t * 1.05) * .006);
      const faseye = s.chavire ? 0 : borne(1 - s.m.alpha / 6, 0, 1); gree.rotation.y = -b * s.bome + faseye * Math.sin(t * 9) * .03; const c = -b * s.bome > 0 ? -1 : 1;
      creux += (c - creux) * Math.min(1, dt * 4); voileM.scale.x = Math.abs(creux) < .05 ? (creux < 0 ? -.05 : .05) : creux; uni.batt.value += (faseye - uni.batt.value) * Math.min(1, dt * 5); uni.t.value = t;
      gree.updateMatrix(); pt.copy(PRISE).applyMatrix4(gree.matrix); PONT.set(.28 * .3 * co, .95, .3); ecoute(pt, PONT); couvercle.visible = !s.chavire;
      const w = s.m.beta || 0, wx = b * Math.sin(w), wz = -Math.cos(w); va.set(0, 6.9, 1.275); flamme.forEach((f, j) => { const o = Math.sin(t * 7 - j * .9) * .3; vb.set(va.x + (wx + wz * o) * .11, va.y - .025, va.z + (wz - wx * o) * .11); f(va, vb); va.copy(vb); });
      // rame : le bord change en passant par-dessus la coque
      // geste relevé sur la vidéo de l'utilisateur (2026-12-26) : la main basse reste à la hanche et sert de pivot, la main haute va de devant, bras tendu, à devant la bouche
      const cible = mel(80, 4, s.pale); incl += (cible * RAD - incl) * Math.min(1, dt * 5); const en = borne((80 - incl / RAD) / 76, 0, 1);
      const haut = 1 - co * co, sg = bord < 0 ? -1 : 1, p = 1 - Math.abs(bord);
      rame.position.set(-sg * .3, mel(.83, .82, en), mel(-1.97, -1.84, en)); rame.rotation.set(incl, 0, -sg * mel(.04, .2, en)); rame.updateMatrix(); let gH = .56, gB = -.1;
      if (p > 0) {   // changement de côté (vidéo du 2026-12-26) : la pale sort sur le côté, monte, puis passe à plat devant le barreur ; même geste à l'envers de l'autre côté
        rame.matrix.extractBasis(ax, ay, az); const e = lisse(p / .3);
        trajet(CHEMIN, p, ay.negate(), rame.position, sg, D, O); D.normalize(); pl.set(sg * D.z, 0, -sg * D.x).normalize(); if (pl.dot(az) < 0) pl.negate();
        az.lerp(pl, e); az.addScaledVector(D, -az.dot(D)).normalize(); ay.copy(D).negate(); ax.crossVectors(ay, az); rame.position.copy(O); rame.quaternion.setFromRotationMatrix(mx.makeBasis(ax, ay, az)); rame.updateMatrix();
        gH = courbe([.56, .52, .45, .32, .14, 0], p); gB = courbe([-.1, -.1, -.12, -.12, -.06, 0], p);
      }
      // équipier du côté du vent
      const xl = mel(.55, 1.45, s.equip) * co, pente = co * PENTE; leste.position.set(xl, .775 + Math.abs(xl) * PENTE + .3 * haut, .45); leste.rotation.set(0, co > 0 ? -Math.PI / 2 : Math.PI / 2, 0); leste.rotation.x = Math.abs(pente); leste.buste.rotation.x = -.9 * (Math.abs(pente) + borne(s.gite, -.1, .5));   // assis sur la pente du trampoline, buste redressé
      ec.rotation.y = .25 * co; barreur.rotation.y = -.1 * co; barreur.buste.rotation.set(mel(.22, .06, en), -co * mel(.62, .38, en), -co * borne(s.gite, -.3, .4) * .8 + co * mel(.08, .2, en));
      barreur.updateMatrix(); barreur.buste.updateMatrix(); mx.copy(barreur.matrix).invert(); this.prise = 0;
      for (const [n, [ha, ba, e]] of bras.entries()) {
        const h = e * sg > 0, y = h ? gH : gB, k2 = lisse(p / .5); 
        h1.set(e * .19, .44, .02).applyMatrix4(barreur.buste.matrix); h2.set(0, y, 0).applyMatrix4(rame.matrix); h2.x += e * .045 * lisse((p - .6) / .4); poings[n].position.copy(h2).applyMatrix4(X4.copy(rame.matrix).invert()); h2.applyMatrix4(mx);   // main haute : côté au vent
        d.copy(h2).sub(h1); this.prise = Math.max(this.prise, d.length() / (T.BR_H + T.BR_B)); const A = T.BR_H, B = T.BR_B, l = Math.min(d.length(), A + B - .004); d.normalize(); const k = (l * l + A * A - B * B) / (2 * l), r = Math.sqrt(Math.max(0, A * A - k * k)); if (h) X.set(e * mel(.35, 1, en), mel(-1, -.95, en), .1 * en); else X.set(e * .5, -.6, -1); X.normalize(); vb.set(e, -.75, .1).normalize(); X.lerp(vb, k2);   // coude haut : pend, puis s'ouvre sur le côté ; coude bas : en arrière
         X.addScaledVector(d, -X.dot(d)).normalize(); h2.copy(h1).addScaledVector(d, l); X.multiplyScalar(r).add(h1).addScaledVector(d, k); T.poser(ha, h1, X); T.poser(ba, X, h2);
      }
    }
  };
}

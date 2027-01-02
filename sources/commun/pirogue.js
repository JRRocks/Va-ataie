
// La pirogue : pièces de la CAO (modele.js), gréement articulé, équipage.
// Repère coque : x = au vent (flotteur), y = haut, z = avant du plan. bout -1 : la proue est en +z.
function creerPirogue(scene) {
  let couvercle;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), lisse = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
  const deco = (b, T) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
  const uni = { batt: { value: 0 }, t: { value: 0 }, solV: { value: v3(0, 1, 0) } };
  const BRUIT = 'float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}float b3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  function bois(c, e, r) {                                          // e : échelle du grain sur les trois axes
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: r || .72 });
    m.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
      s.fragmentShader = 'varying vec3 vL;\n' + BRUIT + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 q=vL*vec3(${e.map(x => x.toFixed(2)).join(',')});float gr=b3(q)*.5+b3(q*2.7)*.3+b3(q*6.1)*.2;diffuseColor.rgb*=.62+.76*gr;diffuseColor.rgb*=.9+.2*b3(vL*1.3);`);
    }; m.customProgramCacheKey = () => 'bois' + e; return m;
  }
  const mVoile = new THREE.MeshStandardMaterial({ color: 0xd9bd84, roughness: .88, side: THREE.DoubleSide });

  // points relevés sur la CAO (m)
  const O = v3(.2209, 1.0481, 0), F0 = v3(-.4245, 6.199, 1.88), A0 = v3(-.5581, 5.2218, 1.8738), T0 = v3(.15, .87, 4.17), B0 = v3(-1.41, 2.24, -.92), QUETE = 20.05 * RAD, D0 = 17.2848 * RAD;
  const L = A0.distanceTo(T0);
  const base = (T, A, d, k, M) => { const e1 = A.clone().sub(T).normalize(), e2 = d.clone().addScaledVector(e1, -d.dot(e1)).normalize(), e3 = e1.clone().cross(e2).multiplyScalar(k); return M.makeBasis(e1, e2, e3).setPosition(T); };
  const M0i = base(T0, A0, v3(-Math.sin(D0), 0, -Math.cos(D0)), 1, new THREE.Matrix4()).invert();
  const natte = (mat, uni, M0i) => { mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni, { M0i: { value: M0i } });
    s.vertexShader = 'uniform mat4 M0i;uniform float batt,t;varying vec3 vS;varying float vB;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;vS=(M0i*vec4(position,1.)).xyz;
      float bd=smoothstep(.15,3.,vS.y);float o=sin(vS.y*2.6-t*11.+vS.x*1.1)+.6*sin(vS.y*4.3-t*17.+vS.x*2.);vB=batt*bd*cos(vS.y*2.6-t*11.+vS.x*1.1);
      transformed+=normalize(cross((inverse(M0i)*vec4(1.,0.,0.,0.)).xyz,(inverse(M0i)*vec4(0.,1.,0.,0.)).xyz))*o*batt*bd*.16;`);
    s.fragmentShader = 'uniform vec3 solV;varying vec3 vS;varying float vB;\n' + BRUIT + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float al=atan(vS.y,vS.x);float la=vS.x*.92+vS.y*.38;float bn=la/.56;float id=floor(bn),fr=fract(bn);
      diffuseColor.rgb*=.86+.26*h3(vec3(id,3.,1.));diffuseColor.rgb*=mix(vec3(1.),vec3(.95,.86,.72),h3(vec3(id,9.,4.)));
      float cou=smoothstep(.035,.0,min(fr,1.-fr));diffuseColor.rgb*=1.-.42*cou;
      float px=length(fwidth(vS.xy));vec2 tw=vec2(vS.x+vS.y,vS.x-vS.y)*16.;float tr=(step(.5,fract(tw.x))==step(.5,fract(tw.y))?1.:0.);diffuseColor.rgb*=1.+(tr-.5)*.16*smoothstep(.03,.008,px);
      diffuseColor.rgb*=.9+.2*b3(vec3(vS.xy*1.7,1.));diffuseColor.rgb*=1.+vB*.16;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat contre=max(-dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),solV),0.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.6)*contre*1.3;`);
  }; }; natte(mVoile, uni, M0i);
  const MAT = { coque: bois(0x7d4a2c, [16, 26, 1.6], .5), pont: bois(0xb98a56, [22, 20, 1.7]), bras: bois(0x9a6d44, [6, 14, 14]), mat: bois(0xa8764a, [16, 1.8, 14], .6), espars: bois(0xa97c4c, [16, 3, 8]), pagaie: bois(0x6e4024, [16, 8, 3]), voile: mVoile };

  const racine = new THREE.Group(), corps = new THREE.Group(); racine.rotation.order = 'YXZ'; corps.position.y = -.34; racine.add(corps); scene.add(racine);
  const gMat = new THREE.Group(), gGree = new THREE.Group(), gPag = new THREE.Group(), gManche = new THREE.Group();
  gMat.position.copy(O); gGree.matrixAutoUpdate = false; corps.add(gMat, gGree, gPag); gPag.add(gManche); const gCoul = new THREE.Group(); gManche.add(gCoul); let glisse = 0;
  // rame tenue debout (demande du 2027-01-03) : le haut du manche est un point fixe devant le barreur, la rame bascule autour. gPag : bout de la pirogue, gManche : écart à la coque, gCoul : bascule.
  const PX = -.36, TETE = v3(0, -9, 0), PENTE_RAME = 35.2; gPag.position.set(PX, 0, 0); gManche.position.set(0, 2.38, -.86);
  for (const [n, q] of Object.entries(MODELE.g)) {
    const p = deco(q.p, Int16Array), f = new Float32Array(p.length); for (let i = 0; i < p.length; i++) f[i] = p[i] / MODELE.pas;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(deco(q.n, Int8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(deco(q.i, Uint16Array), 1));
    const m = new THREE.Mesh(g, MAT[n]); m.castShadow = m.receiveShadow = true;
    if (n === 'mat') { m.position.copy(O).negate(); gMat.add(m); } else if (n === 'voile' || n === 'espars') { m.frustumCulled = false; gGree.add(m); }
    else if (n === 'pagaie') { for (let i = 0; i < f.length; i += 3) if (f[i + 1] > TETE.y) TETE.set(f[i], f[i + 1], f[i + 2]); m.position.copy(TETE).negate(); gCoul.add(m); } else corps.add(m);
  }

  // cale au sec : ce couvercle invisible, sous le plat-bord, empêche l'eau du lagon de se dessiner dans la coque
  {
    const c = deco(MODELE.g.coque.p, Int16Array), k = 33, gz = i => -3.85 + 7.7 * i / (k - 1), lo = Array(k).fill(0), hi = Array(k).fill(0);
    for (let i = 0; i < c.length; i += 3) { const x = c[i] / MODELE.pas, y = c[i + 1] / MODELE.pas, z = c[i + 2] / MODELE.pas; if (y < .5 || y > .9 || Math.abs(x) > .3) continue; const j = Math.round((z + 3.85) / 7.7 * (k - 1)); if (j >= 0 && j < k) { lo[j] = Math.min(lo[j], x); hi[j] = Math.max(hi[j], x); } }
    const p = [], id = []; for (let i = 0; i < k; i++) { p.push(lo[i] + .012, .72, gz(i), hi[i] - .012, .72, gz(i)); if (i) { const q = i * 2; id.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; m.layers.set(1); corps.add(m); couvercle = m;
  }

  // cordages
  const mCorde = new THREE.MeshStandardMaterial({ color: 0xcdb98c, roughness: 1 }), gCorde = new THREE.CylinderGeometry(1, 1, 1, 5); const HAUT = v3(0, 1, 0), TMP = v3(0, 0, 0);
  function corde(r, pere = corps, mat = mCorde) { const m = new THREE.Mesh(gCorde, mat); m.castShadow = true; pere.add(m); return (a, b) => { TMP.copy(b).sub(a); const l = TMP.length(); m.position.copy(a).addScaledVector(TMP, .5); m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(HAUT, TMP.divideScalar(l)); }; }
  const cHaub = corde(.013), cHaub2 = corde(.011), cEtai1 = corde(.011), cEtai2 = corde(.011), cDris = corde(.013), cDris2 = corde(.011), cEcoute = corde(.014);

  // équipage
  const PEAU = [0x7a4a30, 0x8a5638, 0x6b3f28, 0x925e3e], PAGNE = [0xd8343c, 0x1f8f86, 0xe9b73a, 0x3558a8];
  const BR_H = .33, BR_B = .36, bras = [];
  function marin(i, assis, pere = corps, bras_ = bras) {
    const g = new THREE.Group(), pe = new THREE.MeshStandardMaterial({ color: PEAU[i], roughness: .7 }), pa = new THREE.MeshStandardMaterial({ color: PAGNE[i], roughness: .9 }), ch = new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: 1 });
    const os = (a, b, r, m) => { const d = b.clone().sub(a), q = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 10), m); q.position.copy(a).addScaledVector(d, .5); q.quaternion.setFromUnitVectors(HAUT, d.clone().normalize()); q.castShadow = true; g.add(q); return q; };
    const h = assis ? .12 : .86;
    const t = os(v3(0, h + .1, 0), v3(0, h + .42, .03), .135, pe); t.scale.set(1.15, 1, .8);
    os(v3(0, h + .5, .03), v3(0, h + .6, .04), .05, pe);
    const te = new THREE.Mesh(new THREE.SphereGeometry(.105, 16, 12), pe); te.scale.set(.9, 1.15, 1); te.position.set(0, h + .73, .05); const cv = new THREE.Mesh(new THREE.SphereGeometry(.128, 14, 10, 0, 6.3, 0, 1.75), ch); cv.position.set(0, h + .765, .025); te.castShadow = cv.castShadow = true; g.add(te, cv);
    for (const e of [-1, 1]) {
      const k = v3(e * .1, h, 0);
      if (assis === 'siege') { const ge = v3(e * .09, .17, .4); os(k, ge, .07, pa); os(ge, v3(e * .08, -.24, .46), .048, pe); if (i) { os(v3(e * .19, h + .44, .02), v3(e * .25, h + .22, .14), .042, pe); os(v3(e * .25, h + .22, .14), v3(e * .08, h + .3, .38), .036, pe); } else bras_.push([os(v3(0, 0, 0), v3(0, BR_H, 0), .042, pe), os(v3(0, 0, 0), v3(0, BR_B, 0), .036, pe), e]); }
      else if (assis) { const ge = v3(e * .2, .34, .36); os(k, ge, .075, pa); os(ge, v3(e * .15, .05, .56), .05, pe); os(v3(e * .15, .04, .56), v3(e * .16, .04, .7), .038, pe); os(v3(e * .19, h + .44, .02), v3(e * .27, h + .2, .12), .042, pe); os(v3(e * .27, h + .2, .12), v3(e * .1, h + .22, .36), .036, pe); }
      else { const ge = v3(e * .12, .46, .05); os(k, ge, .085, pa); os(ge, v3(e * .13, .06, -.02), .052, pe); os(v3(e * .13, .04, -.02), v3(e * .14, .04, .13), .04, pe); if (i) { os(v3(e * .19, h + .44, .02), v3(e * .25, h + .22, .16), .042, pe); os(v3(e * .25, h + .22, .16), v3(e * .1, h + .28, .4), .036, pe); } else bras_.push([os(v3(0, 0, 0), v3(0, BR_H, 0), .042, pe), os(v3(0, 0, 0), v3(0, BR_B, 0), .036, pe), e]); }
    }
    if (!assis) { const j = new THREE.Mesh(new THREE.CylinderGeometry(.15, .23, .42, 14), pa); j.position.y = .72; j.castShadow = true; g.add(j); }
    if (!i || assis === 'filet') {   // barreur : le buste se penche, les bras suivent le manche
      const bu = new THREE.Group(); bu.position.y = h; for (const o of [...g.children]) if (o.position.y > h + (i ? .125 : .06)) { o.position.y -= h; bu.add(o); } g.add(bu); g.buste = bu; }
    pere.add(g); return g;
  }
  const barreur = marin(0), ecoutier = marin(1, true), porteur = marin(2), leste = marin(3, true);
  for (const q of bras) barreur.add(q[0], q[1]);
  const X2 = v3(0, 0, 0), D2 = v3(0, 0, 0), poser = (q, a, b) => { D2.copy(b).sub(a); q.position.copy(a).addScaledVector(D2, .5); q.quaternion.setFromUnitVectors(HAUT, D2.normalize()); };

  // Bras du barreur debout. M : du manche (origine en haut, pente d'origine) au corps du barreur. cote : +1 main haute à gauche, -1 à droite. Renvoie l'étirement du bras le plus tendu (1 = tendu à fond).
  const E1 = v3(0, 0, 0), E2 = v3(0, 0, 0), ED = v3(0, 0, 0), EX = v3(0, 0, 0);
  function tenir(bras, barreur, M, pente, cote) {
    let prise = 0;
    for (const [ha, ba, e] of bras) {
      const w = lisse((e * cote + 1) / 2), l0 = mel(.66, .05, w); E1.set(e * .19, .44, .02).applyMatrix4(barreur.buste.matrix); E2.set(0, -Math.sin(pente) * l0, -Math.cos(pente) * l0).applyMatrix4(M);   // épaule, puis main
      ED.copy(E2).sub(E1); prise = Math.max(prise, ED.length() / (BR_H + BR_B)); const l = Math.min(ED.length(), BR_H + BR_B - .004); ED.normalize(); const c = (l * l + BR_H * BR_H - BR_B * BR_B) / (2 * l), r = Math.sqrt(Math.max(0, BR_H * BR_H - c * c));
      EX.set(e * mel(.5, 1, w), mel(-.6, -.95, w), mel(-1, .1, w)); EX.addScaledVector(ED, -EX.dot(ED)).normalize(); E2.copy(E1).addScaledVector(ED, l); EX.multiplyScalar(r).add(E1).addScaledVector(ED, c); poser(ha, E1, EX); poser(ba, EX, E2);
    }
    return prise;
  }

  const T = v3(0, 0, 0), F = v3(0, 0, 0), A = v3(0, 0, 0), d = v3(0, 0, 0), M = new THREE.Matrix4(), B = v3(0, 0, 0), X = v3(1, 0, 0), h1 = v3(0, 0, 0), h2 = v3(0, 0, 0);
  const HM = v3(.06, 4.6, 1.29), BR = v3(2.5, .95, 0), BR2 = v3(1.95, 1, 0); let batt = 0;
  const angle = s => s.bout < 0 ? Math.PI - s.cap : -s.cap;

  return {
    outils: { bois, deco, natte, corde, marin, poser, tenir, uni, BR_H, BR_B },
    racine, angle, lumiere(vue) { uni.solV.value.copy(SOLEIL).transformDirection(vue).multiplyScalar(SOLEIL.force ?? 1); },
    maj(s, t, dt) {
      const b = s.bout, p = s.shunt, q = lisse((p - .14) / .5), a = lisse((p - .56) / .3), e = b * (1 - 2 * q), rond = Math.sin(Math.PI * q);
      racine.position.set(s.x, hauteurEau(s.x, s.z, t) * .7, s.z);
      racine.rotation.set(Math.sin(t * 1.3) * .007 + Math.sin(t * .83) * .006, angle(s), s.gite + Math.sin(t * 1.05) * .008);
      // mât, puis gréement pendu à la fourche
      const ro = -e * QUETE - QUETE; gMat.rotation.x = ro;
      F.copy(F0).sub(O).applyAxisAngle(X, ro).add(O); T.set(T0.x - .8 * rond, T0.y + .75 * rond, -e * T0.z);
      A.copy(F); A.y -= .97 * (1 - rond * .9); A.sub(T).setLength(L).add(T);
      const bo = mel(s.bome, p ? Math.PI - P.ecouteMax : s.bome, p ? lisse((p - .1) / .56) : 0);
      d.set(-Math.sin(bo), 0, b * Math.cos(bo)); let k = -e; if (Math.abs(k) < .06) k = k < 0 ? -.06 : .06;
      gGree.matrix.copy(base(T, A, d, k, M)).multiply(M0i); gGree.matrixWorldNeedsUpdate = true;
      const fa = s.chavire ? 0 : p ? .9 * Math.min(1, p * 8) : s.m.contre ? .35 : borne(1 - s.m.alpha / 6, 0, 1); batt += (fa - batt) * Math.min(1, dt * 5); uni.batt.value = batt; uni.t.value = t;
      // cordages
      B.copy(B0).applyMatrix4(gGree.matrix); h1.copy(HM).sub(O).applyAxisAngle(X, ro).add(O);
      cHaub(F, BR); cHaub2(h1, BR2); cEtai1(h1, h2.set(.2, .95, 4.35)); cEtai2(h1, h2.set(.2, .95, -4.35)); cDris(F, A); cDris2(F, h2.set(.35, 1.02, b * (p ? 1 - 2 * q : 1) * .5));
      cEcoute(B, h2.set(-.45, 1.05, b * (1 - 2 * a) * 1.3));
      // pagaie : bascule autour de la main haute ; pendant le changement, elle passe presque à plat, sous le vent, d'un bout à l'autre
      glisse += ((p ? .3 : s.pale) - glisse) * Math.min(1, dt * 6); const en = borne(glisse, 0, 1), demi = Math.sin(Math.PI * a), cote = -b * (1 - 2 * a);   // cote +1 : la proue est en +z
      gPag.rotation.y = Math.PI * (b < 0 ? a : 1 - a); gPag.position.set(PX + .46 * demi, 0, 0); gManche.rotation.z = -.03 * cote;
      gCoul.rotation.x = (PENTE_RAME - mel(mel(28, 57, en), 6, demi)) * RAD;
      couvercle.visible = !s.chavire;
      // équipage
      const zb = b * (1 - 2 * a), y0 = 1, xe = mel(.45, 1.72, s.equip);
      // barreur debout, regard vers l'avant : main du côté du vent en haut du manche, l'autre à la hanche. Elles s'échangent pendant le changement de bout.
      barreur.position.set(-.08 - .34 * demi, y0, zb * 1.22); barreur.rotation.y = (b < 0 ? -Math.PI * a : Math.PI * (1 + a)) - .1 * cote; barreur.buste.rotation.set(mel(.22, .06, en), -cote * mel(.62, .38, en), cote * mel(.04, .1, en));
      barreur.updateMatrix(); barreur.buste.updateMatrix(); for (const o of [gPag, gManche, gCoul]) o.updateMatrix(); M.copy(barreur.matrix).invert().multiply(gPag.matrix).multiply(gManche.matrix).multiply(gCoul.matrix);
      this.prise = tenir(bras, barreur, M, PENTE_RAME * RAD, cote);
      ecoutier.position.set(.1, y0, zb * .72); ecoutier.rotation.y = b * zb > 0 ? Math.atan2(-1, -zb * .6) : 0;
      leste.position.set(xe, y0 + (xe > .7 ? .02 : 0), -.55); leste.rotation.y = -Math.PI / 2;
      if (p) { const z = borne(T.z, -3.3, 3.3), s1 = p < .14 ? p / .14 : p > .68 ? 1 - lisse((p - .68) / .25) : 1; porteur.position.set(mel(xe, Math.abs(z) > 1.6 ? .05 : T.x + .42, lisse(s1)), Math.abs(z) > 1.6 ? .9 : y0, mel(.55, z, lisse(s1))); porteur.rotation.y = e * b > 0 ? (b > 0 ? 0 : Math.PI) : (b > 0 ? 0 : Math.PI); }
      else { porteur.position.set(xe, y0 + (xe > .7 ? .02 : 0), .55); porteur.rotation.y = -Math.PI / 2; }
    }
  };
}

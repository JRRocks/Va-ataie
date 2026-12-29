
// Le Pahi : pièces de la CAO (modele_pahi.js), deux gréements tournants, équipage de cinq. Outils communs dans pirogue.js.
// Repère coque : x = bâbord, y = haut depuis le dessous de coque, z = avant. La proue est toujours en +z.
function creerPahi(scene, T) {
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), lisse = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }, EAU = .2716, M = MODELE_PAHI;
  const racine = new THREE.Group(), corps = new THREE.Group(); racine.rotation.order = 'YXZ'; corps.position.y = -EAU; racine.add(corps); scene.add(racine);
  const forme = n => { const q = M.g[n], p = T.deco(q.p, Int16Array), f = new Float32Array(p.length); for (let i = 0; i < p.length; i++) f[i] = p[i] / M.pas; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(T.deco(q.n, Int8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(T.deco(q.i, Uint16Array), 1)); return g; };
  const piece = (n, mat, pere = corps) => { const m = new THREE.Mesh(forme(n), mat); m.castShadow = m.receiveShadow = true; pere.add(m); return m; };
  const mCoque = T.bois(0x6b3d24, [16, 26, 1.6], .5), mEspar = T.bois(0xa97c4c, [16, 3, 8]);
  const coque = piece('coque', mCoque), miroir = new THREE.Mesh(coque.geometry, mCoque); miroir.scale.x = -1; miroir.castShadow = miroir.receiveShadow = true; corps.add(miroir);
  piece('pont', T.bois(0xb98a56, [22, 20, 1.7])); piece('bras', T.bois(0x9a6d44, [6, 14, 14])); piece('planches', T.bois(0x9c5f3a, [1.7, 20, 20])); piece('mat', T.bois(0xa8764a, [16, 1.8, 14], .6));

  // cales au sec : couvercles invisibles sous les ouvertures, comme sur le camakau
  { const O = [[3.76, .05], [3.29, .1], [2.45, .155], [1.7, .163], [.9, .183], [-.1, .19], [-1.2, .202], [-1.95, .204], [-2.4, .198], [-3.35, .17], [-3.46, .15]], p = [], id = [];
    for (const c of [-1, 1]) O.forEach(([z, l], i) => { const q = p.length / 3; p.push(c * 1.056 - l - .012, .6, z, c * 1.056 + l + .012, .6, z); if (i) id.push(q - 2, q - 1, q, q - 1, q + 1, q); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; m.layers.set(1); corps.add(m); var couvercle = m; }

  // gréements : chacun tourne autour de son mât
  const G = [[1.585, 'voile1', 'espars1'], [-1.267, 'voile2', 'espars2']].map(([z, v, e], i) => {
    const g = new THREE.Group(), uni = { batt: { value: 0 }, t: { value: 0 }, solV: T.uni.solV }; g.position.z = z; corps.add(g); piece(e, mEspar, g);
    const base = new THREE.Matrix4().makeBasis(v3(0, 1, 0), v3(0, 0, -1), v3(-1, 0, 0)).invert(), mat = new THREE.MeshStandardMaterial({ color: 0xdcc391, roughness: .88, side: THREE.DoubleSide }); T.natte(mat, uni, base);
    const w = piece(v, mat, g); w.frustumCulled = false; return { g, uni, w, z, bout: v3(0, 1.4, i ? -1.62 : -1.68), pt: v3(0, 0, 0), creux: 1 };
  });

  // rame liée au milieu de la traverse 6 : elle pivote sur son lien, enfoncée ou relevée
  const LIEN = v3(0, .87, -3.35), rame = new THREE.Group(); rame.position.copy(LIEN); corps.add(rame); piece('rame', T.bois(0x6e4024, [16, 8, 3]), rame).position.copy(LIEN).negate();

  // cordages fixes
  const fixe = (a, b, r = .011) => T.corde(r, corps)(a, b);
  for (const [z, h, zs] of [[1.585, 6.05, [2.4, .59]], [-1.267, 4.55, [-.31, -2.08]]]) for (const c of [-1, 1]) for (const q of zs) { fixe(v3(0, h, z), v3(c * 1.35, .73, q)); fixe(v3(0, h, z), v3(c * 1.2, .73, q)); }
  for (const c of [-1, 1]) fixe(v3(0, 6.05, 1.585), v3(c * .85, .8, 3.3));
  { const p = []; for (let i = 0; i <= 11; i++) { const x = -.69 + 1.38 * i / 11; p.push(x, .75, -2.25, x, .83, -3.2); } for (let i = 0; i <= 8; i++) { const k = i / 8; p.push(-.69, .75 + .08 * k, -2.25 - .95 * k, .69, .75 + .08 * k, -2.25 - .95 * k); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); corps.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb8a884 }))); }
  const ecoutes = G.map(() => T.corde(.014, corps)), PONT = [v3(0, .78, -.95), v3(0, .88, -3.2)];
  // plumes en tête d'espar, dans le vent
  const mPlume = new THREE.MeshStandardMaterial({ color: 0x20222a, roughness: 1 }), plumes = [[0, 8.76, -.02, 1.585, 2.2], [0, 7.07, -.02, -1.267, 1.5]].map(q => ({ q, b: Array.from({ length: 9 }, () => T.corde(.018, corps, mPlume)) }));

  // équipage : barreur, deux écoutiers, deux équipiers qui font contrepoids
  const bras = [], barreur = T.marin(0, false, corps, bras), ec1 = T.marin(1, true, corps), ec2 = T.marin(2, true, corps), le1 = T.marin(3, true, corps), le2 = T.marin(1, true, corps);
  for (const q of bras) barreur.add(q[0], q[1]);
  const h1 = v3(0, 0, 0), h2 = v3(0, 0, 0), d = v3(0, 0, 0), X = v3(0, 0, 0), mx = new THREE.Matrix4(), va = v3(0, 0, 0), vb = v3(0, 0, 0); let bord = null, incl = .785;
  const angle = s => Math.PI - s.cap;

  return {
    racine, angle, lumiere(vue) { T.uni.solV.value.copy(SOLEIL).transformDirection(vue).multiplyScalar(SOLEIL.force ?? 1); },
    maj(s, t, dt) {
      const b = s.bout; if (bord === null || dt > .5) bord = -b; bord += borne(-b - bord, -dt * .75, dt * .75); const co = lisse((bord + 1) / 2) * 2 - 1;   // +1 : équipage à bâbord
      racine.position.set(s.x, hauteurEau(s.x, s.z, t) * .6 + .25 * Math.max(0, Math.abs(Math.sin(s.gite)) - .17), s.z); racine.rotation.set(Math.sin(t * 1.1) * .007 + Math.sin(t * .7) * .006, angle(s), -b * s.gite + Math.sin(t * .95) * .005);
      G.forEach((q, i) => {
        const bo = i ? s.bome2 : s.bome, al = i ? s.m.alpha2 : s.m.alpha, faseye = s.chavire ? 0 : borne(1 - al / 6, 0, 1), tremble = faseye * Math.sin(t * 9 + i * 2) * .035; q.g.rotation.y = -b * bo + tremble;
        const c = -b * bo > 0 ? -1 : 1; q.creux += (c - q.creux) * Math.min(1, dt * 4); q.w.scale.x = Math.abs(q.creux) < .05 ? .05 * (q.creux < 0 ? -1 : 1) : q.creux;   // le creux passe du côté sous le vent
        q.uni.batt.value += (faseye - q.uni.batt.value) * Math.min(1, dt * 5); q.uni.t.value = t + i; q.g.updateMatrix(); q.pt.copy(q.bout).applyMatrix4(q.g.matrix); PONT[i].x = -.6 * co; ecoutes[i](q.pt, PONT[i]);
      });
      const cible = s.pale < .5 ? mel(24, 45, s.pale * 2) : mel(45, 66, s.pale * 2 - 1); incl += (cible * RAD - incl) * Math.min(1, dt * 5); rame.rotation.x = 45 * RAD - incl; rame.updateMatrix();
      couvercle.visible = !s.chavire;
      // plumes : direction du vent apparent dans le repère de la coque
      const w = s.m.beta || 0, wx = b * Math.sin(w), wz = -Math.cos(w); plumes.forEach(({ q, b: L }, i) => { va.set(q[0], q[1], q[3] + q[2]); const l = q[4] / L.length; L.forEach((f, j) => { const o = Math.sin(t * 5 - j * .8 + i) * .28; vb.set(va.x + (wx + wz * o) * l * .8, va.y - l * (.75 - .05 * j), va.z + (wz - wx * o) * l * .8); f(va, vb); va.copy(vb); }); });
      // équipage du côté du vent
      const xe = mel(.35, 2, s.equip) * co; le1.position.set(xe, Math.abs(xe) > .69 ? .715 : .77, 1.567); le2.position.set(xe, Math.abs(xe) > .69 ? .72 : .77, -1.18); le1.rotation.y = le2.rotation.y = co > 0 ? -Math.PI / 2 : Math.PI / 2;
      ec1.position.set(.48 * co, .77, -.35); ec1.rotation.y = -.5 * co; ec2.position.set(.5 * co, .77, -1.95); ec2.rotation.y = -.4 * co;
      const hx = Math.cos(incl) * .7, hy = Math.sin(incl) * .7;
      barreur.position.set(.2 * co, .77, -2.42); barreur.rotation.y = Math.PI + .5 * co; barreur.buste.rotation.x = mel(1.2, .55, borne((hy - .28) / .36, 0, 1)); barreur.updateMatrix(); barreur.buste.updateMatrix();
      mx.copy(barreur.matrix).invert(); this.prise = 0;
      for (const [ha, ba, e] of bras) {
        h1.set(e * .19, .44, .02).applyMatrix4(barreur.buste.matrix); const k = e * co > 0 ? .8 : .66; h2.set(0, LIEN.y + hy * k / .7, LIEN.z + hx * k / .7).applyMatrix4(mx);
        d.copy(h2).sub(h1); this.prise = Math.max(this.prise, d.length() / (T.BR_H + T.BR_B)); const A = T.BR_H, B = T.BR_B, l = Math.min(d.length(), A + B - .004); d.normalize(); const c = (l * l + A * A - B * B) / (2 * l), r = Math.sqrt(Math.max(0, A * A - c * c)); X.set(e * .6, -1, 0); X.addScaledVector(d, -X.dot(d)).normalize(); h2.copy(h1).addScaledVector(d, l); X.multiplyScalar(r).add(h1).addScaledVector(d, c); T.poser(ha, h1, X); T.poser(ba, X, h2);
      }
    }
  };
}

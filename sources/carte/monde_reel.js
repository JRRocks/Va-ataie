
// Polynésie française réelle : îles à 1/10 d'après CARTE (carte_donnees.js), pour la navigation libre.
// Deux repères : l'eau et la pirogue gardent leur repère local (s.x, s.z) ; G est la position sur la carte. Au large, G avance VITE fois
// plus que la pirogue sur l'eau : les îles s'approchent plus vite, mais sillage, vagues et vitesse affichée restent normaux.
// L'échelle dessinée est à part (echelle.js) : le groupe racine est posé sur la pirogue et agrandi de vue.e. Les calculs restent au 1/10, soit la vraie position divisée par 10.
const REEL = { VITE: 5, PRES: 450, LOIN: 650, VUE: 9000, MAILLE: 6, BLOC: 48, DEPART: [420, -780] };
function creerMondeReel(scene, monde, leger) {
  const { MAILLE, BLOC } = REEL, G = { x: 0, z: 0 }, dec = { x: 0, z: 0 }; let ecueil = 999, px = 0, pz = 0, actif = false, k = 1, infoT = 0, proches = [], lent = false; const vue = creerEchelle(scene, monde);
  const racine = new THREE.Group(); racine.visible = false; scene.add(racine);
  const teinte = h => new THREE.Color(h), PAL = ['#2f6f78', '#2f6f78', '#5e8f80', '#f0dfae', '#b3bd76', '#8d9654', '#587039', '#76884a', '#cdbb9c', '#aaa79e'].map(teinte), CRETE = teinte('#a99a5c'), OMBRE = teinte('#43552a'), tmp = new THREE.Color();
  const hasard = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // grain du sol
  const grain = (() => { const n = 128, d = new Uint8Array(n * n * 4), r = alea(5), g = []; for (let i = 0; i < 24; i++) g.push([Math.round(r() * 22 - 11), Math.round(r() * 22 - 11), r() * 6.28]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const q of g) v += Math.sin(6.28318 * (q[0] * x + q[1] * y) / n + q[2]); v = borne(205 + v * 7 + (r() - .5) * 36, 120, 255); d.set([v, v, v, 255], (y * n + x) * 4); } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })();
  const matiere = vue.adapter(new THREE.MeshLambertMaterial({ vertexColors: true, map: grain }), true);

  // ---------- une île : décompression, puis blocs de terrain à finesse variable ----------
  const fenetreFine = {}, fines = {}; for (const [n, F] of [['Tahiti', typeof TAHITI_FIN === 'undefined' ? null : TAHITI_FIN], ['Moorea', typeof MOOREA_FIN === 'undefined' ? null : MOOREA_FIN], ['Bora Bora', typeof BORA_BORA_FIN === 'undefined' ? null : BORA_BORA_FIN]]) if (F) fines[n] = creerCoteFine(F, monde, fenetreFine);
  const iles = CARTE.iles.map(d => ({ ...d, etat: 0, r: Math.max(...d.c.map((v, i) => i % 2 ? 0 : Math.hypot(v, d.c[i + 1]))) }));
  const detasser = async t => new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  async function charger(I) {
    I.etat = 1;
    try {
      const u = await detasser(I.d);
      const { w, h } = I, n = w * h, H = new Int16Array(n), K = u.slice(2 * n, 3 * n);
      for (let j = 0, i = 0; j < h; j++) for (let x = 0; x < w; x++, i++) { const z = u[i] | u[n + i] << 8, r = z & 1 ? -(z + 1) / 2 : z / 2; H[i] = r + (x ? H[i - 1] : 0) + (j ? H[i - w] : 0) - (x && j ? H[i - w - 1] : 0); }
      const f = LAGONS[I.n]; if (f) {                                // lagon vu par satellite, pixels de 3 m : clarté de l'eau, récif, houle qui casse
        const q = await detasser(f.d), m = f.w * f.h, L = new Uint8Array(m * 4), O = q.subarray(m, 2 * m), W = Math.ceil(f.w / 8), D = new Uint8Array(W * Math.ceil(f.h / 8));
        for (let i = 0; i < m; i++) { const o = O[i]; L[4 * i] = q[i] * 17; if (o) { L[4 * i + 1] = 255; if (o & 2) L[4 * i + 2] = 255; D[(i / f.w >> 3) * W + (i % f.w >> 3)] = 1; } L[4 * i + 3] = 255; }
        for (let i = 0; i < f.p.length; i += 2) { const x = (f.p[i] - .5) / 2, z = (f.p[i + 1] - .5) / 2; for (let b = Math.max(0, Math.round(z) - 2); b <= Math.min(h - 1, z + 2); b++) for (let a = Math.max(0, Math.round(x) - 2); a <= Math.min(w - 1, x + 2); a++) if (Math.hypot(a - x, b - z) < 1.75 && H[b * w + a] > -12) { H[b * w + a] = -12; K[b * w + a] = 1; } }   // passe étroite : la terre s'écarte
        I.O = O; I.fw = f.w; I.fh = f.h; I.D = D; I.dw = W; I.lag = new THREE.DataTexture(L, f.w, f.h); I.lag.magFilter = THREE.LinearFilter; I.lag.minFilter = THREE.LinearMipmapLinearFilter; I.lag.generateMipmaps = true; I.lag.anisotropy = 4; I.lag.needsUpdate = true;
      }
      if (fines[I.n]) { await fines[I.n].charger(); affiner(I, H, K, fines[I.n]); }
      I.H = H; I.K = K; I.g = new THREE.Group(); racine.add(I.g); I.blocs = []; I.basse = I.s < 12;
      for (let bz = 0; bz < h - 1; bz += BLOC) for (let bx = 0; bx < w - 1; bx += BLOC) { let m = -99; for (let z = bz; z <= Math.min(h - 1, bz + BLOC); z++) for (let x = bx; x <= Math.min(w - 1, bx + BLOC); x++) m = Math.max(m, H[z * w + x]); if (m > 0) I.blocs.push({ fin: !!I.fin && bordDans(I, bx, bz), bx, bz, cx: I.ox + (bx + BLOC / 2) * MAILLE, cz: I.oz + (bz + BLOC / 2) * MAILLE, pas: 0, m: null }); }
      I.etat = 2; infoT = 0;
    } catch (e) { I.etat = 3; console.error('Île illisible', I.n, e); }
  }
  // Île à côte fine : le lagon à 30 m et le relief à 60 m sont mis d'accord avec la côte à 10 m.
  function affiner(I, H, K, fine) {
    const o = {}, L = I.lag.image.data, n = new Uint8Array(I.D.length); I.fin = fine;
    for (let j = 0, k = 0; j < I.fh; j++) for (let i = 0; i < I.fw; i++, k++) { let c = 0, r = 0, e = 0, d = 0, vu = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (fine.lagon(I.ox - 1.5 + 3 * i + a, I.oz - 1.5 + 3 * j + b, o)) { vu++; c += o.c; r += o.r; e += o.e; d += o.o; } if (vu) { L[4 * k] = c / vu * 255; L[4 * k + 1] = r / vu * 255; L[4 * k + 2] = e / vu * 255; I.O[k] = d > vu / 3 ? 1 : 0; } if (I.O[k]) n[(j >> 3) * I.dw + (i >> 3)] = 1; }
    I.D = n; I.lag.needsUpdate = true;
    for (let j = 0, k = 0; j < I.h; j++) for (let i = 0; i < I.w; i++, k++) { const s = fine.bord(I.ox + i * MAILLE, I.oz + j * MAILLE); if (s == null) continue; if (s < 0) { if (H[k] > 0) K[k] = 1; H[k] = Math.min(H[k], Math.max(-30, s * 4 - 2)); } else if (H[k] <= 0) { H[k] = 8; K[k] = K[k] < 3 ? 3 : K[k]; } }
  }
  const bordDans = (I, bx, bz) => { const fine = I.fin; for (let z = 0; z <= BLOC; z++) for (let x = 0; x <= BLOC; x++) { const s = fine.bord(I.ox + (bx + x) * MAILLE, I.oz + (bz + z) * MAILLE); if (s != null && s > -7 && s < 12) return true; } return false; };
  // Hauteur du sol en unités, d'accord avec la côte fine. Le relief d'origine est relevé à 8 m au bord de l'eau pour se voir au 1/10 : ici la plage part de zéro.
  function sol(I, x, z) {
    const u = (x - I.ox) / MAILLE, v = (z - I.oz) / MAILLE, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, p = (a, b) => Math.max(8, haut(I, a, b)), s = I.fin.bord(x, z), h = ((p(i, j) * (1 - f) + p(i + 1, j) * f) * (1 - g) + (p(i, j + 1) * (1 - f) + p(i + 1, j + 1) * f) * g) / 10, r = h < 1.2 ? .22 + (h - .8) * 2.45 : h;
    if (s == null) return haut(I, i, j) > 0 ? r : -3; if (s < 0) return Math.max(-3, s * .22); return Math.min(.09 * s, .2) * (1 - doux(2.5, 9, s)) + r * doux(2.5, 9, s);
  }
  // Bloc de côte : carrés de 48 unités, au pas de 10 m au bord de l'eau, 20 m juste derrière, 60 m à l'intérieur.
  const teinteSol = {};
  function maillageFin(I, b) {
    const P = [], No = [], C = [], T = [], X = [], L = 48; for (let sv = 0; sv < 6; sv++) for (let su = 0; su < 6; su++) {
      const x0 = I.ox + b.bx * MAILLE + su * L, z0 = I.oz + b.bz * MAILLE + sv * L; let mn = 99, mx = -99, nul = 0; for (let z = 0; z <= L; z += 4) for (let x = 0; x <= L; x += 4) { const s = I.fin.bord(x0 + x, z0 + z); if (s == null) nul++; else { mn = Math.min(mn, Math.abs(s)); mx = Math.max(mx, s); } }
      if (mx < -5 && (!nul || haut(I, b.bx + su * 8 + 4, b.bz + sv * 8 + 4) <= 0)) continue; const p = mn < 5 ? 1 : mn < 30 ? 2 : 6, n = L / p, M = n + 3, o = P.length / 3;
      for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
        const jupe = i === 0 || j === 0 || i === M - 1 || j === M - 1, x = x0 + borne(i - 1, 0, n) * p, z = z0 + borne(j - 1, 0, n) * p, h = sol(I, x, z), dx = (sol(I, x + p, z) - sol(I, x - p, z)) / 2 / p, dz = (sol(I, x, z + p) - sol(I, x, z - p)) / 2 / p, l = Math.hypot(dx, 1, dz), s = I.fin.bord(x, z), gx = Math.round((x - I.ox) / MAILLE), gz = Math.round((z - I.oz) / MAILLE);
        P.push(x, h - (jupe ? .4 + p * .5 : 0), z); No.push(-dx / l, 1 / l, -dz / l); T.push(x / 37, z / 37); let c = gx >= 0 && gz >= 0 && gx < I.w && gz < I.h ? I.K[gz * I.w + gx] : 3; if (c < 3) c = 3; tmp.copy(PAL[c]); const v = hasard(Math.round(x), Math.round(z)); if (c > 3 && c < 8) { tmp.lerp(OMBRE, borne((1 - 1 / l) * 1.3, 0, .55)); }
        tmp.multiplyScalar(.86 + v * .26); if (s != null && I.fin.couleur(x, z, teinteSol)) { const q = teinteSol, k = .9 * (1 - doux(12, 42, s)), w = 1.45 * (s < 1.2 ? .72 : 1), ton = v => v / (1 + v * .75); tmp.r += (ton(q.r * w + .035) - tmp.r) * k; tmp.g += (ton(q.g * w + .045) - tmp.g) * k; tmp.b += (ton(q.b * w + .022) - tmp.b) * k; } C.push(tmp.r, tmp.g, tmp.b);
        if (i < M - 1 && j < M - 1) { const a = o + j * M + i; X.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); }
      }
    }
    const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', No, 3], ['color', C, 3], ['uv', T, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(X); return g;
  }
  function liberer(I) { for (const b of I.blocs) b.m?.geometry.dispose(); racine.remove(I.g); I.lag?.dispose(); I.H = I.K = I.O = I.D = I.lag = I.g = I.blocs = null; I.etat = 0; }
  const haut = (I, x, z) => x < 0 || z < 0 || x >= I.w || z >= I.h ? -30 : I.H[z * I.w + x];
  const hautPas = (I, x, z, p) => { if (p === 1 || !I.basse) return haut(I, x, z); let m = -99; const r = p >> 1; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) m = Math.max(m, haut(I, x + a, z + b)); return m; };
  function maillage(I, b, p) {
    if (p < 1) { const g = maillageFin(I, b); if (b.m) { b.m.geometry.dispose(); b.m.geometry = g; } else { b.m = new THREE.Mesh(g, matiere); I.g.add(b.m); } b.pas = p; return; }
    const n = BLOC / p, N = n + 3, P = new Float32Array(N * N * 3), No = new Float32Array(N * N * 3), C = new Float32Array(N * N * 3), T = new Float32Array(N * N * 2), X = new Uint16Array((N - 1) * (N - 1) * 6); let q = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {        // rangée de bord rabattue vers le bas : cache les raccords
      const jupe = i === 0 || j === 0 || i === N - 1 || j === N - 1, x = b.bx + borne(i - 1, 0, n) * p, z = b.bz + borne(j - 1, 0, n) * p, a = (j * N + i), h = hautPas(I, x, z, p), dx = (haut(I, x + p, z) - haut(I, x - p, z)) / 20 / p / MAILLE, dz = (haut(I, x, z + p) - haut(I, x, z - p)) / 20 / p / MAILLE, l = Math.hypot(dx, 1, dz);
      P[a * 3] = I.ox + x * MAILLE; P[a * 3 + 1] = h / 10 - (jupe ? 1 + p * 2.5 : 0); P[a * 3 + 2] = I.oz + z * MAILLE; No[a * 3] = -dx / l; No[a * 3 + 1] = 1 / l; No[a * 3 + 2] = -dz / l; T[a * 2] = P[a * 3] / 37; T[a * 2 + 1] = P[a * 3 + 2] / 37;
      let c = x < I.w && z < I.h ? I.K[z * I.w + x] : 0; if (c < 3 && h > 0) c = 3; tmp.copy(PAL[c]); const v = hasard(x, z); if (c === 8) tmp.lerp(PAL[7], .25 + .6 * hasard(z, x));   // jardins entre les maisons
      if (c > 3 && c < 8) { tmp.lerp(OMBRE, borne((1 - 1 / l) * 1.3, 0, .55)); tmp.lerp(CRETE, borne((h / 10 - 70) / 170, 0, .6)); }
      tmp.multiplyScalar(.86 + v * .26); C[a * 3] = tmp.r; C[a * 3 + 1] = tmp.g; C[a * 3 + 2] = tmp.b;
      if (i < N - 1 && j < N - 1) { X[q++] = a; X[q++] = a + N; X[q++] = a + 1; X[q++] = a + 1; X[q++] = a + N; X[q++] = a + N + 1; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(No, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setIndex(new THREE.BufferAttribute(X, 1));
    if (b.m) { b.m.geometry.dispose(); b.m.geometry = g; } else { b.m = new THREE.Mesh(g, matiere); I.g.add(b.m); } b.pas = p;
  }
  const FIN = leger ? 60 : 160, SEUILS = leger ? [240, 650, 1700] : [380, 1000, 2400], pasPour = (d, basse) => d < SEUILS[0] ? 1 : d < SEUILS[1] ? 2 : d < SEUILS[2] || basse ? 4 : 8;
  function finesse(budget) {
    for (const I of iles) if (I.etat === 2 && I.g.visible) for (const b of I.blocs) {
      const d = Math.max(0, Math.hypot(I.x + b.cx - G.x, I.z + b.cz - G.z) - BLOC * MAILLE * .7), p = b.fin && d < FIN * (b.pas === .5 ? 1.3 : 1) ? .5 : pasPour(d, I.basse); if (p === b.pas) continue;
      if (b.pas >= 1 && p > b.pas && pasPour(d * .85, I.basse) === b.pas) continue;      // petite marge : pas de va-et-vient
      maillage(I, b, p); if (--budget <= 0) return;
    }
  }

  // ---------- arbres, cocotiers et maisons autour de la pirogue ----------
  const arbre = new THREE.IcosahedronGeometry(2, 1); arbre.scale(1, .8, 1); arbre.translate(0, 1.7, 0);
  const lot = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; vegetation.add(o); return o; }, vegetation = new THREE.Group(); racine.add(vegetation);
  const NP = leger ? 700 : 1800, NA = leger ? 1000 : 3500, NM = leger ? 160 : 350, co = monde.cocotier, troncs = lot(co.tronc, co.mTronc, NP), palmes = lot(co.feuilles, co.mFeuilles, NP), arbres = lot(arbre, vue.adapter(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), NA), bois = vue.adapter(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), fares = ['A', 'B', 'C'].map(m => lot(creerFare(m), bois, NM));
  vue.adapter(co.mTronc); vue.adapter(co.mFeuilles); const autour = []; { const R = leger ? 62 : 85; for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (x * x + z * z < R * R) autour.push([x, z, x * x + z * z]); autour.sort((a, b) => a[2] - b[2]); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0), ancre = { x: 1e9, z: 1e9 };
  function planterVrai() {                                          // à 1/1 : plantes et maisons à leur vraie taille ; cases de 12 m réels jusqu'à 1 km, puis de 36 m jusqu'à 3 km
    ancre.x = G.x; ancre.z = G.z; let np = 0, na = 0, nm = 0; const nf = [0, 0, 0], V0 = proches.filter(I => I.etat === 2 && I.cote < 800);
    for (const C of [1.2, 3.6]) for (const I of V0) for (const [ax, az, r2] of autour) {
      if (C > 2 && r2 < autour.length / 28.3) continue; const gx = Math.round(G.x / C), gz = Math.round(G.z / C);
      const X = gx + ax, Z = gz + az, v = hasard(X * 3 + 1, Z), u = hasard(X, Z * 5 + 2), x = (X + u * .8 - .4) * C, z = (Z + v * .8 - .4) * C, a = (x - I.x - I.ox) / MAILLE, b = (z - I.z - I.oz) / MAILLE, i = Math.floor(a), j = Math.floor(b); if (i < 1 || j < 1 || i >= I.w - 2 || j >= I.h - 2) continue; let c = I.K[Math.round(b) * I.w + Math.round(a)]; const bd = I.fin ? I.fin.bord(x - I.x, z - I.z) : null; if (bd != null) { if (bd < 1.6) continue; if (c < 4) c = 4; if (I.fin.couleur(x - I.x, z - I.z, teinteSol)) { const q = teinteSol, cl = q.r + q.g + q.b; c = cl > .75 ? 9 : q.g > q.r * 1.5 && cl < .3 ? bd < 6 ? 7 : 6 : cl > .3 ? 8 : 4; } }   // d'après la couleur : arbres, maisons, sol nu
      if (c < 3 || c === 9) continue;
      const f = a - i, g = b - j, h = (haut(I, i, j) * (1 - f) + haut(I, i + 1, j) * f) * (1 - g) + (haut(I, i, j + 1) * (1 - f) + haut(I, i + 1, j + 1) * f) * g; if (h < 2 && bd == null) continue;
      const w = hasard(X + 7, Z * 3), quoi = c === 8 ? (w < .10 ? 2 : w < .16 ? 0 : w < .24 ? 1 : -1) : c === 7 ? (w < .3 ? 0 : w < .5 ? 1 : -1) : c === 3 ? (w < .12 ? 0 : -1) : c === 6 ? (w < .8 ? 1 : w < .84 && h < 60 ? 0 : -1) : c === 5 ? (w < .4 ? 1 : -1) : w < .08 ? 0 : w < .2 ? 1 : -1; if (quoi < 0) continue;
      const s = .1 * (.75 + u * .6); V.set(x - G.x, (I.fin ? sol(I, x - I.x, z - I.z) : h / 10) - .06, z - G.z); Q.setFromAxisAngle(HAUT, u * 40);
      if (quoi === 0 && np < NP) { M.compose(V, Q, E.set(s * 1.6, s * 1.6, s * 1.6)); troncs.setMatrixAt(np, M); palmes.setMatrixAt(np++, M); }
      else if (quoi === 1 && na < NA) { M.compose(V, Q, E.set(s * 2.6, s * (2 + v), s * 2.6)); arbres.setMatrixAt(na, M); arbres.setColorAt(na++, tmp.copy(PAL[c > 6 ? 6 : c]).multiplyScalar(.65 + u * .5)); }
      else if (quoi === 2 && nm < NM) { V.y += .07; M.compose(V, Q.setFromAxisAngle(HAUT, Math.round(u * 4) * .4), E.set(.1, .1, .1)); const t = h < 14 ? (v < .5 ? 2 : v < .7 ? 0 : 1) : v < .4 ? 0 : v < .7 ? 1 : 2; fares[t].setMatrixAt(nf[t]++, M); nm++; }
    }
    compter(np, na, nf);
  }
  const compter = (np, na, nf) => { troncs.count = palmes.count = np; arbres.count = na; fares.forEach((o, i) => o.count = nf[i]); for (const o of [troncs, palmes, arbres, ...fares]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } };
  const NP0 = leger ? 380 : 900, NA0 = leger ? 500 : 1400;            // plafonds d'origine, au 1/10
  function planter() {
    ancre.x = G.x; ancre.z = G.z; let np = 0, na = 0, nm = 0; const nf = [0, 0, 0], gx = Math.round(G.x / MAILLE), gz = Math.round(G.z / MAILLE);
    for (const I of proches.filter(I => I.etat === 2 && I.cote < 700)) for (const [ax, az] of autour) {
      const x = gx + ax - Math.round((I.x + I.ox) / MAILLE), z = gz + az - Math.round((I.z + I.oz) / MAILLE); if (x < 1 || z < 1 || x >= I.w - 1 || z >= I.h - 1) continue; const i = z * I.w + x, c = I.K[i]; if (c < 3 || c === 9 || I.H[i] < 5 || I.fin && (I.fin.bord(I.ox + x * MAILLE, I.oz + z * MAILLE) ?? 9) < 3) continue;
      const v = hasard(x * 3 + I.w, z), u = hasard(x, z * 5 + I.h), quoi = c === 8 ? (v < .3 ? 2 : v < .42 ? 0 : -1) : c === 7 ? (v < .3 ? 0 : v < .42 ? 1 : -1) : c === 3 ? (v < .1 ? 0 : -1) : c === 6 ? (v < .55 ? 1 : v < .57 && I.H[i] < 60 ? 0 : -1) : c === 5 ? (v < .2 ? 1 : -1) : v < .04 ? 0 : -1; if (quoi < 0) continue;
      const s = .75 + u * .6; V.set(I.x + I.ox + (x + u * .7 - .35) * MAILLE - G.x, (I.fin ? sol(I, I.ox + x * MAILLE, I.oz + z * MAILLE) : I.H[i] / 10) - .25, I.z + I.oz + (z + v * .7 - .35) * MAILLE - G.z); Q.setFromAxisAngle(HAUT, u * 40);
      if (quoi === 0 && np < NP0) { M.compose(V, Q, E.set(s, s, s)); troncs.setMatrixAt(np, M); palmes.setMatrixAt(np++, M); }
      else if (quoi === 1 && na < NA0) { M.compose(V, Q, E.set(s * 1.1, s * (.8 + v * .5), s * 1.1)); arbres.setMatrixAt(na, M); arbres.setColorAt(na++, tmp.copy(PAL[c === 7 ? 6 : c]).multiplyScalar(.65 + u * .5)); }
      else if (quoi === 2 && nm < NM) { V.y += .35; M.compose(V, Q.setFromAxisAngle(HAUT, Math.round(u * 4) * .4), E.set(1, 1, 1)); const t = I.H[i] < 14 ? (v < .16 ? 2 : v < .24 ? 0 : 1) : v < .14 ? 0 : v < .24 ? 1 : 2; fares[t].setMatrixAt(nf[t]++, M); nm++; }     // pilotis plus fréquents au bord de l'eau
    }
    compter(np, na, nf);
  }

  // ---------- distances ----------
  function mesurer() {                                              // côte la plus proche de chaque île voisine
    for (const I of iles) {
      const c = Math.hypot(I.x - G.x, I.z - G.z); I.cote = c - I.r; I.vers = Math.atan2(I.x - G.x, -(I.z - G.z)); I.dc = c;
      if (I.cote < 3000) { let m = 1e18; const a = G.x - I.x, b = G.z - I.z; for (let i = 0; i < I.c.length; i += 2) { const d = (a - I.c[i]) ** 2 + (b - I.c[i + 1]) ** 2; if (d < m) m = d; } I.cote = Math.sqrt(m); }
      if (I.cote < REEL.VUE && I.etat === 0) charger(I); else if (I.cote > REEL.VUE * 1.5 && I.etat === 2 && !I.garde) liberer(I);
      if (I.etat === 2) I.g.visible = I.cote < REEL.VUE;
    }
    proches = [...iles].sort((a, b) => a.cote - b.cote).slice(0, 6);
    const L = proches.filter(I => I.etat === 2 && I.lag); [0, 1].forEach(i => { monde.U['lag' + i].value = L[i]?.lag || monde.sansLagon; const I = L[i]; monde.U['lagP' + i].value.set(I ? 1 : 0, 0, I ? 1 / (I.w * MAILLE) : 0, I ? 1 / (I.h * MAILLE) : 0); }); proches.lag = L; ecueil = ecart(); if (vue.nouveau) vue.d = terreProche(G.x, G.z);
  }
  function lire(x, z) {                                             // hauteur interpolée (m), pente et classe à une position de la carte
    let r = { h: -3, dx: 0, dz: 0, c: 0 };
    for (const I of proches) { if (I.etat !== 2) continue; const s = I.fin ? I.fin.bord(x - I.x, z - I.z) : null; if (s != null && s < 6) { const X = x - I.x, Z = z - I.z, b = (a, c) => I.fin.bord(X + a, Z + c) ?? s; r = { h: sol(I, X, Z), dx: b(1.5, 0) - b(-1.5, 0), dz: b(0, 1.5) - b(0, -1.5), c: s > 0 ? 3 : r.c }; continue; }   // au bord de l'eau : côte fine
      const u = (x - I.x - I.ox) / MAILLE, v = (z - I.z - I.oz) / MAILLE, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= I.w - 1 || j >= I.h - 1) continue; const a = haut(I, i, j), b = haut(I, i + 1, j), c = haut(I, i, j + 1), d = haut(I, i + 1, j + 1), f = u - i, g = v - j, h = (a * (1 - f) * (1 - g) + b * f * (1 - g) + c * (1 - f) * g + d * f * g) / 10; if (h > r.h || !r.c) r = { h: Math.max(h, r.h), dx: (b - a) * (1 - g) + (d - c) * g, dz: (c - a) * (1 - f) + (d - b) * f, c: I.K[Math.round(v) * I.w + Math.round(u)] || r.c }; }
    return r;
  }
  function ecart() {                                                // distance (m) du récif le plus proche, par cases de 24 m : l'avance rapide s'arrête à son approche
    let m = 999; for (const I of proches) if (I.D) { const u = (G.x - I.x - I.ox + 3) / 24, v = (G.z - I.z - I.oz + 3) / 24, h = I.D.length / I.dw; for (let j = Math.max(0, Math.floor(v) - 11); j < Math.min(h, v + 11); j++) for (let i = Math.max(0, Math.floor(u) - 11); i < Math.min(I.dw, u + 11); i++) if (I.D[j * I.dw + i]) m = Math.min(m, 24 * Math.hypot(Math.max(0, Math.abs(i + .5 - u) - .5), Math.max(0, Math.abs(j + .5 - v) - .5))); } return m;
  }
  // Terre ou récif le plus proche d'un point, sur 1 000 unités (10 km réels) : distance et position. Au-delà, contour simplifié.
  function terreProche(x, z) {
    let m = 1e18, px = x, pz = z; const voir = (d, a, b) => { if (d < m) { m = d; px = a; pz = b; } };
    for (const I of iles) { if (Math.hypot(I.x - x, I.z - z) - I.r > 1600) continue;
      for (let i = 0; i < I.c.length; i += 2) voir((x - I.x - I.c[i]) ** 2 + (z - I.z - I.c[i + 1]) ** 2, I.x + I.c[i], I.z + I.c[i + 1]);
      if (I.D) { const u = (x - I.x - I.ox + 3) / 24, v = (z - I.z - I.oz + 3) / 24, h = I.D.length / I.dw; for (let j = Math.max(0, Math.floor(v) - 42); j < Math.min(h, v + 42); j++) for (let i = Math.max(0, Math.floor(u) - 42); i < Math.min(I.dw, u + 42); i++) if (I.D[j * I.dw + i]) voir((24 * Math.max(0, Math.abs(i + .5 - u) - .5)) ** 2 + (24 * Math.max(0, Math.abs(j + .5 - v) - .5)) ** 2, I.x + I.ox - 3 + (i + .5) * 24, I.z + I.oz - 3 + (j + .5) * 24); }
      if (I.H) { const u = (x - I.x - I.ox) / MAILLE, v = (z - I.z - I.oz) / MAILLE; for (let j = Math.max(0, Math.floor(v) - 40); j < Math.min(I.h, v + 40); j++) for (let i = Math.max(0, Math.floor(u) - 40); i < Math.min(I.w, u + 40); i++) if (I.H[j * I.w + i] > 0) voir(((i - u) ** 2 + (j - v) ** 2) * MAILLE * MAILLE, I.x + I.ox + i * MAILLE, I.z + I.oz + j * MAILLE); }
    }
    return { d: Math.min(9999, Math.sqrt(m)), x: px, z: pz };
  }
  function approche(km) {                                           // point d'eau libre à km (réels) de l'île la plus proche, pour comparer les échelles
    const I = proches[0], d = km * 100; let r = null, m = 1e18; for (let i = 0; i < 32; i++) {   // depuis le large, on avance vers l'île jusqu'à la bonne distance ; de préférence du côté où l'on est
      const a = I.vers + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .19; let l = I.r + d + 60, x, z, q; for (let n = 0; n < 30 && l > 0; n++) { x = I.x + Math.sin(a) * l; z = I.z - Math.cos(a) * l; q = terreProche(x, z); if (q.d < d * 1.05) break; l -= Math.max(1, q.d - d); }
      const e = Math.abs(q.d - d) / d + i * .02; if (q.d > d * .7 && e < m) { m = e; r = { x, z, vers: Math.atan2(I.x - x, z - I.z) }; } if (m < .06) break;
    } return r;
  }
  function recif(x, z) {                                            // part de récif sous un point (0 à 1) et direction de l'eau libre
    for (const I of proches) { if (!I.O) continue; const F = I.fin, u = F ? x - I.x - F.x : (x - I.x - I.ox + 3) / 3 - .5, v = F ? z - I.z - F.z : (z - I.z - I.oz + 3) / 3 - .5, i = Math.floor(u), j = Math.floor(v); if (!F && (i < 0 || j < 0 || i >= I.fw - 1 || j >= I.fh - 1)) continue;
      const o = F ? (a, b) => F.dur(a, b) : (a, b) => a < 0 || b < 0 || a >= I.fw || b >= I.fh ? 0 : I.O[b * I.fw + a] ? 1 : 0, f = u - i, g = v - j, t = (o(i, j) * (1 - f) + o(i + 1, j) * f) * (1 - g) + (o(i, j + 1) * (1 - f) + o(i + 1, j + 1) * f) * g; if (t < .5) continue;
      for (const n of [2, 5, 12]) { let nx = 0, nz = 0; for (let b = -n; b <= n + 1; b++) for (let a = -n; a <= n + 1; a++) if (o(i + a, j + b)) { nx -= a - f; nz -= b - g; } const l = Math.hypot(nx, nz); if (l > n * .6) return { t, nx: nx / l, nz: nz / l }; } return { t, nx: 0, nz: 0 }; }
    return null;
  }
  const sillage = [], bloque = { t: 0, x: 0, z: 0, vers: null };       // dernières positions en eau libre ; retour en arrière si la pirogue reste coincée
  const degage = { t: 0, x: 0, z: 0, cap: 0 };
  function degager(s, nx, nz) {                                     // cap de départ : le long de la côte, praticable au vent, sans changer de bord si possible
    const large = Math.atan2(nx, -nz), bord = Math.sign(ang(s.ventDe - s.cap)); let m = 1e9;
    for (const e of [-1.25, 1.25, -.7, .7, 0]) { const c = large + e, v = ang(s.ventDe - c), n = Math.abs(ang(c - s.cap)) + (Math.abs(v) < 1.05 ? 6 : 0) + (Math.sign(v) !== bord ? 3 : 0); if (n < m) { m = n; degage.cap = c; } }
  }
  return {
    G, dec, iles, lire, recif, charger, racine, vue, approche, terreProche, set lent(v) { lent = v; }, get ecueil() { return ecueil; }, get k() { return k; }, get actif() { return actif; }, get proches() { return proches; },
    activer(oui, x = REEL.DEPART[0], z = REEL.DEPART[1]) { actif = racine.visible = oui; if (!oui) vue.repos(); monde.decor.forEach(o => o.visible = !oui); monde.U.reel.value = oui ? 1 : 0; px = pz = degage.t = bloque.t = 0; bloque.vers = null; sillage.length = 0; if (oui) { G.x = x; G.z = z; dec.x = -x; dec.z = -z; k = 1; ancre.x = 1e9; vue.saut = true; mesurer(); infoT = 0; } else { monde.U.finP.value.z = 0; for (const i of [0, 1]) monde.U['lagP' + i].value.set(0, 0, 0, 0); } },
    pas(s, dt) {                                                    // après chaque pas de la physique
      if (!actif) return; G.x += (s.x - px) * k; G.z += (s.z - pz) * k; const fx = Math.sin(s.cap), fz = -Math.cos(s.cap), e = 1 / vue.e;   // e : unités de la carte pour 1 m dessiné
      const touche = (nx, nz, p, sur) => { const w = s.vx * nx + s.vz * nz; s.x += nx * p; s.z += nz * p; G.x += nx * p * e; G.z += nz * p * e; if (w < 0) { s.vx -= w * nx; s.vz -= w * nz; } s.vx *= 1 - dt; s.vz *= 1 - dt; if (degage.t <= 0) degager(s, nx, nz); degage.t = 3.5; degage.x = nx; degage.z = nz; degage.sur = sur; };
      if (bloque.vers) {                                            // l'équipage hale la pirogue vers l'eau libre d'où elle vient
        const a = bloque.vers.x - G.x, b = bloque.vers.z - G.z, l = Math.hypot(a, b) / e, p = Math.min(l, 1.6 * dt); if (l > .3) { const u = a / l / e, v = b / l / e; s.x += u * p; s.z += v * p; G.x += u * p * e; G.z += v * p * e; }
        s.vx = s.vz = 0; s.w = 0; if (!s.shunt && !s.vire) s.cap += borne(ang(bloque.vers.cap - s.cap), -.4 * dt, .4 * dt); px = s.x; pz = s.z; if (l < .5) { bloque.vers = null; bloque.t = degage.t = 0; } return;
      }
      for (const q of [4.6, 0, -4.6]) {
        const x = G.x + fx * q * e, z = G.z + fz * q * e, c = recif(x, z); if (c && (c.nx || c.nz)) touche(c.nx, c.nz, .12, 'récif');
        const r = lire(x, z); r.h /= e; if (r.h > -.5) { const l = Math.hypot(r.dx, r.dz); if (l > 1e-3) touche(-r.dx / l, -r.dz / l, Math.min(.12, (r.h + .5) * 2), 'rive'); }
      }
      if (degage.t <= 0) { const d = sillage[sillage.length - 1]; if (!d || Math.hypot(G.x - d.x, G.z - d.z) > 6 * e) { sillage.push({ x: G.x, z: G.z }); if (sillage.length > 12) sillage.shift(); } bloque.t = 0; }
      else { if (bloque.t === 0) { bloque.x = G.x; bloque.z = G.z; } bloque.t += dt; if (bloque.t > 9) { if (Math.hypot(G.x - bloque.x, G.z - bloque.z) < 9 * e && sillage.length > 1) { let d = sillage.pop(); while (sillage.length > 1 && Math.hypot(d.x - G.x, d.z - G.z) < 18 * e) d = sillage.pop(); bloque.vers = { x: d.x, z: d.z, cap: degage.cap }; } bloque.t = 0; } }
      if (degage.t > 0) {                                           // échoué : l'équipage repousse la pirogue et la remet le long de la côte
        degage.t -= dt; const w = s.vx * degage.x + s.vz * degage.z; if (w < .9) { s.vx += degage.x * dt * 2.2; s.vz += degage.z * dt * 2.2; } if (!s.shunt && !s.vire) s.cap += borne(ang(degage.cap - s.cap), -.45 * dt, .45 * dt);
      }
      px = s.x; pz = s.z;
    },
    // Silhouette réduite d'une vraie île, rayon R, pour l'arrivée d'une traversée de nuit. Hauteur doublée, sinon elle ne se verrait pas.
    async silhouette(nom, R) {
      const I = iles.find(i => i.n === nom); if (!I) return null; if (I.etat === 0) await charger(I); if (I.etat !== 2) return null; const g = new THREE.Group(), e = R / I.r; for (const b of I.blocs) { if (!b.m) maillage(I, b, 4); g.add(new THREE.Mesh(b.m.geometry, matiere)); } g.scale.set(e, e * 2, e); return g;
    },
    texteSeul() { return bloque.vers || degage.t > 0; },
    maj(s, dt) {
      if (!actif) return; infoT -= dt; if (infoT <= 0) { infoT = .3; mesurer(); } vue.lent = lent; const cote = proches[0].cote, n = vue.nouveau, but = lent ? 1 : n ? vue.vitesse() : 1 + (REEL.VITE - 1) * Math.min(doux(REEL.PRES, REEL.LOIN, cote), doux(90, 220, ecueil)); k += (but - k) * Math.min(1, dt * 1.5); if (but === 1 && Math.abs(k - 1) < .02) k = 1; vue.maj(G, dt); const S = vue.e;
      dec.x = s.x - G.x; dec.z = s.z - G.z; racine.position.set(s.x + vue.x, 0, s.z + vue.z); racine.scale.setScalar(S); for (const I of iles) if (I.etat === 2) I.g.position.set(I.x - G.x, n ? -vue.courbure(I.cote) : 0, I.z - G.z);
      if (vue.vrai !== n) { vue.vrai = n; ancre.x = 1e9; }
      if (n) { if (vue.d.d < 330 && Math.hypot(G.x - ancre.x, G.z - ancre.z) > 12 && proches[0].etat === 2) planterVrai(); vegetation.visible = vue.d.d < 350 && ancre.x < 1e8; }
      else { vegetation.visible = true; if (Math.hypot(G.x - ancre.x, G.z - ancre.z) > 40 && (cote < 700 || ancre.x > 1e8 || arbres.count)) { if (proches[0].etat === 2 || cote > 700) planter(); } } vegetation.position.set(ancre.x > 1e8 ? 0 : ancre.x - G.x, 0, ancre.z > 1e8 ? 0 : ancre.z - G.z);
      (proches.lag || []).slice(0, 2).forEach((I, i) => { const p = monde.U['lagP' + i].value; p.x = s.x + vue.x + (I.x + I.ox - MAILLE / 2 - G.x) * S; p.y = s.z + vue.z + (I.z + I.oz - MAILLE / 2 - G.z) * S; p.z = 1 / (I.w * MAILLE * S); p.w = 1 / (I.h * MAILLE * S); });
      { let I = null; for (const J of iles) if (J.fin && J.etat === 2 && J.cote < 700 && (!I || J.cote < I.cote)) I = J; const fine = I?.fin; if (fine) { fine.fenetre(G.x - I.x, G.z - I.z); fine.placer(s.x + vue.x + (I.x - G.x) * S, s.z + vue.z + (I.z - G.z) * S, S); } else monde.U.finP.value.z = 0; }
      finesse(leger ? 1 : 3);
    },
    texte() {
      if (!proches.length) return ''; const p = proches[0], ici = p.cote < 300 || lire(G.x, G.z).c, km = I => { const d = POSITION.kmReels(G.x, G.z, I.cote); return d < 10 ? d.toFixed(1).replace('.', ',') : String(Math.round(d)); }, cap = I => String(Math.round((I.vers * 180 / Math.PI + 360) % 360)).padStart(3, '0') + '°', l = I => `${I.n} ${km(I)} km au ${cap(I)}`;
      if (bloque.vers) return 'Coincé : l’équipage ramène la pirogue en eau libre'; if (degage.t > 0) return degage.sur === 'récif' ? 'Récif, pas assez de fond : l’équipage repousse la pirogue' : 'Échoué : l’équipage repousse la pirogue'; return ici ? `Devant ${p.n} · ${l(proches[1])}` : `${l(p)} · ${l(proches[1])}`;
    }
  };
}

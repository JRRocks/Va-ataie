// Couche météo de la grande carte : vent, vagues, nuages. Ne calcule aucun temps à elle : elle interroge en chaque point les fonctions du jeu
// (meteo.js : M.vent, M.courant ; vagues.js : houleEn ; ciel.js : les nuages dessinés), avec les îles que le jeu garderait si la pirogue était là (ilesM.maj).
// Lecture seule : les listes d'îles prêtées le temps d'un calcul sont remises aussitôt. Le jeu est en pause ; seules les particules bougent.
function creerCoucheMeteo(reel, o) {                                   // o : meteo(), ilesM(), ciel(), plancher() vent le plus faible que le jeu applique (m/s), etat() pirogue
  const NOEUD = 1.94384, G0 = 9.81, SUIVI = 3700, FILTRES = [['', 'Carte'], ['vent', 'Vent'], ['vagues', 'Vagues'], ['nuages', 'Nuages']];   // SUIVI : autour de la pirogue, le jeu dessine chaque nuage (ciel.js, LONG / 2)
  const ECHELLE = {
    vent: { titre: 'Vent', unite: 'nœuds', max: 40, reperes: [0, 10, 20, 30, 40], c: [[0, 84, 104, 150], [5, 52, 122, 164], [10, 28, 138, 128], [15, 86, 150, 60], [20, 190, 150, 30], [25, 208, 104, 36], [30, 186, 46, 56], [40, 120, 34, 112]] },
    vagues: { titre: 'Vagues', unite: 'mètres', max: 4, reperes: [0, 1, 2, 3, 4], c: [[0, 78, 98, 146], [.5, 48, 112, 164], [1, 26, 134, 150], [1.5, 40, 146, 104], [2, 142, 152, 44], [2.5, 204, 138, 34], [3, 204, 84, 40], [4, 164, 36, 74]] },
    nuages: { titre: 'Ciel couvert', unite: '%', max: 1, reperes: [0, 50, 100], c: [[0, 44, 112, 168], [.5, 112, 146, 172], [1, 172, 182, 190]] },
  };
  for (const k in ECHELLE) { const E = ECHELLE[k], L = E.lut = new Uint8Array(256 * 3); for (let i = 0; i < 256; i++) { const v = i / 255 * E.max; let j = 1; while (j < E.c.length - 1 && v > E.c[j][0]) j++; const a = E.c[j - 1], b = E.c[j], f = (v - a[0]) / (b[0] - a[0]); for (let q = 0; q < 3; q++) L[3 * i + q] = a[q + 1] + (b[q + 1] - a[q + 1]) * f; } E.css = `linear-gradient(90deg,${E.c.map(q => `rgb(${q.slice(1)}) ${q[0] / E.max * 100}%`).join(',')})`; }
  const PLUIE = [92, 60, 150], cp = document.createElement('canvas'), img = document.createElement('canvas'), ras = document.createElement('canvas'), G = reel.G, lent = matchMedia('(prefers-reduced-motion:reduce)').matches;
  cp.style.pointerEvents = 'none'; let type = '', point = null, g = null, neuf = null, rasT = null, rasD = null, vue = '';
  const cote = a => ['du nord', 'du nord-est', 'de l’est', 'du sud-est', 'du sud', 'du sud-ouest', 'de l’ouest', 'du nord-ouest'][Math.round((a * 180 / Math.PI % 360 + 360) % 360 / 45) % 8], nb = (v, d = 1) => v.toFixed(d).replace('.', ',');

  // ---------- valeurs du jeu en un point ----------
  const q1 = {}, q2 = {}, onde = { kx: 0, kz: 0, w: 0, a: 0, ph: 0 };
  function emprunter(f, moyen) {                                       // moyen : sans les risées de quelques centaines de mètres, trop fines pour la maille
    const M = o.meteo(), L = o.ilesM(), a = [...L.iles], b = [...L.passes], c = MER.iles, r = M.p.raf; if (moyen) M.p.raf = 0;
    try { return f(M, L); } finally { M.p.raf = r; MER.iles = c; L.iles.length = 0; L.iles.push(...a); L.passes.length = 0; L.passes.push(...b); }
  }
  const pt = { x: 0, z: 0 };
  function ventEn(M, L, x, z) { pt.x = x; pt.z = z; L.maj(pt); M.vent(x, z, q1); const m = o.plancher(); q1.fort = Math.max(q1.v, m); return q1; }
  // Hauteur significative : 4 fois l'écart type de la surface. Clapot : même règle que la carte d'air de ciel.js (ligne). Houle : fonction du jeu, prise à deux phases opposées d'un quart de tour.
  function vaguesEn(M, L, x, z, maille, ici) {                         // ici : à la pirogue, on prend l'air et les îles que la mer du jeu utilise en ce moment
    const v = ventEn(M, L, x, z), c = M.courant(x, z, q2), cv = Math.hypot(c.x, c.z), lag = v.I && !v.I.haute && v.d < v.I.r * .85 ? .3 : 1, D = o.ciel().W.dec.value, k = ici && MER.air ? MER.air(x + D.x, z + D.y) : 2 * borne(borne(v.v / M.U, .12, 1.7) ** 1.2 * .5 * lag + cv * .55 - .22 * v.abri, 8 / 255, 1);
    let vent = 0; for (let i = 0; i < 5; i++) vent += (MER.o[i].a * k) ** 2 / 2;
    if (!ici) MER.iles = M.iles.map(I => ({ x: I.x + D.x, z: I.z + D.y, r: I.r * (I.haute ? 1.02 : 1), w: I.haute ? 1 : .35, d: Math.hypot(I.x - x, I.z - z) / I.r })).sort((a, b) => a.d - b.d).slice(0, nIles);
    const n = maille > 25 && MER.iles[0]?.d < 12 ? 4 : 1; let houle = 0; for (let s = 0; s < n; s++) { const u = x + D.x + (n > 1 ? (s & 1 ? .25 : -.25) * maille : 0), w = z + D.y + (n > 1 ? (s & 2 ? .25 : -.25) * maille : 0); for (const i of [5, 6]) { const p = MER.o[i]; if (p.a < 1e-3) continue; Object.assign(onde, p); const a = houleEn(onde, u, w, i === 5); onde.ph += Math.PI / 2; const b = houleEn(onde, u, w, i === 5); houle += (a * a + b * b) / 2 / n; } }
    q2.vent = 4 * Math.sqrt(vent); q2.houle = 4 * Math.sqrt(houle); q2.h = 4 * Math.sqrt(vent + houle); return q2;
  }
  let nIles = 3;
  const voile = p => 1 - (1 - p.gris) * (1 - .92 * p.strato) * (1 - .55 * p.alto) * (1 - .35 * p.voile) * (1 - .25 * p.cirrus);   // part du ciel prise par les nappes : règle de ciel.js (etat.couvert)
  function raster() {                                                  // les nuages que le jeu dessine en ce moment, vus de dessus
    const M = o.meteo(); if (rasT === M.t && rasD) return; const m = o.ciel().racine.children.find(c => c.geometry?.attributes.a && c.geometry.attributes.b), N = 1000, x = ras.getContext('2d', { willReadFrequently: true }); ras.width = ras.height = N; rasT = M.t; if (!m) return;
    const A = m.geometry.attributes, a = A.a.array, b = A.b.array, c = A.c.array, n = m.geometry.instanceCount, rond = ['255,255,255', '104,112,132'].map(t => { const s = document.createElement('canvas'); s.width = s.height = 32; const y = s.getContext('2d'), d = y.createRadialGradient(16, 16, 2, 16, 16, 16); d.addColorStop(0, `rgba(${t},.95)`); d.addColorStop(.6, `rgba(${t},.7)`); d.addColorStop(1, `rgba(${t},0)`); y.fillStyle = d; y.fillRect(0, 0, 32, 32); return s; });
    for (let i = 0; i < n; i++) { const r = a[4 * i + 3] * .9 / 18, u = (a[4 * i] - G.x) / 18 + N / 2, v = (a[4 * i + 2] - G.z) / 18 + N / 2; if (a[4 * i + 1] < 60) continue; x.globalAlpha = borne(b[4 * i + 3], 0, 1); x.drawImage(rond[c[4 * i + 1] > .5 ? 1 : 0], u - r, v - r, 2 * r, 2 * r); } x.globalAlpha = 1; rasD = x.getImageData(0, 0, N, N).data; ras.gx = G.x; ras.gz = G.z;
  }
  const nuageEn = (x, z) => { raster(); const i = Math.round((x - ras.gx) / 18 + 500), j = Math.round((z - ras.gz) / 18 + 500); return rasD && i >= 0 && j >= 0 && i < 1000 && j < 1000 ? rasD[(j * 1000 + i) * 4 + 3] / 255 : 0; };

  // ---------- grille : grossière, calculée par petits bouts, puis lissée ----------
  function grille(V, W, H) {
    const M = o.meteo(), pas = Math.max(9, (W < 700 ? 12 : 15) / V.e), w = W / V.e, h = H / V.e, cle = type + M.t + '|' + reel.iles.map(I => I.etat === 2 ? 1 : 0).join('');
    const bon = q => q && q.cle === cle && q.pas / pas > .6 && q.pas / pas < 1.7 && q.x <= V.cx - w / 2 && q.z <= V.cz - h / 2 && q.x + (q.nx - 1) * q.pas >= V.cx + w / 2 && q.z + (q.nz - 1) * q.pas >= V.cz + h / 2;
    if (bon(g)) { neuf = null; return false; } if (!bon(neuf)) { const nx = Math.ceil(w * 1.24 / pas) + 2, nz = Math.ceil(h * 1.24 / pas) + 2; neuf = { cle, type, pas, nx, nz, x: V.cx - (nx - 1) * pas / 2, z: V.cz - (nz - 1) * pas / 2, j: 0, d: new Float32Array(nx * nz * 4) }; }
    const q = neuf, fin = performance.now() + 6;
    emprunter((M, L) => { while (q.j < q.nz && performance.now() < fin) { const z = q.z + q.j * q.pas; for (let i = 0, k = q.j * q.nx * 4; i < q.nx; i++, k += 4) { const x = q.x + i * q.pas; let a, u, v, b = 0;
      if (type === 'vagues') { a = vaguesEn(M, L, x, z, q.pas).h; const p = MER.o[MER.o[5].a > .05 ? 5 : 0], K = Math.hypot(p.kx, p.kz) || 1; u = p.kx / K; v = p.kz / K; } else { const r = ventEn(M, L, x, z); if (type === 'vent') { const f = r.fort * NOEUD, l = r.v || 1; a = f; u = r.vx / l * f; v = r.vz / l * f; } else { a = voile(M.p); b = r.pluie; u = v = 0; } }
      q.d[k] = a; q.d[k + 1] = u; q.d[k + 2] = v; q.d[k + 3] = b; } q.j++; } }, q.pas > 40);
    if (q.j < q.nz) return false; g = q; neuf = null; const E = ECHELLE[type], n = q.nx * q.nz, m = new ImageData(q.nx, q.nz), d = m.data; img.width = q.nx; img.height = q.nz;
    for (let i = 0; i < n; i++) { const c = 3 * (borne(q.d[4 * i] / E.max, 0, 1) * 255 | 0), p = borne(q.d[4 * i + 3] * 1.1, 0, .9); for (let k = 0; k < 3; k++) d[4 * i + k] = E.lut[c + k] + (PLUIE[k] - E.lut[c + k]) * p; d[4 * i + 3] = 255; } img.getContext('2d').putImageData(m, 0, 0); return true;
  }
  const lire = (x, z, r) => { const a = borne((x - g.x) / g.pas, 0, g.nx - 1.001), b = borne((z - g.z) / g.pas, 0, g.nz - 1.001), i = a | 0, j = b | 0, f = a - i, h = b - j, k = (j * g.nx + i) * 4, n = g.nx * 4, d = g.d; for (let q = 0; q < 3; q++) r[q] = (d[k + q] * (1 - f) + d[k + 4 + q] * f) * (1 - h) + (d[k + n + q] * (1 - f) + d[k + n + 4 + q] * f) * h; return r; };

  // ---------- dessin sur la carte, entre les îles et les noms ----------
  function fond(x, X, Z, e, contours) {
    if (!type) return; const M = o.meteo(); if (g?.type === type) { x.globalAlpha = .86; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, X(g.x - g.pas / 2), Z(g.z - g.pas / 2), g.nx * g.pas * e, g.nz * g.pas * e); x.globalAlpha = 1; }
    if (type === 'nuages') {
      raster(); x.drawImage(ras, X(ras.gx - 9000), Z(ras.gz - 9000), 18000 * e, 18000 * e);
      x.setLineDash([7, 7]); x.lineWidth = 2; x.strokeStyle = '#fff'; x.beginPath(); x.arc(X(G.x), Z(G.z), SUIVI * e, 0, 7); x.stroke(); x.setLineDash([]);
    }
    contours();
    if (type === 'nuages') for (const c of [...M.cellules, ...(M.trombe ? [{ ...M.trombe, R: 40, type: 'trombe', pluie: 0, force: 0 }] : [])]) {
      if (c.i < .05) continue; const u = X(c.x), v = Z(c.z), r = Math.max(8, c.R * e); x.beginPath(); x.arc(u, v, r, 0, 7); x.fillStyle = `rgba(${PLUIE},${.25 + .55 * c.i * Math.min(1, c.pluie)})`; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke(); if (c.force > 3) { x.beginPath(); x.arc(u, v, Math.max(12, c.R * 1.35 * e), 0, 7); x.strokeStyle = 'rgba(190,40,60,.95)'; x.stroke(); }
      const t = { averse: 'Averse', grain: 'Grain', congestus: 'Gros nuage', orage: 'Orage', virga: 'Pluie en altitude', trombe: 'Trombe' }[c.type] || 'Grain'; x.font = '700 14px Outfit,system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.9)'; const y = v + Math.max(12, c.R * 1.35 * e) + 16; x.strokeText(t, u, y); x.fillStyle = '#5a1230'; x.fillText(t, u, y);
      if (c.orage) { x.beginPath(); for (const [a, b] of [[2, -9], [-5, 2], [0, 2], [-2, 9], [5, -2], [0, -2]]) x.lineTo(u + a, v + b); x.closePath(); x.fillStyle = '#ffe14d'; x.fill(); }
    }
  }
  const marque = (x, X, Z) => { if (!type || !point) return; const u = X(point.x), v = Z(point.z); for (const [l, c] of [[6, '#04262e'], [3, '#fff']]) { x.lineWidth = l; x.strokeStyle = c; x.beginPath(); x.arc(u, v, 9, 0, 7); x.stroke(); } };

  // ---------- particules ----------
  const P = [], r3 = [0, 0, 0];
  function animer(V, dt, W, H) {
    const r = Math.min(devicePixelRatio, 2), x = cp.getContext('2d'), v = [V.cx, V.cz, V.e, W, H, type].join(); if (cp.width !== Math.round(W * r) || cp.height !== Math.round(H * r)) { cp.width = Math.round(W * r); cp.height = Math.round(H * r); } x.setTransform(r, 0, 0, r, 0, 0); if (v !== vue) { vue = v; x.clearRect(0, 0, W, H); }
    if (type === 'nuages' || !g || g.type !== type || lent) { x.clearRect(0, 0, W, H); return; }
    const vent = type === 'vent', n = Math.min(vent ? 900 : 260, W * H / (vent ? 750 : 2600)) | 0; while (P.length < n) P.push({ x: Math.random() * W, y: Math.random() * H, t: Math.random() * 3 }); P.length = n; dt = Math.min(dt, .05);
    if (vent) { x.globalCompositeOperation = 'destination-in'; x.fillStyle = `rgba(0,0,0,${.93 ** (dt * 60)})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; } else x.clearRect(0, 0, W, H);
    x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = vent ? 1.7 : 2.2; if (vent) x.beginPath();
    for (const p of P) {
      p.t -= dt; if (p.t < 0 || p.x < -9 || p.y < -9 || p.x > W + 9 || p.y > H + 9) { p.x = Math.random() * W; p.y = Math.random() * H; p.t = 1.5 + Math.random() * 2; p.d = p.t; continue; }
      lire(V.cx + (p.x - W / 2) / V.e, V.cz + (p.y - H / 2) / V.e, r3); const a = p.x, b = p.y;
      if (vent) { p.x += r3[1] * 5 * dt; p.y += r3[2] * 5 * dt; x.moveTo(a, b); x.lineTo(p.x, p.y); }                                       // 10 nœuds : 50 pixels par seconde, quel que soit le zoom
      else { p.x += r3[1] * 20 * dt; p.y += r3[2] * 20 * dt; const l = 4 + 5 * Math.min(2.4, r3[0]); x.globalAlpha = .9 * Math.min(1, r3[0] * 1.6) * Math.sin(Math.PI * borne(p.t / (p.d || 3), 0, 1)); x.beginPath(); x.moveTo(a - r3[2] * l - r3[1] * l * .35, b + r3[1] * l - r3[2] * l * .35); x.quadraticCurveTo(a + r3[1] * l * .35, b + r3[2] * l * .35, a + r3[2] * l - r3[1] * l * .35, b - r3[1] * l - r3[2] * l * .35); x.stroke(); }   // une crête, face à sa route
    }
    if (vent) x.stroke(); x.globalAlpha = 1;
  }

  // ---------- ce que disent la légende et le point touché ----------
  function valeur(p) {                                                 // p : position sur la carte ; sans p, la pirogue
    const ici = !p, x = ici ? G.x : p.x, z = ici ? G.z : p.z, M = o.meteo(), s = o.etat();
    return emprunter((M, L) => {
      if (type === 'vagues') { const w = vaguesEn(M, L, x, z, 0, ici), T = 2 * Math.PI / MER.o[5].w; return { h: w.h, houle: w.houle, clapot: w.vent, de: M.houle.de * Math.PI / 180, T: isFinite(T) ? T : 0 }; }
      const r = ventEn(M, L, x, z); if (type === 'vent') return { v: (ici ? s.vent : r.fort) * NOEUD, de: ici ? s.ventDe : r.de, abri: r.abri, pointe: r.pointe, brise: r.brise, front: r.front };
      return { voile: voile(M.p), nuage: nuageEn(x, z), pluie: r.pluie, loin: Math.hypot(x - G.x, z - G.z) > SUIVI };
    });
  }
  function phrase() {
    const q = valeur(point), ou = point ? 'Au point touché' : 'À ta pirogue';
    if (type === 'vent') return `${ou}<b>${Math.round(q.v)} nœuds ${cote(q.de)}</b>${q.front > .3 ? 'front d’un grain' : q.abri > .45 ? 'dans l’abri d’une île' : q.pointe > .5 ? 'resserré à la pointe d’une île' : q.brise > 1.6 ? 'avec la brise de l’île' : ''}`;
    if (type === 'vagues') return `${ou}<b>${nb(q.h)} m</b>${q.houle > .15 ? `houle ${nb(q.houle)} m ${cote(q.de)}, toutes les ${Math.round(q.T)} s<br>` : 'à l’abri de la houle<br>'}vagues du vent ${nb(q.clapot)} m`;
    const c = 1 - (1 - q.voile) * (1 - q.nuage); return `${ou}<b>${q.pluie > .5 ? 'Forte pluie' : q.pluie > .15 ? 'Pluie' : q.nuage > .5 ? 'Sous un nuage' : c < .3 ? 'Ciel clair' : c < .7 ? 'Ciel voilé' : 'Ciel couvert'}</b>${q.loin ? 'ciel général : trop loin pour suivre chaque nuage' : `nappes de nuages : ${Math.round(q.voile * 100)} %`}`;
  }
  const legende = () => { const E = ECHELLE[type]; return `<div class="l m"><span class=v>${phrase()}</span><span>${E.titre} (${E.unite}) · ${TEMPS[o.meteo().id]?.nom || ''}</span><i class=e style="background:${E.css}"></i><span class=n>${E.reperes.map(v => `<u>${type === 'nuages' ? v : v}</u>`).join('')}</span>${type === 'nuages' ? `<span><i style="background:rgb(${PLUIE})"></i>pluie</span><span>Cercle : nuages suivis un par un</span>` : ''}</div>`; };

  return {
    cp, FILTRES, fond, marque, legende, valeur, hauteur: vaguesEn, emprunter, get type() { return type; }, get point() { return point; }, set point(p) { point = p; }, get grille() { return g; }, get pret() { return !type || g?.type === type && !neuf; },
    choisir(t) { type = t; g = neuf = null; point = null; vue = ''; nIles = MER.iles.length === 2 && o.ilesM().iles.length > 2 ? 2 : 3; cp.hidden = !t || t === 'nuages'; },
    maj(V, dt) { if (!type) return false; const W = innerWidth, H = innerHeight, n = grille(V, W, H); animer(V, dt, W, H); return n; },    // vrai : une nouvelle grille est prête, la carte est à redessiner
  };
}

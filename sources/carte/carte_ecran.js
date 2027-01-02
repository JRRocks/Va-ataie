
// Carte à l'écran : en plein écran (jeu en pause), choix de l'île de départ. S'ouvre par le bouton « Carte » ou la touche M ; pas de petite carte permanente (choix de l'utilisateur).
// Lit mondeReel (îles, récifs) et PASSES_CARTE (passes_carte.js). Coordonnées : mètres de la carte, x = est, z = sud.
function creerCarteEcran(reel, o) {                                    // o : etat() pirogue, enJeu(), pause(oui), partir(), lire(clé, défaut), garder(clé, valeur)
  const FOND = [214, 234, 240], CLAIR = [120, 200, 214], RECIF = [214, 104, 78], TERRE = [240, 222, 168], HAUT = [205, 184, 122], ENCRE = '#04262e', HALO = 'rgba(255,255,255,.85)', VERT = '#00795a', rgb = c => `rgb(${c})`, G = reel.G, MAX = 6;
  document.head.insertAdjacentHTML('beforeend', `<style>
#outils{z-index:2}#voile{z-index:3}
#grande{position:fixed;inset:0;z-index:4;background:${rgb(FOND)};font-size:15px}#grande>canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}#grande .g,#grande .d{position:absolute;display:flex;flex-wrap:wrap;gap:8px;top:calc(14px + env(safe-area-inset-top))}#grande .g{left:calc(14px + env(safe-area-inset-left));right:330px;pointer-events:none}#grande .g>*{pointer-events:auto}#grande .d{right:calc(14px + env(safe-area-inset-right))}
#grande .t{background:var(--fond);border-radius:16px;padding:10px 16px}#grande .t b{display:block;font-size:20px;line-height:1.2;color:var(--menthe)}#grande [aria-pressed=true]{background:var(--menthe);color:var(--encre)}#grande .d button{min-width:44px}
#grande .bas{position:absolute;left:calc(14px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));display:grid;gap:8px;justify-items:start;pointer-events:none}#grande .bas .f,#grande .filtres{pointer-events:auto}#grande .filtres{display:flex;gap:6px}#grande .filtres button:not([aria-pressed=true]){background:rgba(4,38,46,.93)}#grande .l.m{width:260px;background:rgba(4,38,46,.93)}#grande .m .v b{display:block;font-size:22px;line-height:1.2;color:var(--menthe)}#grande .m .e{width:100%;height:12px;margin:0}#grande .m .n{display:flex;justify-content:space-between}#grande .m u{text-decoration:none}
#grande .l,#grande .f{background:var(--fond);border-radius:14px;padding:10px 14px;display:grid;gap:5px;font-size:14px}#grande .l{pointer-events:none}#grande .l i{display:inline-block;width:16px;height:12px;border-radius:3px;margin-right:8px;vertical-align:-1px}#grande .f{background:rgba(4,38,46,.93);border-radius:18px;padding:16px;gap:8px;width:270px;font-size:15px}#grande .f b{font-size:22px;line-height:1.15}#grande .f button:not(.fort){background:rgba(255,255,255,.14)}#grande button{min-height:44px}#grande button:disabled{background:rgba(255,255,255,.14);color:#fff}
@media(max-width:760px),(max-height:560px){#grande .g{right:290px;top:calc(10px + env(safe-area-inset-top));left:calc(10px + env(safe-area-inset-left));gap:5px}#grande .d{top:calc(10px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right));gap:5px}#grande button{font-size:14px;padding:8px 11px}#grande .t{padding:6px 12px;font-size:13px}#grande .t b{font-size:16px}#grande .l{font-size:12px;padding:7px 10px;gap:3px}#grande .f{width:220px;padding:12px;gap:6px;font-size:13px}#grande .f b{font-size:18px}#grande .bas{left:calc(10px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));gap:6px}#grande .l.m{width:214px;font-size:13px}#grande .m .v b{font-size:18px}}
@media(max-width:560px){#grande .g{top:calc(64px + env(safe-area-inset-top));right:10px}#grande .bas{right:calc(10px + env(safe-area-inset-right));justify-items:stretch}#grande .bas>.l,#grande .bas>.f{justify-self:start}#grande .filtres button{flex:1}}
</style>`);
  const el = (t, id) => { const e = document.createElement(t); if (id) e.id = id; return e; }, bouton = document.getElementById('bCarte'), gr = el('section', 'grande'), cg = el('canvas'), ui = el('div');
  bouton.hidden = gr.hidden = true; bouton.title = 'Touche M'; gr.setAttribute('role', 'dialog'); gr.setAttribute('aria-label', 'Carte'); gr.append(cg, ui); document.body.append(gr); const meteo = creerCoucheMeteo(reel, o); const ct = el('canvas'); ct.style.pointerEvents = 'none'; gr.insertBefore(meteo.cp, ui); gr.insertBefore(ct, ui);   // de bas en haut : carte, particules, noms
  meteo.choisir('');
  const km = d => { const k = POSITION.kmReels(G.x, G.z, d); return k < 10 ? k.toFixed(1).replace('.', ',') : String(Math.round(k)); }, passes = I => PASSES_CARTE[I.n] || [], nomPasse = p => p[2] || `Passe de ${p.ile.n}`, toutes = reel.iles.flatMap(I => passes(I).map(p => Object.assign(p, { ile: I }))), dist = (x, z) => Math.hypot(x - G.x, z - G.z);

  // ---------- image d'une île : un pixel pour 3 m, peinte par bandes pour ne pas figer le jeu ----------
  const images = new Map();
  function image(I, vite) {
    let q = images.get(I); if (q && q.O !== I.O) { images.delete(I); q = null; }
    if (!q) { if (images.size >= MAX) images.delete(images.keys().next().value); const c = el('canvas'); c.width = I.fw; c.height = I.fh; q = { c, O: I.O, j: 0, x: c.getContext('2d') }; images.set(I, q); } else { images.delete(I); images.set(I, q); }
    const fin = performance.now() + (vite ? 14 : 3), L = I.lag.image.data, w = I.fw;
    while (q.j < I.fh && performance.now() < fin) {
      const n = Math.min(16, I.fh - q.j), m = q.x.createImageData(w, n), d = m.data;
      for (let b = 0, p = 0; b < n; b++) { const j = q.j + b, v = Math.min(I.h - 1, j >> 1), v1 = Math.min(I.h - 1, v + 1);
        for (let a = 0; a < w; a++, p += 4) { const i = j * w + a, u = Math.min(I.w - 1, a >> 1), H = I.H[v * I.w + u]; let A, B, t, l = 1;
          if (H > 0) { A = TERRE; B = HAUT; t = Math.min(1, H / 900); l = Math.max(.75, Math.min(1.15, 1 + (I.H[v * I.w + Math.min(I.w - 1, u + 1)] + I.H[v1 * I.w + u] - 2 * H) * .004)); } else if (I.O[i]) { A = B = RECIF; t = 0; } else { A = FOND; B = CLAIR; t = Math.min(1, L[4 * i] / 200); }
          d[p] = (A[0] + (B[0] - A[0]) * t) * l; d[p + 1] = (A[1] + (B[1] - A[1]) * t) * l; d[p + 2] = (A[2] + (B[2] - A[2]) * t) * l; d[p + 3] = 255; } }
      q.x.putImageData(m, 0, q.j); q.j += n;
    }
    return q.j >= I.fh ? q.c : null;
  }
  const contour = I => I.trace ||= (() => { const p = new Path2D(), c = I.c; for (let i = 0; i < c.length; i += 2) p[!i || Math.hypot(c[i] - c[i - 2], c[i + 1] - c[i - 1]) > 130 ? 'moveTo' : 'lineTo'](c[i], c[i + 1]); return p; })();

  // ---------- dessin commun ----------
  function dessiner(c, cx, cz, e, plein, sel, selP) {
    const W = c.clientWidth, H = c.clientHeight, r = Math.min(devicePixelRatio, 2); let x = c.getContext('2d'); if (!W) return; if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); } x.setTransform(r, 0, 0, r, 0, 0); x.fillStyle = rgb(FOND); x.fillRect(0, 0, W, H); x.lineJoin = 'round';
    const X = a => W / 2 + (a - cx) * e, Z = b => H / 2 + (b - cz) * e, noms = []; let attente = false;
    const txt = (t, a, b, f, coul) => { x.font = f + ' Outfit,system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = HALO; x.strokeText(t, a, b); x.fillStyle = coul || ENCRE; x.fillText(t, a, b); };
    const libre = (t, a, b, f, coul) => { x.font = f + ' Outfit,system-ui,sans-serif'; const l = x.measureText(t).width / 2 + 3; if (noms.some(q => a - l < q[2] && a + l > q[0] && b - 15 < q[3] && b + 4 > q[1])) return false; noms.push([a - l, b - 15, a + l, b + 4]); txt(t, a, b, f, coul); return true; };
    const vues = reel.iles.filter(I => { const R = I.r * e + 20; return X(I.x) > -R && X(I.x) < W + R && Z(I.z) > -R && Z(I.z) < H + R; });
    for (const I of vues) {
      let im = null; if (I.etat === 2 && I.O && I.r * e > 14) { im = image(I, plein); if (!im) attente = true; }
      if (im) x.drawImage(im, X(I.x + I.ox - 3), Z(I.z + I.oz - 3), I.fw * 3 * e, I.fh * 3 * e);
      else { x.save(); x.translate(X(I.x), Z(I.z)); x.scale(e, e); x.fillStyle = x.strokeStyle = rgb(TERRE); x.lineWidth = 2.5 / e; x.fill(contour(I)); x.stroke(contour(I)); x.restore(); if (I.r * e < 3) { x.fillStyle = rgb(TERRE); x.beginPath(); x.arc(X(I.x), Z(I.z), 3, 0, 7); x.fill(); } }
    }
    if (plein) { meteo.fond(x, X, Z, e, () => { for (const I of vues) { x.save(); x.translate(X(I.x), Z(I.z)); x.scale(e, e); x.lineWidth = 1.8 / e; x.strokeStyle = ENCRE; x.stroke(contour(I)); x.restore(); } }); if (ct.width !== c.width || ct.height !== c.height) { ct.width = c.width; ct.height = c.height; } const y = ct.getContext('2d'); y.setTransform(r, 0, 0, r, 0, 0); y.clearRect(0, 0, W, H); if (meteo.type) { x = y; x.lineJoin = 'round'; } meteo.marque(x, X, Z); }
    if (sel) { x.beginPath(); x.arc(X(sel.x), Z(sel.z), Math.max(13, sel.r * e + 7), 0, 7); x.lineWidth = 3; x.strokeStyle = VERT; if (sel.r * e < 120) x.stroke(); }
    const rayon = plein ? borne(4 + e * 55, 6, meteo.type ? 7 : 11) : 8, marques = [];
    if (!plein || e > .035) for (const p of toutes) { const [a, b, nom] = p;
      let u = X(a), v = Z(b); const k = Math.max(Math.abs(u - W / 2) / (W / 2 - 13), Math.abs(v - H / 2) / (H / 2 - 13));
      if (k > 1) { if (plein || dist(a, b) > 2600) continue; const an = Math.atan2(v - H / 2, u - W / 2); u = W / 2 + (u - W / 2) / k; v = H / 2 + (v - H / 2) / k; if (marques.some(m => Math.hypot(m[0] - u, m[1] - v) < 16)) continue; marques.push([u, v]); x.save(); x.translate(u, v); x.rotate(an); x.beginPath(); x.moveTo(8, 0); x.lineTo(-5, 6); x.lineTo(-5, -6); x.closePath(); x.lineWidth = 3; x.strokeStyle = HALO; x.stroke(); x.fillStyle = VERT; x.fill(); x.restore(); continue; }
      x.beginPath(); x.arc(u, v, rayon, 0, 7); x.lineWidth = 5; x.strokeStyle = HALO; x.stroke(); x.lineWidth = 2.5; x.strokeStyle = VERT; x.stroke(); if (p === selP) { x.fillStyle = VERT; x.fill(); x.beginPath(); x.arc(u, v, rayon + 7, 0, 7); x.lineWidth = 3; x.stroke(); } if (plein) { noms.push([u - rayon, v - rayon, u + rayon, v + rayon]); marques[p === selP ? 'unshift' : 'push']([u, v, p === selP ? nomPasse(p) : nom || 'Passe']); }
    }
    const bx = X(G.x), bz = Z(G.z), s = o.etat(), t = plein ? 1.35 : 1;
    if (plein) {
      noms.push([bx - 12, bz - 12, bx + 12, bz + 12]);
      for (const I of [...vues].sort((a, b) => (b === sel) - (a === sel) || b.r - a.r)) { const R = I.r * e, f = I === sel ? '700 17px' : '600 14px', c = I === sel ? VERT : ENCRE; if (R > 90) libre(I.n, X(I.x), Z(I.z) + 6, '700 20px'); else libre(I.n, X(I.x), Z(I.z) - Math.max(10, R * .85) - (I === sel ? 10 : 5), f, c) || libre(I.n, X(I.x), Z(I.z) + Math.max(10, R * .85) + 19, f, c); }
      for (const [u, v, nom] of meteo.type ? marques.slice(0, selP ? 1 : 0) : marques) libre(nom, u, v - 18, '600 14px', VERT) || libre(nom, u, v + 27, '600 14px', VERT);
    } else txt('N', W / 2, 15, '700 13px');
    x.save(); x.translate(bx, bz); x.rotate(s.cap); x.beginPath(); x.moveTo(0, -11 * t); x.lineTo(7 * t, 8 * t); x.lineTo(0, 4 * t); x.lineTo(-7 * t, 8 * t); x.closePath(); x.lineWidth = 4; x.strokeStyle = HALO; x.stroke(); x.fillStyle = ENCRE; x.fill(); x.restore();
    const u = POSITION.kmReels(cx, cz, 1), ec = [.2, .5, 1, 2, 5, 10, 20, 50, 100, 200, 500].map(k => [k, k * e / u]).filter(q => q[1] < (plein ? Math.min(150, W * .33) : W * .42)).pop();
    if (ec) { const l = ec[1], y = H - (plein ? W < 561 ? 84 : 24 : 9), a = plein ? W - 30 - l : 12; x.strokeStyle = HALO; x.lineWidth = 5; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(a, y - 6); x.lineTo(a, y); x.lineTo(a + l, y); x.lineTo(a + l, y - 6); x.stroke(); x.strokeStyle = ENCRE; x.lineWidth = 2; } txt(String(ec[0]).replace('.', ',') + ' km', a + l / 2, y - 7, `600 ${plein ? 14 : 12}px`); }
    return attente;
  }

  // ---------- grande carte ----------
  const ARCH = ['Société', 'Tuamotu', 'Gambier', 'Marquises', 'Australes'], V = { cx: 0, cz: 0, e: .1 }; let ouverte = false, mode = 'lagon', sel = null, selP = null, arch = '', sale = true, occupe = false, maj0 = -1;
  const cadrer = (L, m = 1, bateau) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const I of L) { a = Math.min(a, I.x - I.r * m); b = Math.max(b, I.x + I.r * m); c = Math.min(c, I.z - I.r * m); d = Math.max(d, I.z + I.r * m); } if (bateau) { a = Math.min(a, G.x - 60); b = Math.max(b, G.x + 60); c = Math.min(c, G.z - 60); d = Math.max(d, G.z + 60); } const h = innerWidth < 561 ? 130 : 66; V.e = borne(Math.min(innerWidth * .86 / (b - a), (innerHeight - h) * .88 / (d - c)), .002, 1.5); V.cx = (a + b) / 2; V.cz = (c + d) / 2 - h / 2 / V.e; sale = true; };     // h : hauteur des boutons du haut
  const phrase = I => { const n = passes(I).length; return n ? `${n} passe${n > 1 ? 's' : ''}` : 'Aucune passe repérée'; };
  function panneau() {
    const B = (a, t, c = '', p) => `<button data-a="${a}"${c ? ` class=${c}` : ''}${p === undefined ? '' : ` aria-pressed=${p}`}>${t}</button>`;
    ui.innerHTML = `<div class=g>${mode === 'iles' ? ARCH.map(a => B('arch:' + a, a, '', a === arch)).join('') : `<div class=t><b>${sel ? sel.n : 'Au large'}</b>${sel ? phrase(sel) + ' · ' : ''}jeu en pause</div>`}</div><div class=d>${B('moins', '−')}${B('plus', '+')}${mode === 'iles' ? B('bateau', 'Ma pirogue') : B('iles', 'Toutes les îles')}${B('fermer', 'Fermer', 'fort')}</div>`
      + '<div class=bas>' + (selP ? `<div class=f><b>${nomPasse(selP)}</b><span>${selP.ile.n} · à ${km(dist(selP[0], selP[1]))} km de toi</span>${B('partirP', 'Partir d’ici', 'fort')}${B('lacher', 'Choisir ailleurs')}</div>` : mode === 'iles' ? sel ? `<div class=f><b>${sel.n}</b><span>${phrase(sel)} · à ${km(Math.max(0, sel.cote))} km de toi</span>${B('partir', 'Partir d’ici', 'fort')}${B('voir', 'Voir le lagon')}</div>` : meteo.type ? meteo.legende() : '<div class=l>Touche une île ou une passe pour partir de là</div>'
        : meteo.type ? meteo.legende() : `<div class=l><span><i style="background:${rgb(RECIF)}"></i>récif : on ne passe pas</span><span><i style="background:${rgb(CLAIR)}"></i>peu profond : on passe</span><span><i style="background:${rgb(TERRE)}"></i>terre</span><span><i style="width:13px;height:13px;border:2.5px solid var(--menthe);border-radius:9px"></i>passe : touche-la pour partir de là</span></div>`) + `<div class=filtres>${meteo.FILTRES.map(f => B('filtre:' + f[0], f[1], '', f[0] === meteo.type)).join('')}</div></div>`;
    ui.querySelector('[data-a=moins]').setAttribute('aria-label', 'Éloigner'); ui.querySelector('[data-a=plus]').setAttribute('aria-label', 'Rapprocher'); sale = true;
  }
  function voir(I, bateau) { mode = 'lagon'; sel = I; selP = null; cadrer([I], 1.02, bateau); panneau(); }
  function ouvrir() { if (ouverte || !o.enJeu() || !reel.actif || !o.visible()) return; ouverte = true; doigts.clear(); gr.hidden = false; o.pause(true); const p = reel.proches[0]; if (p && p.cote < 1500) voir(p, true); else { mode = 'lagon'; sel = selP = null; V.cx = G.x; V.cz = G.z; V.e = Math.min(innerWidth, innerHeight) / Math.max(3000, (p ? p.cote + p.r : 0) * 2.3); panneau(); } ui.querySelector('.fort').focus({ preventScroll: true }); }
  function fermer() { if (!ouverte) return; ouverte = false; gr.hidden = true; for (const I of reel.iles) I.garde = false; o.pause(false); }
  const charger = async I => { I.garde = true; if (I.etat === 0) reel.charger(I); for (let i = 0; i < 200 && I.etat === 1; i++) await new Promise(r => setTimeout(r, 50)); return I.etat === 2; };

  // Point de départ, sur la grille du lagon à 30 m. passe : celle qu'on a choisie ; sans elle, la meilleure de l'île.
  // Conditions : eau libre autour, ligne droite libre jusqu'à la passe, vraiment au large (des directions ouvertes jusqu'au-delà de l'île), et un cap navigable quel que soit le vent.
  // caps : directions dégagées sur 150 m, pour partir selon le vent (jeu.js, commencer).
  const tousVents = caps => { for (let v = 0; v < 360; v += 15) if (!caps.some(c => { const q = Math.abs((c - v + 540) % 360 - 180); return q > 62 && q < 160; })) return false; return true; };
  function pointDepart(I, passe) {
    const plein = (x, z) => { const i = Math.floor((x - I.x - I.ox + 3) / 3), j = Math.floor((z - I.z - I.oz + 3) / 3), a = i >> 1, b = j >> 1; return a >= 0 && b >= 0 && a < I.w && b < I.h && I.H[b * I.w + a] > -5 || I.O && i >= 0 && j >= 0 && i < I.fw && j < I.fh && I.O[j * I.fw + i] > 0; };
    const net = (x, z, r) => { for (let q = 0; q <= r; q += 6) for (let a = 0; a < 6.28; a += .5) if (plein(x + Math.cos(a) * q, z + Math.sin(a) * q)) return false; return true; }, voie = (x, z, u, v, r) => { const l = Math.hypot(u - x, v - z); for (let q = 0; q < l; q += 5) if (!net(x + (u - x) * q / l, z + (v - z) * q / l, r)) return false; return true; };
    const caps = (x, z) => { const r = []; for (let c = 0; c < 360; c += 15) { const q = c * Math.PI / 180; if (voie(x, z, x + Math.sin(q) * 150, z - Math.cos(q) * 150, 12)) r.push(c); } return r; };
    const large = (x, z) => { let n = 0; for (let a = 0; a < 24; a++) { const u = Math.cos(a * .2618), v = Math.sin(a * .2618); let q = 0; for (; q < I.r * 2 + 900; q += 4) { const X = x + u * q, Z = z + v * q; if (plein(X, Z)) { q = -1; break; } if (Math.hypot(X - I.x, Z - I.z) > I.r + 60) break; } if (q >= 0) n++; } return n; };   // directions libres jusqu'au large
    // chenal courbe : tous les endroits que l'eau relie à la passe, pas à pas de 3 m, à 6 m au moins de tout récif
    const chemin = p => { const N = 361, c = N >> 1, sec = new Uint8Array(N * N), d = new Int16Array(N * N), q = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sec[j * N + i] = plein(p[0] + (i - c) * 3, p[1] + (j - c) * 3) ? 1 : 0;
      const libre = (i, j) => { if (i < 2 || j < 2 || i > N - 3 || j > N - 3) return false; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (a * a + b * b < 6 && sec[(j + b) * N + i + a]) return false; return true; };
      for (let R = 0; R < 4 && !q.length; R++) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (!q.length && libre(c + a, c + b)) { q.push((c + b) * N + c + a); d[q[0]] = 1; }
      for (let h = 0; h < q.length; h++) { const k = q[h], i = k % N, j = k / N | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = k + a + b * N; if (!d[m] && libre(i + a, j + b)) { d[m] = d[k] + 1; q.push(m); } } }
      return (x, z) => { const i = Math.round((x - p[0]) / 3) + c, j = Math.round((z - p[1]) / 3) + c, n = i >= 0 && j >= 0 && i < N && j < N ? d[j * N + i] : 0; return n > 0 && n * 3 < Math.hypot(x - p[0], z - p[1]) * 2; }; };
    const essais = (P, rayons, marge, bord) => { let m = 1e9, d = null; for (const p of P) for (const R of rayons) for (let a = 0; a < 24; a++) { const x = p[0] + Math.cos(a * .2618) * R, z = p[1] + Math.sin(a * .2618) * R, n = Math.abs(((a * 15 - 195 + 540) % 360) - 180) / 60 + R / 400 + (Math.hypot(x - I.x, z - I.z) < Math.hypot(p[0] - I.x, p[1] - I.z) + R * .3 ? 4 : 0) + (p[2] ? 0 : .3); if (n >= m || !net(x, z, marge) || !(typeof bord === 'function' ? bord(x, z) : voie(x, z, p[0], p[1], bord))) continue; const c = caps(x, z); if (passe ? !tousVents(c) || large(x, z) < 6 : c.length < 12) continue; m = n; d = { x, z, caps: c }; } return d; };
    if (passe) return essais([passe], [180, 240, 320], 30, 12) || essais([passe], [120, 150, 180, 210, 240, 280, 320, 400, 500], 18, 6) || essais([passe], [120, 150, 180, 210, 240, 280, 320, 400, 500], 18, chemin(passe));
    let d = essais(passes(I), [180, 240, 320], 30, 0);
    if (!d) for (let R = I.r * .5; R < I.r + 900 && !d; R += 60) for (let a = 0; a < 36; a++) { const x = I.x + Math.cos(Math.PI + a * .1745) * R, z = I.z + Math.sin(Math.PI + a * .1745) * R; let loin = true; for (let q = R + 60; q < I.r + 900; q += 24) if (plein(I.x + (x - I.x) * q / R, I.z + (z - I.z) * q / R)) { loin = false; break; } if (loin && net(x, z, 90) && caps(x, z).length >= 12) { d = { x, z, caps: caps(x, z) }; break; } }
    return d;
  }
  async function partir(I, passe) {
    if (occupe) return; occupe = true; const b = ui.querySelector('.f .fort'); if (b) b.textContent = 'Un instant…';
    try { const d = !passe && I.n === 'Tahiti' ? { x: REEL.DEPART[0], z: REEL.DEPART[1] } : await charger(I) && pointDepart(I, passe); if (!ouverte) return; if (!d) { if (b?.isConnected) { b.textContent = 'Départ impossible ici'; b.disabled = true; if (passe) b.previousElementSibling.textContent = 'Ici, la passe est fermée par le récif ou trop étroite. Choisis-en une autre.'; } return; } o.garder('depart', { x: Math.round(d.x), z: Math.round(d.z), caps: d.caps }); ouverte = false; gr.hidden = true; o.partir(); for (const q of reel.iles) q.garde = false; } finally { occupe = false; }
  }
  const zoomer = (k, x = innerWidth / 2, y = innerHeight / 2) => { const e = borne(V.e * k, .002, 1.5); V.cx += (x - innerWidth / 2) * (1 / V.e - 1 / e); V.cz += (y - innerHeight / 2) * (1 / V.e - 1 / e); V.e = e; sale = true; };
  const auArch = a => { arch = a; selP = null; if (sel && sel.a !== a) sel = null; cadrer(reel.iles.filter(I => I.a === a)); panneau(); };
  ui.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (a === 'fermer') fermer(); else if (a === 'plus') zoomer(1.6); else if (a === 'moins') zoomer(1 / 1.6); else if (a === 'iles') { mode = 'iles'; auArch((sel || reel.proches[0]).a); } else if (a === 'bateau') { const p = reel.proches[0]; voir(p, p.cote < 1500); if (p.cote >= 1500) { sel = null; V.cx = G.x; V.cz = G.z; V.e = .2; panneau(); } } else if (a.startsWith('filtre:')) { meteo.choisir(a.slice(7)); if (meteo.type) selP = null; panneau(); } else if (a.startsWith('arch:')) auArch(a.slice(5)); else if (a === 'voir') voir(sel); else if (a === 'partir') partir(sel); else if (a === 'partirP') partir(selP.ile, selP); else if (a === 'lacher') { selP = null; panneau(); }
  });
  const doigts = new Map(); let bouge = 0;
  cg.addEventListener('pointerdown', e => { bouge = doigts.size ? 99 : 0; doigts.set(e.pointerId, [e.clientX, e.clientY]); try { cg.setPointerCapture(e.pointerId); } catch { } });
  cg.addEventListener('pointermove', e => {
    const a = doigts.get(e.pointerId); if (!a) return; const x = e.clientX, y = e.clientY;
    if (doigts.size > 1) { const [q] = [...doigts].filter(d => d[0] !== e.pointerId).map(d => d[1]), l0 = Math.hypot(a[0] - q[0], a[1] - q[1]), l1 = Math.hypot(x - q[0], y - q[1]); V.cx -= (x - a[0]) / 2 / V.e; V.cz -= (y - a[1]) / 2 / V.e; if (l0 > 5) zoomer(l1 / l0, (x + q[0]) / 2, (y + q[1]) / 2); } else { V.cx -= (x - a[0]) / V.e; V.cz -= (y - a[1]) / V.e; }
    bouge += Math.hypot(x - a[0], y - a[1]); doigts.set(e.pointerId, [x, y]); sale = true;
  });
  cg.addEventListener('pointercancel', e => doigts.delete(e.pointerId));
  cg.addEventListener('pointerup', e => {
    doigts.delete(e.pointerId); if (bouge > 8) return; let m = 1e9, q = null;
    if (V.e > .035) { let k = 26, p = null; for (const c of toutes) { const d = Math.hypot((c[0] - V.cx) * V.e + innerWidth / 2 - e.clientX, (c[1] - V.cz) * V.e + innerHeight / 2 - e.clientY); if (d < k) { k = d; p = c; } } if (p) { if (p !== selP) { selP = p; sel = p.ile; arch = p.ile.a; panneau(); } return; } }   // passes d'abord : la plus proche du doigt
    for (const I of reel.iles) { const d = Math.hypot((I.x - V.cx) * V.e + innerWidth / 2 - e.clientX, (I.z - V.cz) * V.e + innerHeight / 2 - e.clientY) - I.r * V.e; if (d < m) { m = d; q = I; } }
    if (meteo.type && (m > 26 || mode === 'lagon')) { const x = V.cx + (e.clientX - innerWidth / 2) / V.e, z = V.cz + (e.clientY - innerHeight / 2) / V.e; meteo.point = dist(x, z) * V.e < 24 ? null : { x, z }; selP = null; if (mode === 'iles') sel = null; panneau(); return; }   // avec un filtre : la valeur au point touché ; sur la pirogue, la sienne
    if (m < 26 && (q !== sel || selP)) { sel = q; selP = null; if (mode === 'iles') arch = q.a; panneau(); }
  });
  cg.addEventListener('wheel', e => { e.preventDefault(); zoomer(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false }); addEventListener('resize', () => { sale = true; });
  addEventListener('keydown', e => { if (!ouverte) { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) ouvrir(); return; } e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyM') { e.preventDefault(); fermer(); } else if (e.key === '+') zoomer(1.6); else if (e.key === '-') zoomer(1 / 1.6); }, true);
  bouton.addEventListener('click', ouvrir);

  return {
    ouvrir, fermer, partir, pointDepart, charger, V, passes: toutes, meteo, get ouverte() { return ouverte; }, depart: () => o.lire('depart', null),
    maj(dt) {
      const vu = reel.actif && o.visible(); if (bouton.hidden === vu) bouton.hidden = !vu; if (!ouverte) return;
      const W = innerWidth, H = innerHeight; let n = reel.iles.filter(I => I.etat === 1).length;              // détail des îles en vue : trois au plus à la fois
      for (const I of reel.iles) { const u = (I.x - V.cx) * V.e, v = (I.z - V.cz) * V.e, R = I.r * V.e, vue = R > 60 && Math.abs(u) < W / 2 + R && Math.abs(v) < H / 2 + R; if (!vue && !occupe) I.garde = false; else if (vue && (I.etat === 2 || I.etat === 0 && n < 2)) { I.garde = true; if (I.etat === 0) { reel.charger(I); n++; } } }
      const etats = reel.iles.map(I => I.etat).join(""); const neuf = meteo.maj(V, dt); if (neuf || sale || etats !== maj0) { maj0 = etats; sale = !!dessiner(cg, V.cx, V.cz, V.e, true, sel && mode === 'iles' && !selP ? sel : null, selP); }
    }
  };
}

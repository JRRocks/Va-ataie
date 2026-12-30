
// Moteur météo : temps qu'il fait, vent en tout point, grains, effet des îles, courant des passes. Aucun affichage ici : se teste seul.
// Unités : mètres, m/s, radians. x = est, z = sud. Position « carte ». Une île : { x, z, r, H, haute, passe }.
// Chiffres réels et sources : docs/meteo/effets_pour_le_jeu.md. Les distances suivent les îles du jeu, environ 1/10 de la réalité.
const DEG = Math.PI / 180;
const bruit2 = (() => { const h = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mel(mel(h(i, j), h(i + 1, j), u), mel(h(i, j + 1), h(i + 1, j + 1), u), v); }; })();

// Chaque temps : vent (d'où il vient, multiple de la force choisie, irrégularité), nuages (0 à 1), houle (d'où, amplitude, longueur), grains par minute.
const TEMPS = {
  alize: { nom: 'Alizé', dit: 'beau temps, vent régulier', de: 95, f: 1, raf: .14, cum: .6, taille: 1, houle: [200, .45, 120], grains: .12 },
  rues: { nom: 'Alizé en rues', dit: 'nuages alignés dans le vent', de: 95, f: 1.15, raf: .14, cum: 1, taille: .8, rues: 1, houle: [200, .4, 120], grains: .05 },
  grains: { nom: 'Alizé à grains', dit: 'averses et rafales', de: 100, f: 1.05, raf: .2, cum: .7, taille: 1.35, cirrus: .2, houle: [190, .5, 120], grains: .8 },
  calme: { nom: 'Calme et brises', dit: 'l’île fait son propre vent', de: 70, f: .4, raf: .3, cum: .3, taille: .8, brise: 1.3, alto: .25, houle: [205, .4, 140], grains: .05 },
  strato: { nom: 'Ciel bas', dit: 'nappe grise, stable', de: 110, f: 1, raf: .1, cum: .15, taille: .7, strato: 1, houle: [190, .5, 120], grains: .05 },
  maraamu: { nom: 'Mara’amu', dit: 'sud-est fort et frais', de: 140, f: 1.45, raf: .22, cum: .55, taille: .9, strato: .3, houle: [165, .85, 90], grains: .2 },
  zcps: { nom: 'Grande bande nuageuse', dit: 'pluie, calmes et grains', de: 40, f: .65, raf: .4, cum: .8, taille: 1.5, gris: .8, alto: .3, houle: [200, .4, 120], grains: 1.5, orage: .5 },
  gris: { nom: 'Pluie qui dure', dit: 'voile gris, sans relief', de: 30, f: .7, raf: .15, cum: .2, taille: .8, gris: 1, bruine: .45, houle: [200, .4, 120], grains: 0 },
  houle: { nom: 'Grande houle', dit: 'longues collines du sud-ouest', de: 95, f: .75, raf: .12, cum: .4, taille: .9, cirrus: .4, houle: [215, 1.25, 156], grains: 0 },
  tempete: { nom: 'Dépression au loin', dit: 'houle longue, cirrus en éventail', de: 60, f: .45, raf: .2, cum: .15, taille: .7, cirrus: .5, eventail: 1, voile: .25, houle: [345, 1.4, 156], grains: 0 },
};
for (const k in TEMPS) TEMPS[k] = { rues: 0, cirrus: .15, alto: 0, voile: 0, strato: 0, gris: 0, eventail: 0, bruine: 0, brise: 1, orage: 0, id: k, ...TEMPS[k] };
const LISSES = ['f', 'raf', 'cum', 'taille', 'rues', 'cirrus', 'alto', 'voile', 'strato', 'gris', 'eventail', 'bruine', 'brise', 'grains', 'orage'];

function creerMeteo(iles) {                                          // astre, lune, part (éclairée), heure : donnés par le vrai ciel (jeu.js, astres.js)
  const M = { iles, astre: [0, 1, 0], lune: [0, -1, 0], part: 0, t: 0, heure: 10, base: 6, auto: true, p: {}, id: 'alize', de: 95 * DEG, der: { x: 0, z: 0 }, saut: { x: 0, z: 0 }, passes: [], cellules: [], trombe: null, sil: 0, reste: 200, rafale: null, dir: { x: -1, z: 0 }, U: 6 };
  const R = Math.random, cible = () => TEMPS[M.id];
  M.houle = { de: 0, a: 0, L: 120 };
  M.choisir = (id, net) => { M.id = id; M.reste = 260 + R() * 200; const c = cible(); if (net) { for (const k of LISSES) M.p[k] = c[k]; M.de = c.de * DEG; M.houle = { de: c.houle[0], a: c.houle[1], L: c.houle[2] }; M.houleOnde(); M.cellules = []; M.trombe = null; M.rafale = null; } };
  M.houleOnde = () => { const o = MER.o[5], h = M.houle, K = 2 * Math.PI / h.L, a = h.de * DEG; o.kx = -Math.sin(a) * K; o.kz = Math.cos(a) * K; o.w = Math.sqrt(G * K); o.a = h.a; };

  // ---------- vent d'une île ----------
  const heureBrise = h => { if (h > 9.5 && h < 19) return Math.sin(Math.PI * (h - 9.5) / 9.5) * 4.6; const n = (h + 24 - 19) % 24; return -2.6 * Math.sin(Math.PI * borne(n / 14.5, 0, 1) ** 1.4); };   // + vers l'île, m/s
  M.briseIle = () => heureBrise(M.heure);
  // Au large la pirogue avance plus vite sur la carte que sur l'eau : le temps qu'il fait la suit, sinon les nuages trahiraient l'avance rapide.
  M.suivre = (x, z) => { if (!x && !z) return; for (const o of [M.saut, ...M.cellules, M.trombe, M.rafale]) if (o) { o.x += x; o.z += z; } };
  const HF = I => I.haute ? borne(I.H / 140, .4, 1) : .1;
  // Tourbillons du sillage : ils se détachent tour à tour de chaque bord, tournent en sens opposés et partent avec le vent (0,8 fois sa vitesse).
  // a sous le vent, b en travers, e le bord et le sens, f la force. Écart entre deux : 2 rayons ; 4 du même côté.
  const PASS = 2, tourb = Array.from({ length: 5 }, () => ({ a: 0, b: 0, e: 1, f: 0 }));
  M.tourbillons = I => { const l = PASS * I.r, n = M.sil / l, k0 = Math.floor(n), u = n - k0; tourb.forEach((T, k) => { const q = .6 + PASS * (k + u); T.a = q * I.r; T.e = (k0 - k) & 1 ? 1 : -1; T.b = T.e * .6 * I.r; T.f = doux(.6, 2, q) * (1 - doux(5.5, 8.2, q)); }); return tourb; };
  // Rend dans o : a, le facteur en long (dans le vent), b, en travers ; tx, tz, la brise en m/s.
  function parIle(I, x, z, dx, dz, o, sec) {
    const cx = x - I.x, cz = z - I.z, r = I.r, d = Math.hypot(cx, cz) + .01; if (d > r * 9) return; const h = HF(I), a = cx * dx + cz * dz, b = -cx * dz + cz * dx, ab = Math.abs(b), D = Math.max(d, r * .95), q = .3 * h * r * r / (D * D), amont = 1 - doux(-.2 * r, r, a);
    o.a -= q * (a * a - b * b) / (d * d) * amont; o.b -= q * 2 * a * b / (d * d) * amont;                                  // le vent contourne l'île
    o.a += .3 * h * Math.exp(-(((ab - 1.18 * r) / (.3 * r)) ** 2) - ((a - .35 * r) / (1.1 * r)) ** 2);                        // pointes : plus fort
    const large = r * .95 + .06 * Math.max(a, 0), abri = h * doux(-.3 * r, .5 * r, a) * Math.exp(-Math.max(0, a - r) / Math.min(r * 3.2, 2200)) * (1 - doux(large * .72, large * 1.12, ab));
    if (sec > 0 && a > 0 && ab < 2.4 * r) for (const T of M.tourbillons(I)) {
      const ea = a - T.a, eb = b - T.b, s = Math.hypot(ea, eb) / (.5 * r), v = .55 * h * T.f * Math.exp(.5 * (1 - s * s)); if (s < 3.5) { o.a += T.e * v * eb / (.5 * r); o.b -= T.e * v * ea / (.5 * r); }
    }
    if (h > .3 && a > .5 * r && a < 2.4 * r) [-.52, .06, .5].forEach((bv, i) => { const l = Math.exp(-(((b - bv * r) / (.13 * r)) ** 2)); if (l > .02) { const s = Math.sin(M.t * (.31 + i * .07) + i * 2.1) + .35 * Math.sin(M.t * 1.3 + i); o.a += h * 1.15 * l * Math.exp(-Math.max(0, a - r) / (.7 * r)) * borne(s, 0, 1.2) ** 2; } });   // rafales des vallées
    const v = heureBrise(M.heure) * M.p.brise * (I.haute ? 1 : .25) * doux(.35 * r, .9 * r, d) * (1 - doux(1.3 * r, (heureBrise(M.heure) > 0 ? 2.9 : 2) * r, d)); o.tx -= cx / d * v; o.tz -= cz / d * v;
    if (abri > o.abri) o.abri = abri; o.pointe = Math.max(o.pointe, h * Math.exp(-(((ab - 1.18 * r) / (.25 * r)) ** 2) - ((a - .35 * r) / (.9 * r)) ** 2)); if (d < o.d - 1) { o.d = d; o.I = I; }
  }
  const tmp = {};
  // ---------- vent en un point ----------
  M.vent = (x, z, o = {}) => {
    const { x: dx, z: dz } = M.dir; Object.assign(tmp, { a: 1, b: 0, tx: 0, tz: 0, abri: 0, pointe: 0, d: 1e9, I: null }); for (const I of iles) parIle(I, x, z, dx, dz, tmp, 1); tmp.a -= .9 * tmp.abri; { const v = Math.hypot(tmp.tx, tmp.tz); if (v > 4.5) { tmp.tx *= 4.5 / v; tmp.tz *= 4.5 / v; } }   // îles longues : plusieurs ronds, un seul abri
    const px = x - M.der.x - M.saut.x, pz = z - M.der.z - M.saut.z, u = px * dx + pz * dz, w = -px * dz + pz * dx, n = bruit2(u / 130, w / 85) * .65 + bruit2(u / 48 + 9, w / 34) * .35; let raf = 1 + M.p.raf * (n - .5) * 3.2;
    if (M.rafale) { const q = M.rafale, a = (x - q.x) * dx + (z - q.z) * dz, b = -(x - q.x) * dz + (z - q.z) * dx; raf += .55 * Math.exp(-((a / 70) ** 2) - (b / 95) ** 2); }
    const U = M.U * raf; let vx = U * (dx * tmp.a - dz * tmp.b) + tmp.tx, vz = U * (dz * tmp.a + dx * tmp.b) + tmp.tz; o.pluie = M.p.bruine * (.7 + .6 * bruit2((x - M.saut.x) / 900, (z - M.saut.z) / 900)); o.front = 0;
    for (const c of M.cellules) {                                    // l'air froid s'étale sous la pluie : il s'ajoute au vent devant, le retient derrière
      const cx = x - c.x, cz = z - c.z, d = Math.hypot(cx, cz) + .01, Rf = c.R * 1.35, s = d / Rf; if (s > 1.7) continue; const av = (cx * dx + cz * dz) / d, g = c.force * c.i * (s < 1 ? s ** 1.1 : Math.exp(-(((s - 1) / .2) ** 2))) * (1 + .3 * av);
      vx += cx / d * g; vz += cz / d * g; if (!c.virga) o.pluie = Math.max(o.pluie, c.pluie * c.i * (1 - doux(.75, 1.05, d / c.R))); o.front = Math.max(o.front, c.force > 3 ? c.i * Math.exp(-(((s - 1) / .1) ** 2)) * doux(-.1, .5, av) : 0);
    }
    if (M.trombe) { const q = M.trombe, cx = x - q.x, cz = z - q.z, d = Math.hypot(cx, cz) + .01, v = 17 * q.i * (d < 12 ? d / 12 : (12 / d) ** 1.1); if (d < 160) { vx += -cz / d * v - cx / d * v * .3; vz += cx / d * v - cz / d * v * .3; } }
    o.vx = vx; o.vz = vz; o.v = Math.hypot(vx, vz); o.de = Math.atan2(-vx, vz); o.abri = tmp.abri; o.pointe = tmp.pointe; o.brise = Math.hypot(tmp.tx, tmp.tz); o.I = tmp.I; o.d = tmp.d; return o;
  };
  // Courant de la passe : les vagues remplissent le lagon par-dessus le récif, il se vide par là.
  M.courant = (x, z, o = {}) => {
    o.x = o.z = 0; for (const p of M.passes) { const cx = x - p.x, cz = z - p.z; if (Math.hypot(cx, cz) > 700) continue; const ax = Math.sin(p.a), az = -Math.cos(p.a), a = cx * ax + cz * az, b = -cx * az + cz * ax, l = 34 + .13 * Math.max(0, a), v = 1.3 * doux(-260, -20, a) * (1 - doux(120, 480, a)) * Math.exp(-((b / l) ** 2)); if (a > -300) { o.x += ax * v; o.z += az * v; } } return o;
  };
  // ---------- grains, orages ----------
  M.cellule = (type, x, z, o = {}) => {
    const q = { averse: { R: 150, force: 2.2, pluie: .7, haut: 330, vie: 260 }, grain: { R: 270, force: 6.2, pluie: 1, haut: 520, vie: 420 }, congestus: { R: 150, force: 1.6, pluie: .35, haut: 480, vie: 420 }, orage: { R: 460, force: 6.8, pluie: 1, haut: 1150, vie: 600, orage: true }, virga: { R: 150, force: 2.6, pluie: .8, haut: 260, vie: 300, virga: true } }[type];
    const c = { type, x, z, age: 0, i: 0, v: .85, graine: R() * 1e5 | 0, base: type === 'virga' ? 330 : 235, eclair: 0, prochain: 3 + R() * 5, foudre: null, ...q, ...o }; M.cellules.push(c); return c;
  };
  M.surgir = (P, type) => { const { x: dx, z: dz } = M.dir, l = (R() - .5) * 1500; return M.cellule(type || (R() < M.p.orage ? 'orage' : R() < .55 ? 'grain' : R() < .75 ? 'averse' : 'virga'), P.x - dx * 2300 - dz * l, P.z - dz * 2300 + dx * l); };
  // ---------- le temps passe ----------
  M.pas = (dt, P) => {
    M.t += dt; const c = cible(), k = 1 - Math.exp(-dt / 14);
    if (M.auto && (M.reste -= dt) < 0) { const l = ['alize', 'alize', 'grains', 'rues', 'calme', 'maraamu', 'zcps', 'houle', 'strato', 'grains'].filter(i => i !== M.id); M.choisir(l[R() * l.length | 0]); }
    for (const n of LISSES) M.p[n] += (c[n] - M.p[n]) * k; M.de += ang(c.de * DEG - M.de) * (1 - Math.exp(-dt / 30));
    const de = M.de + Math.sin(M.t * .021) * .1 + (M.id === 'zcps' ? Math.sin(M.t * .013) * .5 : 0); M.dir.x = -Math.sin(de); M.dir.z = Math.cos(de); M.deMoyen = de; M.U = Math.min(12.5, M.base * M.p.f * (1 + .04 * Math.sin(M.t * .11)));
    M.der.x += M.dir.x * M.U * dt; M.der.z += M.dir.z * M.U * dt; M.sil += .8 * M.U * dt;
    const h = M.houle, [hd, ha, hL] = M.tenu?.houle || c.houle, meme = Math.abs(ang((hd - h.de) * DEG)) < .05 && h.L === hL; if (meme) h.a += (ha - h.a) * k; else { h.a -= dt * .06; if (h.a <= 0) { h.a = 0; h.de = hd; h.L = hL; } } M.houleOnde();
    if (M.rafale) { M.rafale.x += M.dir.x * M.U * dt; M.rafale.z += M.dir.z * M.U * dt; if ((M.rafale.reste -= dt) < 0) M.rafale = null; }
    if (M.cellules.length < 4 && !M.fige && R() < M.p.grains / 60 * dt) M.surgir(P);
    for (const q of M.cellules) {
      q.age += dt; q.x += M.dir.x * M.U * q.v * dt; q.z += M.dir.z * M.U * q.v * dt; if (q.vise) { const l = borne(-(P.x - q.x) * M.dir.z + (P.z - q.z) * M.dir.x, -4, 4) * dt; q.x -= M.dir.z * l; q.z += M.dir.x * l; } q.i = doux(0, q.vie * .16, q.age) * (1 - doux(q.vie * .72, q.vie, q.age)); q.eclair *= Math.exp(-dt * 7);
      if (q.orage && q.i > .4 && (q.prochain -= dt) < 0) { q.prochain = 3 + R() * 9; q.eclair = 1; q.foudre = R() < .55 ? { x: (R() - .5) * q.R, z: (R() - .5) * q.R, t: M.t, g: R() * 1e4 | 0 } : null; q.gronde = { t: M.t, d: Math.hypot(q.x - P.x, q.z - P.z) }; }
    }
    M.cellules = M.cellules.filter(q => q.age < q.vie && Math.hypot(q.x - P.x, q.z - P.z) < 5500);
    const w = M.trombe; if (w) { w.age += dt; w.x += (M.dir.x * M.U * .35 + Math.sin(M.t * .1) * .6) * dt; w.z += (M.dir.z * M.U * .35 + Math.cos(M.t * .13) * .6) * dt; w.i = doux(0, 45, w.age) * (1 - doux(w.vie - 30, w.vie, w.age)); if (w.age > w.vie) M.trombe = null; }
  };
  // ---------- ce que le navigateur lit autour de lui : [texte, gravité] ----------
  const cap8 = a => ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'][Math.round(((a / DEG) % 360 + 360) % 360 / 45) % 8], ou = (P, q) => cap8(Math.atan2(q.x - P.x, -(q.z - P.z)));
  const arr = d => d < 1000 ? Math.round(d / 50) * 50 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
  M.lecture = (P, v, air) => {
    const w = M.trombe; if (w && w.i > .05) { const d = Math.hypot(w.x - P.x, w.z - P.z); if (d < 900) return [`Trombe ${ou(P, w)}, ${arr(d)} : éloigne-toi à angle droit de sa route`, d < 350 ? 2 : 1]; }
    let m = null; for (const c of M.cellules) {
      if (c.force < 4 || c.i < .15) continue; const cx = c.x - P.x, cz = c.z - P.z, d = Math.hypot(cx, cz), vx = M.dir.x * M.U * c.v - v.x, vz = M.dir.z * M.U * c.v - v.z, q = vx * vx + vz * vz + .01, T = -(cx * vx + cz * vz) / q, pres = Math.hypot(cx + vx * Math.max(T, 0), cz + vz * Math.max(T, 0)); if (d > 1900) continue;
      if (d < c.R * .9) m = ['Sous le grain : garde la voile choquée, le calme suit', 1]; else if (T <= 0) m = m || [`Grain ${ou(P, c)} : il s’éloigne`, 0]; else if (pres < c.R * 1.3) return [`Grain ${ou(P, c)}, ${arr(Math.max(0, d - c.R * 1.35))} : il vient sur toi, ${d < c.R * 3 ? 'choque l’écoute' : 'prépare-toi à choquer'}`, d < c.R * 2 ? 2 : 1]; else m = m || [`Grain ${ou(P, c)}, ${arr(d)} : il passera à côté`, 0];
    }
    if (m) return m; const cu = M.courant(P.x, P.z, {}), cv = Math.hypot(cu.x, cu.z); if (cv > .25) return ['Courant de la passe : il te pousse vers le large', 1];
    if (air.abri > .45) return ['Dans l’abri de l’île : calme et risées folles', 0]; if (air.pointe > .5) return ['Pointe de l’île : le vent s’y resserre', 1]; if (air.pluie > .25) return ['Pluie', 0];
    if (air.brise > 1.6) return [M.briseIle() > 0 ? 'Brise de mer : l’île aspire l’air du large' : 'Brise de terre : l’air frais descend de l’île', 0];
    return ['', 0];
  };
  M.choisir('alize', true); M.pas(1e-4, { x: 0, z: 0 }); return M;
}

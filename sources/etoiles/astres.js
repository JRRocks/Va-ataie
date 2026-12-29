
// Calcul du ciel : rien d'autre qu'une latitude, une longitude (degres, est et nord positifs) et un instant (ms, temps universel).
// Axes du jeu : x = est, y = haut, z = sud. Azimuts en radians, sens horaire, 0 = nord.
const Astres = (() => {
  const R = Math.PI / 180, sin = Math.sin, cos = Math.cos, J2000 = Date.UTC(2000, 0, 1, 12), tour = x => x - Math.floor(x / 360) * 360;
  const jours = ms => (ms - J2000) / 864e5;
  const vec = (a, d) => [cos(d) * cos(a), cos(d) * sin(a), sin(d)];
  const mul = (m, v) => [0, 1, 2].map(i => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]);
  const fois = (a, b) => a.map(l => [0, 1, 2].map(j => l[0] * b[0][j] + l[1] * b[1][j] + l[2] * b[2][j]));
  const oblique = T => (23.4392911 - .0130042 * T) * R;
  // Precession : l'axe de la Terre tourne lentement, le ciel de l'an 1000 n'est pas celui d'aujourd'hui (Capitaine et al. 2003).
  function precession(T) {
    const s = R / 3600, z1 = (2.650545 + T * (2306.083227 + T * (.2988499 + T * .01801828))) * s, z2 = (-2.650545 + T * (2306.077181 + T * (1.0927348 + T * .01826837))) * s, th = T * (2004.191903 + T * (-.4294934 - T * .04182264)) * s;
    const a = cos(z1), b = sin(z1), c = cos(z2), d = sin(z2), e = cos(th), f = sin(th);
    return [[a * e * c - b * d, -b * e * c - a * d, -f * c], [a * e * d + b * c, -b * e * d + a * c, -f * d], [a * f, -b * f, e]];
  }
  const sideral = (ms, lon) => { const d = jours(ms), T = d / 36525; return tour(280.46061837 + 360.98564736629 * d + .000387933 * T * T + lon) * R; };
  // Du ciel equatorial de la date vers les axes du jeu
  function versHorizon(ms, lat, lon) {
    const l = lat * R, h = sideral(ms, lon), c = cos(h), s = sin(h), a = sin(l), b = cos(l);
    return [[-s, c, 0], [b * c, b * s, a], [a * c, a * s, -b]];
  }
  const matrice = (ms, lat, lon) => fois(versHorizon(ms, lat, lon), precession(jours(ms) / 36525));   // depuis J2000
  const position = v => ({ v, haut: Math.asin(Math.max(-1, Math.min(1, v[1]))) / R, az: tour(Math.atan2(v[0], -v[2]) / R) });
  const refraction = h => h < -1.5 ? 0 : 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * R) / 60;   // l'air releve un peu les astres bas (Saemundsson)

  function soleil(ms) {
    const T = jours(ms) / 36525, L = 280.46646 + 36000.76983 * T, M = (357.52911 + 35999.05029 * T) * R, l = (L + (1.914602 - .004817 * T) * sin(M) + .019993 * sin(2 * M) + .000289 * sin(3 * M) - .00569) * R, e = oblique(T);
    return [cos(l), sin(l) * cos(e), sin(l) * sin(e)];
  }
  // Lune : principaux termes de Meeus, chapitre 47. Distance en rayons terrestres.
  const LUNE = [[0, 0, 1, 0, 6.288774, -20905], [2, 0, -1, 0, 1.274027, -3699], [2, 0, 0, 0, .658314, -2956], [0, 0, 2, 0, .213618, -570], [0, 1, 0, 0, -.185116, 49], [0, 0, 0, 2, -.114332, -3], [2, 0, -2, 0, .058793, 246], [2, -1, -1, 0, .057066, -152], [2, 0, 1, 0, .053322, -171], [2, -1, 0, 0, .045758, -205], [0, 1, -1, 0, -.040923, -130], [1, 0, 0, 0, -.03472, 109], [0, 1, 1, 0, -.030383, 105], [2, 0, 0, -2, .015327, 10], [0, 0, 1, 2, -.012528, 0], [0, 0, 1, -2, .01098, 80], [4, 0, -1, 0, .010675, -35], [0, 0, 3, 0, .010034, -23]];
  const LUNB = [[0, 0, 0, 1, 5.128122], [0, 0, 1, 1, .280602], [0, 0, 1, -1, .277693], [2, 0, 0, -1, .173237], [2, 0, -1, 1, .055413], [2, 0, -1, -1, .046271], [2, 0, 0, 1, .032573], [0, 0, 2, 1, .017198], [2, 0, 1, -1, .009266], [0, 0, 2, -1, .008822], [2, -1, 0, -1, .008216]];
  function lune(ms) {
    const T = (jours(ms) + 70 / 86400) / 36525, D = (297.8501921 + 445267.1114034 * T - .0018819 * T * T) * R, M = (357.5291092 + 35999.0502909 * T) * R, P = (134.9633964 + 477198.8675055 * T + .0087414 * T * T) * R, F = (93.272095 + 483202.0175233 * T - .0036539 * T * T) * R;
    let l = 218.3164477 + 481267.88123421 * T - .0015786 * T * T, b = 0, r = 385000.56; const a = q => q[0] * D + q[1] * M + q[2] * P + q[3] * F;
    for (const q of LUNE) { l += q[4] * sin(a(q)); r += q[5] * cos(a(q)); } for (const q of LUNB) b += q[4] * sin(a(q));
    const e = oblique(T), v = vec(l * R, b * R); return { v: [v[0], v[1] * cos(e) - v[2] * sin(e), v[1] * sin(e) + v[2] * cos(e)], r: r / 6378.137 };
  }
  // Planetes visibles a l'oeil nu : elements orbitaux moyens du JPL (1800-2050), a, e, i, L, perihelie, noeud, puis derives par siecle, magnitude type
  const PLANETES = { 'Mercure': [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, .00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081, -.4], 'Vénus': [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, .0000039, -.00004107, -.0007889, 58517.81538729, .00268329, -.27769418, -4.4], 'Mars': [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, .00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343, -1.5], 'Jupiter': [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106, -9.4], 'Saturne': [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -.0012506, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794, -8.9] };
  const TERRE = [1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0, .00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0];
  function helio(q, T) {
    const a = q[0] + q[6] * T, e = q[1] + q[7] * T, i = (q[2] + q[8] * T) * R, w = (q[4] + q[10] * T), n = (q[5] + q[11] * T) * R, M = tour(q[3] + q[9] * T - w) * R; let E = M; for (let k = 0; k < 8; k++) E -= (E - e * sin(E) - M) / (1 - e * cos(E));
    const x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sin(E), p = w * R - n, X = x * cos(p) - y * sin(p), Y = x * sin(p) + y * cos(p); return [X * cos(n) - Y * cos(i) * sin(n), X * sin(n) + Y * cos(i) * cos(n), Y * sin(i)];
  }
  function planetes(ms) {
    const T = jours(ms) / 36525, t = helio(TERRE, T), e = oblique(0), s = Math.hypot(...t);
    return Object.entries(PLANETES).map(([nom, q]) => { const p = helio(q, T), g = p.map((x, i) => x - t[i]), d = Math.hypot(...g), r = Math.hypot(...p), k = (r * r + d * d - s * s) / (2 * r * d);   // k : cosinus de l'angle de phase
      return { nom, j2000: [g[0], g[1] * cos(e) - g[2] * sin(e), g[1] * sin(e) + g[2] * cos(e)].map(x => x / d), mag: q[12] + 5 * Math.log10(r * d) - 2.5 * Math.log10(Math.max(.03, (1 + k) / 2)) }; });
  }

  const N = ETOILES.length / 7, parHip = new Map(); for (let i = 0; i < N; i++) if (ETOILES[i * 7 + 6]) parHip.set(ETOILES[i * 7 + 6], i);
  function etoileJ2000(i, ms) {                                              // avec son mouvement propre
    const k = i * 7, T = jours(ms) / 365.25, d = ETOILES[k + 1] / 1000 * R, m = R / 3600000 * T; return vec(ETOILES[k] / 1000 * R + ETOILES[k + 4] * m / Math.max(.02, cos(d)), d + ETOILES[k + 5] * m);
  }
  const etoile = (hip, ms, lat, lon) => position(mul(matrice(ms, lat, lon), etoileJ2000(parHip.get(hip), ms)));
  // Soleil, Lune (vue de la surface) et planetes au-dessus d'un lieu
  function mobiles(ms, lat, lon) {
    const H = versHorizon(ms, lat, lon), M = matrice(ms, lat, lon), so = mul(H, soleil(ms)), l = lune(ms), a = mul(H, l.v), w = [a[0] * l.r, a[1] * l.r - 1, a[2] * l.r], d = Math.hypot(...w), lu = w.map(x => x / d);
    return { soleil: position(so), lune: { ...position(lu), centre: position(a), part: (1 - (so[0] * a[0] + so[1] * a[1] + so[2] * a[2])) / 2 }, planetes: planetes(ms).map(p => ({ nom: p.nom, mag: p.mag, ...position(mul(M, p.j2000)) })) };
  }
  // Lever et coucher (hauteur 0, sans refraction) dans les 24 h qui suivent : instants et azimuts. null si l'astre ne coupe pas l'horizon.
  function passages(hip, ms, lat, lon) {
    const f = t => etoile(hip, t, lat, lon), r = { lever: null, coucher: null }; let a = f(ms); for (let k = 1; k <= 144; k++) { const t1 = ms + k * 6e5, b = f(t1); if ((a.haut < 0) !== (b.haut < 0)) { let x = t1 - 6e5, y = t1; for (let i = 0; i < 20; i++) { const m = (x + y) / 2; (f(m).haut < 0) === (a.haut < 0) ? x = m : y = m; } r[a.haut < 0 ? 'lever' : 'coucher'] ??= { t: x, az: f(x).az }; } a = b; }
    return r;
  }
  return { N, parHip, etoileJ2000, etoile, mobiles, passages, matrice, mul, position, refraction, jours };
})();

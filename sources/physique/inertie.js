
// Poids et inertie des trois pirogues, et poussée des vagues. Aucun affichage. Sources et calculs : docs/poids.md.
// masse : kg, équipage compris. eauAv, eauCote : kg d'eau entraînée en avançant, en glissant de côté.
// lacet : inertie de rotation, kg.m2, eau comprise. am0 + am1.vitesse + am2.rotation : freinage de la rotation par l'eau, N.m.s.
// traineRame : N par (m/s)2, rame à fond. demi, large : points où la pente de l'eau est mesurée, en m. long : longueur de coque.
const INERTIE = {
  camakau: { masse: 1020, eauAv: 50, eauCote: 1880, lacet: 16300, am0: 850, am1: 2800, am2: 11000, traineRame: 30, demi: 3.4, large: 1.1, long: 9.7 },
  pahi: { masse: 1345, eauAv: 70, eauCote: 2340, lacet: 21400, am0: 1100, am1: 2650, am2: 15500, traineRame: 28, demi: 3.4, large: 1.1, long: 9.45 },
  holopuni: { masse: 365, eauAv: 20, eauCote: 530, lacet: 3870, am0: 350, am1: 1200, am2: 4700, traineRame: 12, demi: 3.2, large: .9, long: 9.1 },
};
const PLAT = { pf: 0, pl: 0, dl: 0, uo: 0 };
// Pente de l'eau sous la coque (en avançant, vers tribord, et son écart entre l'avant et l'arrière) et vitesse de l'eau dans la vague.
// Même calcul que la mer affichée (mer.js), dans le repère de l'eau. Sans mer.js, l'eau est plate.
function eauSous(s, B, f) {
  if (typeof hauteurEau === 'undefined') return PLAT;
  const e = B.demi, l = B.large, h = (a, b) => hauteurEau(s.x + f[0] * a - f[1] * b, s.z + f[1] * a + f[0] * b), at = h(e, l), ab = h(e, -l), rt = h(-e, l), rb = h(-e, -l);
  const r = MER.ref, k = MER.air ? MER.air(s.x, s.z) : 1; let uo = 0;
  MER.o.forEach((o, i) => {                         // l'eau avance avec la crête et recule dans le creux
    if (o.a < 1e-3) return; const K = Math.hypot(o.kx, o.kz), c = (o.kx * f[0] + o.kz * f[1]) / K, q = K * c * e, y = i > 4 ? houleEn(o, s.x, s.z, i === 5) : k * o.a * Math.sin(o.kx * (s.x - r.x) + o.kz * (s.z - r.z) + o.ph);
    uo += y * o.w * c * (Math.abs(q) < .01 ? 1 : Math.sin(q) / q);
  });
  return { pf: (at + ab - rt - rb) / (4 * e), pl: (at + rt - ab - rb) / (4 * l), dl: (at - ab - rt + rb) / (2 * l), uo };
}
// Élan : pousse (N) contre freins (N par m/s) ; le poids glisse sur la pente. Implicite : stable quel que soit le pas de temps.
const elan = (B, u, pousse, frein, V, dt) => { const M = B.masse + B.eauAv, m = B.masse * G; return (u + (pousse - m * V.pf + frein * V.uo) / M * dt) / (1 + frein / M * dt); };
const glisse = (B, w, pousse, frein, V, bout, dt) => { const M = B.masse + B.eauCote; return (w + (pousse + bout * B.masse * G * V.pl) / M * dt) / (1 + frein / M * dt); };
// Rotation : g est la rotation (rad/s) où les efforts et l'eau finiraient par s'équilibrer. On en tire le couple, que l'inertie retarde.
function tourner(s, B, g, u, V, dt) {
  const frein = x => (B.am0 + B.am1 * Math.abs(u) + B.am2 * Math.abs(x)) * (s.chavire ? 4 : 1), c = g * frein(g) - B.masse * G * V.dl * B.long * .119;
  s.giration = (s.giration + c / B.lacet * dt) / (1 + frein(s.giration) / B.lacet * dt); s.cap = ang(s.cap + s.giration * dt);
}

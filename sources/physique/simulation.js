
// Physique du camakau (proa à shunt). Aucun affichage ici : se teste seul.
// Plan de l'eau : x = est, z = sud. Caps en radians, sens horaire, 0 = nord.
// bout : -1 = la proue est le bout dessiné à l'avant sur le plan ; +1 = l'autre bout. Le flotteur est toujours du même côté de la coque.
const RAD = Math.PI / 180, G = 9.81;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const mel = (a, b, t) => a + (b - a) * t;
const ang = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
function table(t, x) { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return mel(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; }

const P = {
  surface: 18,                                     // m2. Poids et inerties : INERTIE, dans inertie.js
  resist: 20, resistFlotteur: 7, resist0: 30,
  glisseMin: 8 * RAD, ecouteMax: 85 * RAD,         // angle de la bôme avec l'axe, bordée / choquée
  inertie: 4200, amort: 5200, kCoque: 8000, contrepoids: 205,   // contrepoids : flotteur et bras, kg.m
  equipMin: 0.15, equipMax: 1.8, equipKg: 225, dureeShunt: 11, chavire: 31 * RAD,
};
// Voile en pince de crabe : beaucoup de portance, décrochage doux.
const CZ = [[0, 0], [10, .55], [20, 1.1], [30, 1.5], [38, 1.65], [50, 1.35], [70, .7], [90, .12], [180, 0]];
const CX = [[0, .17], [10, .23], [20, .38], [30, .6], [38, .9], [50, 1.2], [70, 1.42], [90, 1.5], [180, .3]];

function nouvelEtat(o = {}) {
  return Object.assign({ x: 0, z: 0, cap: 90 * RAD, bout: -1, vx: 0, vz: 0, giration: 0, ecoute: 0, pale: .5, equip: .5, equipAuto: true,
    gite: 0, dGite: 0, tangage: 0, ventDe: 0, vent: 6, shunt: 0, chavire: false, t: 0, bome: P.ecouteMax, m: {} }, o);
}
// Points d'application vus de haut, en mètres depuis le milieu de la coque (validés sur dessin le 2026-12-25).
const PIVOT = 1, BRAS_FLOTTEUR = 2.25;             // pivot en avant du milieu ; flotteur au vent
// Centre de la voile selon l'angle de bôme : [angle, m sous le vent, m en avant, hauteur sur l'eau]. Mesuré sur le modèle, puis reculé de 0,5 m vers la rame.
const CENTRE = [[8, .75, -.05, 3.55], [17, 1.16, .07, 3.55], [30, 1.66, .36, 3.61], [45, 2.12, .84, 3.79], [60, 2.38, 1.44, 4.07], [75, 2.39, 2.08, 4.4], [85, 2.26, 2.48, 4.63]];
const centreVoile = b => [1, 2, 3].map(k => table(CENTRE.map(c => [c[0], c[k]]), b / RAD));
// Flotteur : cylindre de 0,24 m sur 4,6 m, plongé de 6 cm quand la pirogue est à plat.
const FL = { r: .12, l: 4.6, repos: .06 };
const hauteurFlotteur = g => BRAS_FLOTTEUR * Math.tan(g) - FL.repos;   // dessous du flotteur au-dessus de l'eau
function flotteurDansLeau(g) {
  const d = borne(-hauteurFlotteur(g), 0, 2 * FL.r); if (!d) return { mouille: 0, poussee: 0 };
  const a = 2 * Math.acos(1 - d / FL.r); return { mouille: a / Math.PI, poussee: 1025 * G * FL.l * FL.r * FL.r / 2 * (a - Math.sin(a)) };
}
const angleBome = e => mel(P.ecouteMax, P.glisseMin, e);

// Efforts de la voile pour un vent apparent (va, beta compté depuis la proue côté flotteur) et une bôme retenue à l'angle lim.
function voile(va, beta, lim) {
  const q = .5 * 1.2 * P.surface * va * va;
  if (beta <= 0) {                                 // pris à contre : la voile plaque sur le mât et freine
    const c = q * .55; return { avant: -c * Math.cos(beta), cote: c * Math.sin(beta), alpha: 0, bome: lim, contre: true };
  }
  const bome = Math.min(lim, beta), al = (beta - bome) / RAD, cz = table(CZ, al), cx = table(CX, al);
  return { avant: q * (cz * Math.sin(beta) - cx * Math.cos(beta)), cote: q * (cz * Math.cos(beta) + cx * Math.sin(beta)), alpha: al, bome, contre: false };
}
function meilleurReglage(va, beta) {               // écoute idéale et plage où l'on garde 90 % de la poussée
  let best = -1e9, e0 = 0, f = [];
  for (let i = 0; i <= 40; i++) { const a = voile(va, beta, angleBome(i / 40)).avant; f.push(a); if (a > best) { best = a; e0 = i / 40; } }
  let a = Math.round(e0 * 40), b = a;
  while (a > 0 && f[a - 1] > .9 * best) a--; while (b < 40 && f[b + 1] > .9 * best) b++;
  return { ideal: e0, min: a / 40, max: b / 40, force: best };
}

function mesures(s) {
  const f = [Math.sin(s.cap), -Math.cos(s.cap)], am = [Math.cos(s.cap) * s.bout, Math.sin(s.cap) * s.bout];
  const u = s.vx * f[0] + s.vz * f[1], w = -(s.vx * am[0] + s.vz * am[1]);       // w : dérive sous le vent
  const wx = -Math.sin(s.ventDe) * s.vent, wz = Math.cos(s.ventDe) * s.vent;
  const ax = wx - s.vx, az = wz - s.vz, af = ax * f[0] + az * f[1], al = -(ax * am[0] + az * am[1]);
  const va = Math.hypot(af, al), beta = Math.atan2(al, -af);
  const reel = ang(s.ventDe - s.cap) * s.bout;                                    // angle du vent réel, positif si le flotteur est au vent
  return { f, am, u, w, va, beta, reel };
}

function pas(s, dt) {
  s.t += dt;
  const m = mesures(s), enShunt = s.shunt > 0;
  if (enShunt) {
    s.shunt += dt / P.dureeShunt; s.ecoute = Math.max(0, s.ecoute - dt * .8);
    if (s.shunt >= 1) { s.shunt = 0; s.bout = -s.bout; s.cap = ang(s.cap + Math.PI); s.ecoute = 0; s.vientDeShunter = true; s.pale = .5; s.bome = P.ecouteMax; return pas(s, 1e-4); }
  }
  let v = voile(m.va, m.beta, angleBome(s.ecoute));
  if (enShunt || s.chavire) { const c = 6 * m.va; v = { avant: -c * Math.cos(m.beta), cote: c * Math.sin(m.beta), alpha: 0, bome: v.bome, contre: false }; }
  const c2 = Math.cos(s.gite) ** 2; v.avant *= c2; v.cote *= c2;                   // penchée, la voile perd en surface
  // bôme : suit l'écoute, avec un peu de retard
  if (!enShunt) s.bome += (v.bome - s.bome) * Math.min(1, dt * 5);

  // équipage et gîte
  // levier : la voile pousse en haut du mât, l'équipage et le flotteur font contrepoids
  const [cx, cz, ch] = centreVoile(v.bome), couple = v.cote * ch, redresse = x => (P.contrepoids + P.equipKg * x) * G, eau = flotteurDansLeau(s.gite);
  if (s.equipAuto) {
    const x = ((couple - P.kCoque * .05) / G - P.contrepoids) / P.equipKg, c = borne((x - P.equipMin) / (P.equipMax - P.equipMin), 0, 1);   // vise le flotteur à fleur d'eau
    s.equip += borne(c - s.equip, -dt * .35, dt * .6);
  }
  const mr = redresse(mel(P.equipMin, P.equipMax, s.equip)), co = Math.cos(s.gite);
  if (!s.chavire) {
    let c = couple - mr * co + eau.poussee * BRAS_FLOTTEUR - P.kCoque * Math.min(s.gite, .22) - P.amort * s.dGite;
    if (eau.mouille) c -= 9000 * s.dGite;
    s.dGite += c / P.inertie * dt; s.gite = Math.max(-.2, s.gite + s.dGite * dt);
    if (s.gite > P.chavire) { s.chavire = true; s.dGite = .5; }
  } else s.gite = Math.min(1.75, s.gite + (s.dGite = Math.min(1.1, s.dGite + dt * .7)) * dt);

  // coque
  const u = m.u, w = m.w, fr = s.chavire ? 260 : 0;
  const B = INERTIE.camakau, V = eauSous(s, B, m.f), ue = u - V.uo, barre = enShunt || s.chavire ? 0 : (s.pale - .5) * 2;   // ue : vitesse sur l'eau, qui bouge dans la vague
  const ku = 22 + Math.abs(ue) * (P.resist + P.resistFlotteur * eau.mouille + B.traineRame * barre * barre) + P.resist0 / Math.max(Math.abs(ue), .25) + fr;
  const kl = 2180 * (.36 * Math.abs(u) + Math.abs(w)) + 60 + fr;                   // implicite : la dérive est raide
  const u2 = elan(B, u, v.avant, ku, V, dt), w2 = glisse(B, w, v.cote, kl, V, s.bout, dt);
  s.vx = m.f[0] * u2 - m.am[0] * w2; s.vz = m.f[1] * u2 - m.am[1] * w2;
  s.x += s.vx * dt; s.z += s.vz * dt;

  // rame contre la coque : enfoncée, elle retient l'arrière et la proue abat ; relevée, la proue lofe. Sans vitesse, aucun effet.
  let g = 0;
  if (!s.chavire) {
    g = -s.bout * barre * borne(.085 * ue, -.2, .36);
    // voile et flotteur tournent autour du pivot : plus la voile force, plus la proue va vers le vent, plus il faut enfoncer la rame
    m.pivot = enShunt || v.contre ? 0 : cx * v.avant + (PIVOT - cz) * v.cote + BRAS_FLOTTEUR * P.resistFlotteur * eau.mouille * u * Math.abs(u);
    g += s.bout * m.pivot / 18000 * borne(u / 2, 0, 1);
    // à la dérive, le flotteur freine et se replace peu à peu au vent : la pirogue finit en travers
    const derive = borne(Math.hypot(s.vx, s.vz) / .5, 0, 1) / (1 + u * u * 1.5) * (enShunt ? 1 : 1 - .8 * s.ecoute);
    const e = ang(m.reel - 90 * RAD), k = Math.sin(e);
    g += s.bout * .13 * (Math.abs(e) > 90 * RAD ? Math.sign(e) * Math.max(Math.abs(k), .6) : k) * derive;
  }
  tourner(s, B, g, u, V, dt);
  s.m = Object.assign(m, { pente: V.pf, u: u2, w: w2, alpha: v.alpha, contre: v.contre, avant: v.avant, cote: v.cote, couple, mr, mouille: eau.mouille, hauteur: hauteurFlotteur(s.gite) });
  return s;
}
// Peut-on lancer le changement de bout ? Renvoie '' ou la raison du refus.
function refusShunt(s) {
  const a = s.m.reel / RAD;
  if (s.chavire || s.shunt) return 'non';
  if (a < 50) return 'abats';
  if (a > 135) return 'lofe';
  if (s.ecoute > .3) return 'choque';
  return '';
}

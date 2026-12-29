
// Physique du Holopuni (une coque, un balancier de chaque côté, une voile). Comme le Pahi, la proue ne change jamais de bout :
// s.bout dit de quel bord vient le vent, s.bome est positif du côté sous le vent, s.vire > 0 pendant un virement.
// Géométrie mesurée sur l'ensemble CAO v9 à 30 pieds (calculs/mesurer_holopuni.py). Poids, frottements et inerties : ordres de grandeur.
const HO = {
  surface: 9.69, mat: 1.275, recul: 1.188, h: 3.42, creux: .09, pivot: 1.1, resist: 15, resist0: 18, lat: 1240,
  bomeMin: 8 * RAD, bomeMax: 80 * RAD,
  bras: 1.94, haut: .4, resistAma: 4,              // balanciers : écart à la coque, hauteur au-dessus de l'eau coque droite. L'un touche vers 12° de gîte, l'autre est alors en l'air
  equipKg: 75, equipMin: 0, equipMax: 1.5, bascule: 1700, inertie: 900, amort: 2600, chavire: 40 * RAD, tour: 6500,
};
const AMA_KG = [[0, 0], [.05, 12], [.1, 46], [.15, 91], [.2, 140], [.25, 190], [.3, 232], [.36, 268], [.47, 298]];   // poussée selon l'enfoncement
const bomeHolo = e => mel(HO.bomeMax, HO.bomeMin, e);
const reglageHolo = (va, beta) => { let best = -1e9, e0 = 0; const f = []; for (let i = 0; i <= 40; i++) { const a = voile(va, beta, bomeHolo(i / 40)).avant; f.push(a); if (a > best) { best = a; e0 = i / 40; } } let a = Math.round(e0 * 40), b = a; while (a > 0 && f[a - 1] > .9 * best) a--; while (b < 40 && f[b + 1] > .9 * best) b++; return { ideal: e0, min: a / 40, max: b / 40, force: best }; };
const nouveauHolo = (o = {}) => nouvelEtat({ holo: true, virer: true, bome: HO.bomeMax, bome2: 0, gite: 11.6 * RAD, vire: 0, rate: 0, cote: 0, ...o });

function pasHolo(s, dt) {
  s.t += dt; const m = mesuresPahi(s), c2 = Math.cos(s.gite) ** 2, v = voile(m.va, m.beta, bomeHolo(s.ecoute)), k = HO.surface / P.surface * (s.chavire ? .1 : 1) * c2;
  v.avant *= k; v.cote *= k; s.bome += (v.bome - s.bome) * Math.min(1, dt * 3);
  const u = m.u, w = m.w, co = Math.cos(s.gite), couple = v.cote * (HO.h + .12);
  // gîte : coque étroite, instable toute droite (bascule) ; elle se pose sur un balancier, l'autre reste en l'air
  const eS = HO.bras * Math.sin(s.gite) - HO.haut * co, eV = -HO.bras * Math.sin(s.gite) - HO.haut * co, pS = table(AMA_KG, Math.max(0, eS)) * G, pV = table(AMA_KG, Math.max(0, eV)) * G;
  if (s.equipAuto) { const c = borne((couple - 500) / 1800, 0, 1); s.equip += borne(c - s.equip, -dt * .35, dt * .5); }
  s.cote += (1 - s.cote) * Math.min(1, dt * 1.1);
  const eq = HO.equipKg * G * mel(HO.equipMin, HO.equipMax, s.equip) * s.cote * co, frein = (eS > 0 ? HO.resistAma * Math.min(1.6, eS / .13) : 0) * u * Math.abs(u), freinV = (eV > 0 ? HO.resistAma * Math.min(1.6, eV / .13) : 0) * u * Math.abs(u);
  if (!s.chavire) {
    s.dGite += (couple - eq - (pS - pV) * HO.bras * co + HO.bascule * Math.sin(s.gite) - HO.amort * s.dGite) / HO.inertie * dt; s.gite += s.dGite * dt;
    if (s.gite > HO.chavire) { s.chavire = true; s.dGite = .4; }
  } else s.gite = Math.min(1.75, s.gite + (s.dGite = Math.min(1.1, s.dGite + dt * .6)) * dt);

  const B = INERTIE.holopuni, V = eauSous(s, B, m.f), ue = u - V.uo, barre = s.vire || s.chavire ? 0 : (s.pale - .5) * 2;
  const fr = s.chavire ? 160 : 0, ku = 12 + Math.abs(ue) * (HO.resist + B.traineRame * barre * barre) + (frein + freinV) / (u || 1) + HO.resist0 / Math.max(Math.abs(ue), .25) + fr, kl = HO.lat * (.36 * Math.abs(u) + Math.abs(w)) + 60 + fr;
  const u2 = elan(B, u, v.avant, ku, V, dt), w2 = glisse(B, w, v.cote, kl, V, s.bout, dt);
  s.vx = m.f[0] * u2 - m.am[0] * w2; s.vz = m.f[1] * u2 - m.am[1] * w2; s.x += s.vx * dt; s.z += s.vz * dt;

  // virage. lof > 0 : la proue va vers le vent. Le balancier sous le vent freine de son côté et réduit cet effet.
  const a = HO.mat - HO.recul * Math.cos(v.bome), d = HO.creux + HO.recul * Math.sin(v.bome), pivot = d * v.avant + (HO.pivot - a) * v.cote - HO.bras * (frein - freinV); let lof = 0;
  if (!s.chavire && s.vire) {
    s.vire += dt; s.pale += borne((s.vireBord === s.bout ? 0 : .75) - s.pale, -dt * .8, dt * .8);
    const g = borne(.075 * u, 0, .22) + .1, passe = s.vireBord !== s.bout; lof = passe ? -g : g;
    if (passe && m.reel > 52 * RAD) { s.vire = 0; s.vientDeVirer = true; s.pale = .5; }
    else if (s.vire > 22) { s.vire = 0; s.rate = 5; s.pale = .8; }
  } else if (!s.chavire) {
    lof = -barre * borne(.1 * ue, -.2, .42) * borne(m.reel / .35, 0, 1) + pivot / HO.tour * borne(u / 2, 0, 1);
    const e = m.reel - 90 * RAD, derive = borne(Math.hypot(s.vx, s.vz) / .5, 0, 1) / (1 + u * u * 1.5); lof += .1 * Math.sin(e) * derive;
  }
  s.rate = Math.max(0, s.rate - dt); tourner(s, B, s.bout * lof, u, V, dt);
  s.m = Object.assign(m, { pente: V.pf, u: u2, w: w2, alpha: v.alpha, contre: false, avant: v.avant, cote: v.cote, couple, pivot, frein, appui: pS / G, enfonce: borne(eS / .47, 0, 1), auVent: eV > 0, mouille: eS > 0 || eV > 0 ? 1 : 0, hauteur: -1 });
  return s;
}

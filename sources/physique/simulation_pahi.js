
// Physique du Pahi (pirogue double, deux mâts). Même état que le camakau, avec trois différences :
// - la proue ne change jamais de bout ; s.bout dit seulement de quel bord vient le vent (-1 bâbord, +1 tribord) ;
// - deux écoutes : s.ecoute (voile avant), s.ecoute2 (voile arrière) ;
// - s.bome, s.bome2 : positifs du côté sous le vent. s.vire > 0 pendant un virement de bord.
// Points d'application validés sur dessin le 2026-12-26 (m, milieu de coque = 0). Coefficients et poids : ordres de grandeur.
const PA = {
  voiles: [{ s: 9.84, mat: 1.585, recul: .805, h: 4.15 }, { s: 6.62, mat: -1.267, recul: .733, h: 3.34 }],
  creux: .065, pivot: 1.1, demi: 1.056, resist: 40, resist0: 30, lat: 2630,
  bomeMin: 10 * RAD, bomeMax: 52 * RAD,            // butée : haubans
  raideur: 58000, inertie: 9000, amort: 15000, equipKg: 150, equipMin: .3, equipMax: 2, chavire: 35 * RAD, tour: 14400,
};
const bomePahi = e => mel(PA.bomeMax, PA.bomeMin, e);
const reglagePahi = (va, beta) => { let best = -1e9, e0 = 0; const f = []; for (let i = 0; i <= 40; i++) { const a = voile(va, beta, bomePahi(i / 40)).avant; f.push(a); if (a > best) { best = a; e0 = i / 40; } } let a = Math.round(e0 * 40), b = a; while (a > 0 && f[a - 1] > .9 * best) a--; while (b < 40 && f[b + 1] > .9 * best) b++; return { ideal: e0, min: a / 40, max: b / 40, force: best }; };
const nouveauPahi = (o = {}) => nouvelEtat({ pahi: true, virer: true, ecoute2: o.ecoute || 0, bome2: PA.bomeMax, vire: 0, rate: 0, cote: 0, ...o });

function mesuresPahi(s) {
  let m = mesures(s);
  // le vent passe de l'autre bord : on compte les côtés dans l'autre sens. Petite marge pour ne pas hésiter vent debout ou plein vent arrière.
  if (m.beta < 0 && (m.beta > -Math.PI / 2 ? m.beta < -1 * RAD : m.beta > -172 * RAD)) {
    s.bout = -s.bout; s.gite = -s.gite; s.dGite = -s.dGite; s.bome = -s.bome; s.bome2 = -s.bome2; s.cote = -s.cote; m = mesures(s);
  }
  m.beta = Math.abs(m.beta); m.reel = Math.abs(m.reel); return m;
}

function pasPahi(s, dt) {
  s.t += dt; const m = mesuresPahi(s), ec = [s.ecoute, s.ecoute2], c2 = Math.cos(s.gite) ** 2; let avant = 0, cote = 0, couple = 0, pivot = 0; const V = [];
  PA.voiles.forEach((q, i) => {
    const v = voile(m.va, m.beta, bomePahi(ec[i])), k = q.s / P.surface * (s.chavire ? .1 : 1) * c2; v.avant *= k; v.cote *= k; V.push(v);
    const n = i ? 'bome2' : 'bome'; s[n] += (v.bome - s[n]) * Math.min(1, dt * 2.5);
    const a = q.mat - q.recul * Math.cos(v.bome), d = PA.creux + q.recul * Math.sin(v.bome);
    avant += v.avant; cote += v.cote; couple += v.cote * (q.h + .13); pivot += d * v.avant + (PA.pivot - a) * v.cote;
  });
  // gîte : les deux coques portent. Au-delà d'un certain effort, la coque au vent quitte l'eau et le redressement plafonne puis baisse.
  const B = INERTIE.pahi, poids = B.masse * G, co = Math.cos(s.gite), si = Math.sin(s.gite);
  if (s.equipAuto) { const c = borne((couple - 1800) / 6000, 0, 1); s.equip += borne(c - s.equip, -dt * .3, dt * .4); }
  s.cote += (1 - s.cote) * Math.min(1, dt * .9);    // après un virement, l'équipage traverse (−1 : encore de l'ancien bord)
  const eq = PA.equipKg * G * mel(PA.equipMin, PA.equipMax, s.equip) * s.cote * co, coques = Math.sign(s.gite) * Math.min(PA.raideur * Math.abs(s.gite), poids * (PA.demi * co - .9 * Math.abs(si)));
  if (!s.chavire) { s.dGite += (couple - eq - coques - PA.amort * s.dGite) / PA.inertie * dt; s.gite += s.dGite * dt; if (s.gite > PA.chavire) { s.chavire = true; s.dGite = .4; } }
  else s.gite = Math.min(1.75, s.gite + (s.dGite = Math.min(1, s.dGite + dt * .6)) * dt);
  const charge = borne(coques / (poids * PA.demi), -1, 1), hauteur = 2 * PA.demi * Math.sin(s.gite) - .36;   // report de poids sur la coque sous le vent ; dessous de la coque au vent

  const u = m.u, w = m.w, fr = s.chavire ? 400 : 0, frein = u * Math.abs(u) * PA.resist, H = eauSous(s, B, m.f), ue = u - H.uo, barre = s.vire || s.chavire ? 0 : (s.pale - .5) * 2;
  const ku = 22 + Math.abs(ue) * (PA.resist + B.traineRame * barre * barre) + PA.resist0 / Math.max(Math.abs(ue), .25) + fr, kl = PA.lat * (.36 * Math.abs(u) + Math.abs(w)) + 60 + fr;
  const u2 = elan(B, u, avant, ku, H, dt), w2 = glisse(B, w, cote, kl, H, s.bout, dt);
  s.vx = m.f[0] * u2 - m.am[0] * w2; s.vz = m.f[1] * u2 - m.am[1] * w2; s.x += s.vx * dt; s.z += s.vz * dt;

  // virage. lof > 0 : la proue va vers le vent.
  let lof = 0; pivot -= PA.demi * frein * .6 * charge;   // la coque sous le vent freine davantage
  if (!s.chavire && s.vire) {                      // virement : rame relevée, élan, puis la voile avant prise à contre pousse la proue
    s.vire += dt; s.pale += borne((s.vireBord === s.bout ? 0 : .75) - s.pale, -dt * .8, dt * .8);
    const g = borne(.075 * u, 0, .2) + .09, passe = s.vireBord !== s.bout; lof = passe ? -g : g;
    if (passe && m.reel > 52 * RAD) { s.vire = 0; s.vientDeVirer = true; s.pale = .5; }
    else if (s.vire > 22) { s.vire = 0; s.rate = 5; s.pale = .8; }
  } else if (!s.chavire) {
    // la prise de la rame s'annule vent debout, là où l'eau n'appuie plus de côté
    lof = -barre * borne(.08 * ue, -.2, .34) * borne(m.reel / .35, 0, 1) + pivot / PA.tour * borne(u / 2, 0, 1);
    const e = m.reel - 90 * RAD, derive = borne(Math.hypot(s.vx, s.vz) / .5, 0, 1) / (1 + u * u * 1.5); lof += .1 * Math.sin(e) * derive;
  }
  s.rate = Math.max(0, s.rate - dt); tourner(s, B, s.bout * lof, u, H, dt);
  s.m = Object.assign(m, { pente: H.pf, u: u2, w: w2, alpha: V[0].alpha, alpha2: V[1].alpha, contre: false, avant, cote, couple, pivot, charge, mouille: 1, hauteur });
  return s;
}
// Peut-on virer de bord ? Renvoie '' ou la raison du refus.
const refusVire = s => s.chavire || s.vire ? 'non' : s.m.u * 1.944 < 1.8 ? 'vitesse' : s.m.reel > 100 * RAD ? 'lofeV' : '';
const lancerVire = s => { s.vire = 1e-6; s.vireBord = s.bout; };

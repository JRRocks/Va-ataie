// Compare la physique JavaScript et la physique Rust : node rust/comparer.js [reference]
// Chaque version mène sa propre pirogue, avec le même barreur ; l'écart se cumule donc sur toute la traversée.
// Les trois pirogues sont comparées en même temps, chacune dans son processus.
// Avec « reference » : écrit aussi rust/tests/reference.csv, lu par cargo test.
const ARG = process.argv[2], SEULE = /^[012]$/.test(ARG) ? +ARG : null;
if (SEULE === null) { const { spawn } = require('child_process'); for (const b of [0, 1, 2]) { let o = ''; const p = spawn(process.execPath, [__filename, String(b)]); p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', c => { console.log(o.trimEnd()); if (c) process.exitCode = 1; }); } }
const fs = require('fs'), path = require('path'), R0 = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(R0, 'sources', f), 'utf8');
const code = ['physique/inertie.js', 'physique/simulation.js', 'physique/simulation_pahi.js', 'physique/simulation_holopuni.js', 'meteo/vagues.js', 'physique/physique_wasm.js', 'physique/rust.js'].map(lire).join('\n');
const J = new Function('THREE', code + ';return {RAD,ang,borne,doux,MER,VAGUES,INERTIE,P,PHYSIQUE,nouvelEtat,nouveauPahi,nouveauHolo,pas,pasPahi,pasHolo,meilleurReglage,reglagePahi,reglageHolo,hauteurEau,lancerVire,angleBome,bomePahi,bomeHolo}')({ Vector4: class { }, Vector2: class { } });
const { RAD, MER, borne, PHYSIQUE: H } = J;
if (H.moteur !== 'rust') throw Error('module Rust non chargé');
const BAT = [['camakau', J.nouvelEtat, J.pas, H.pas, J.meilleurReglage, H.meilleurReglage, J.angleBome], ['pahi', J.nouveauPahi, J.pasPahi, H.pasPahi, J.reglagePahi, H.reglagePahi, J.bomePahi], ['holopuni', J.nouveauHolo, J.pasHolo, H.pasHolo, J.reglageHolo, H.reglageHolo, J.bomeHolo]];

// air de la météo : grille lue en douceur, comme ciel.lireAir (valeurs arrondies à 1/255, mailles de 40 m)
const grille = Array.from({ length: 4096 }, (_, i) => Math.round((.45 + .35 * Math.sin(i * 12.9898) * Math.sin(i * .37)) * 255) / 255), mel = (a, b, t) => a + (b - a) * t;
const airGrille = (x, z) => { const u = x / 40 + 32, v = z / 40 + 32, i = Math.floor(u), j = Math.floor(v), c = (a, b) => grille[(b & 63) * 64 + (a & 63)]; return mel(mel(c(i, j), c(i + 1, j), u - i), mel(c(i, j + 1), c(i + 1, j + 1), u - i), v - j) * 2; };
const MERS = {
  plate() { MER.o.forEach(o => o.a = 0); MER.iles = []; MER.air = null; },
  lagon() { MER.lagon(); },
  large(U) { const k = borne(.8 + U * .62, 1, 6.3); J.VAGUES.forEach((v, i) => Object.assign(MER.o[i], { kx: v[1], kz: v[2], w: v[3], a: i === 4 ? .34 * J.doux(6.5, 12, U) : v[0] * k })); MER.iles = []; MER.air = airGrille; Object.assign(MER.o[5], { kx: -.045, kz: .06, w: .86, a: .8 }); Object.assign(MER.o[6], { kx: .08, kz: .03, w: .92, a: .35 }); },
  iles(U) { MERS.large(U); MER.iles = [{ x: 260, z: 120, r: 150, w: 1 }, { x: -400, z: 300, r: 220, w: .35 }, { x: 100, z: -600, r: 180, w: 1 }]; },
};
const poserMer = (nom, U) => { MER.lagon(); MER.ref.x = MER.ref.z = 0; MER.o.forEach((o, i) => o.ph = i * .9); MERS[nom](U); };
const num = v => typeof v === 'boolean' ? +v : v;
const ecarts = (a, b, sur) => { for (const k of Object.keys(a)) if (typeof a[k] === 'number' || typeof a[k] === 'boolean') { const d = Math.abs(num(a[k]) - num(b[k])); if (!(d <= (sur[k] || 0))) sur[k] = d; } };

// Un essai : renvoie le journal des états. action : 'droit', 'manoeuvre' (shunt ou virement toutes les 40 s), 'zigzag' (rame et écoute à la main)
function mener(b, rust, { U, allure, mer, action, duree, dt, bord }, suivi) {
  const [, neuf, pjs, pr, rjs, rr, bome] = BAT[b], av = rust ? pr : pjs, regle = rust ? rr : rjs; poserMer(mer, U);
  const s = neuf({ cap: -allure * RAD * bord, bout: bord, vent: U, ecoute: .3 }); s.vx = Math.sin(s.cap) * 2; s.vz = -Math.cos(s.cap) * 2; s.bome = bome(s.ecoute); if (b) s.bome2 = bome(s.ecoute);
  av(s, 1e-4); const n = Math.round(duree / dt); let prochaine = 40, ev = 0;
  for (let i = 0; i < n; i++) {
    const t = i * dt; s.ventDe = Math.sin(t * .021) * .1; s.vent = U * (1 + .05 * Math.sin(t * .37) * Math.sin(t * .13 + 1));
    if (action === 'zigzag') { s.pale = .5 + .45 * Math.sin(t * .19); s.ecoute = .5 + .45 * Math.sin(t * .083); if (b === 1) s.ecoute2 = .5 + .4 * Math.sin(t * .061); s.equipAuto = t % 60 < 30; }
    else {
      if (!s.shunt && !s.vire) s.pale += borne(borne(.5 - 2 * (Math.abs(s.m.reel) - allure * RAD) + 1.5 * s.giration * s.bout, 0, 1) - s.pale, -dt * .6, dt * .6);
      if (!s.shunt) { const r = regle(s.m.va, Math.abs(s.m.beta)); s.ecoute += borne(r.ideal - s.ecoute, -dt * .45, dt * .45); if (b) s.ecoute2 = s.ecoute; }
      if (action === 'manoeuvre' && t > prochaine) { prochaine += 40; if (!s.chavire) { if (b) J.lancerVire(s); else { s.ecoute = 0; s.shunt = 1e-6; } } }
    }
    MER.pas(dt, s.x, s.z); av(s, dt); if (s.vientDeShunter || s.vientDeVirer) { ev++; s.vientDeShunter = s.vientDeVirer = false; } suivi(i, s, ev);
  }
  return { s, ev };
}

const cas = []; for (const mer of ['plate', 'lagon', 'large', 'iles']) for (const U of [3, 6, 9, 11, 14]) for (const [allure, action] of [[60, 'droit'], [90, 'droit'], [120, 'droit'], [175, 'droit'], [70, 'manoeuvre'], [90, 'zigzag']]) for (const bord of [1, -1]) cas.push({ mer, U, allure, action, bord, duree: 300, dt: 1 / 60 });
if (SEULE !== null) {
  const b = SEULE, sE = {}, sM = {}; let chav = 0, ev = 0, pire = [0], diff = 0;
  for (const c of cas) {
    const log = []; const A = mener(b, false, c, (i, s) => { if (i % 6 === 0) log.push({ ...s, m: { ...s.m } }); }); const e = {};
    const B = mener(b, true, c, (i, s) => { if (i % 6 === 0) { const a = log[i / 6]; ecarts(a, s, e); ecarts(a.m, s.m, sM); if (Object.keys(a.m).sort().join() !== Object.keys(s.m).sort().join()) throw Error('champs de m différents : ' + Object.keys(a.m) + ' / ' + Object.keys(s.m)); } });
    for (const k in e) if (!(e[k] <= (sE[k] || 0))) sE[k] = e[k]; const d = Math.max(e.x, e.z); if (!(d <= pire[0])) pire = [d, JSON.stringify(c)];
    chav += A.s.chavire; ev += A.ev; diff += A.s.chavire !== B.s.chavire || A.ev !== B.ev;
  }
  const f = o => Object.entries(o).filter(([, v]) => !(v < 1e-15)).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => k + ' ' + v.toExponential(1)).join(', ');
  // pas à pas : à chaque pas, Rust repart exactement de l'état du JavaScript. L'écart est celui d'un seul pas, sans cumul.
  const pE = {}, pM = {}; for (const c of cas.filter((_, i) => i % 3 === 0)) { const vrai = BAT[b][2]; BAT[b][2] = (s, dt) => { const r = { ...s, m: {} }; vrai(s, dt); BAT[b][3](r, dt); ecarts(s, r, pE); ecarts(s.m, r.m, pM); return s; }; mener(b, false, c, () => { }); BAT[b][2] = vrai; }
  console.log(`${BAT[b][0]} : ${cas.length} essais de 5 min, ${chav} chavirages, ${ev} manœuvres finies, ${diff} issues différentes\n  un seul pas (${cas.filter((_, i) => i % 3 === 0).length} essais) : état ${f(pE) || 0} ; mesures ${f(pM) || 0}\n  5 min cumulées, état : ${f(sE)}\n  mesures : ${f(sM)}\n  pire position : ${pire[0].toExponential(1)} m, ${pire[1]}`);
}
// réglage de l'écoute
if (SEULE === null) {
let er = 0; for (let b = 0; b < 3; b++) for (let v = .5; v < 25; v += .7) for (let a = -3; a < 3.14; a += .05) { const p = BAT[b][4](v, a), q = BAT[b][5](v, a); for (const k in p) er = Math.max(er, Math.abs(p[k] - q[k]) / (k === 'force' ? Math.max(1, Math.abs(p[k])) : 1)); }
console.log('réglage de l’écoute : écart maximal', er.toExponential(1));
// hauteur de l'eau
poserMer('iles', 11); H.ecrireMer({ x: 0, z: 0, cap: 0 }, J.INERTIE.camakau); let eh = 0; for (let i = 0; i < 40000; i++) { const x = (i % 200 - 100) * 9.7, z = ((i / 200 | 0) - 100) * 9.7; eh = Math.max(eh, Math.abs(J.hauteurEau(x, z) - H.module.hauteur_eau(x, z, airGrille(x, z)))); }
console.log('hauteur de l’eau, 40 000 points avec îles : écart maximal', eh.toExponential(1), 'm');
}
// MER.air : cinq points (choisi) contre un seul au centre
if (SEULE !== null) { const b = SEULE; let pm = 0, um = 0; for (const U of [6, 11]) for (const allure of [90, 175]) { const c = { mer: 'large', U, allure, action: 'droit', bord: 1, duree: 300, dt: 1 / 60 }, l = []; mener(b, true, c, (i, s) => l.push([s.x, s.z, s.m.u]));
  const vrai = airGrille; let centre = [0, 0], ref = MERS.large; MERS.large = u => { ref(u); let n = 0, v = 0; MER.air = (x, z) => MER.fige ?? vrai(x, z); }; const p0 = MER.pas; MER.pas = function (dt, x, z) { this.fige = vrai(x, z); return p0.call(this, dt, x, z); };
  mener(b, true, c, (i, s) => { pm = Math.max(pm, Math.hypot(s.x - l[i][0], s.z - l[i][1])); um = Math.max(um, Math.abs(s.m.u - l[i][2])); }); MERS.large = ref; MER.pas = p0; MER.fige = null; }
  console.log(`${BAT[b][0]} : un seul point d’air au lieu de cinq, 5 min : ${pm.toFixed(3)} m, ${(um * 1.944).toFixed(4)} nœud`); }
// vitesse
if (SEULE !== null) for (const mer of ['lagon', 'iles']) { const b = SEULE, r = [2, 3].map(k => { poserMer(mer, 9); const s = BAT[b][1]({ cap: -1.5, bout: 1, vent: 6 }), f = BAT[b][k]; const N = 200000; for (let i = 0; i < 40000; i++) f(s, 1 / 60); const t = process.hrtime.bigint(); for (let i = 0; i < N; i++) f(s, 1 / 60); return Number(process.hrtime.bigint() - t) / N / 1000; }); console.log(`durée d’un pas, ${mer}, ${BAT[b][0]} : JavaScript ${r[0].toFixed(2)} µs, Rust ${r[1].toFixed(2)} µs`); }

if (ARG === 'reference') {   // commandes fixées d'avance, mer avec îles, clapot constant : rejouable par cargo test
  const L = ['# Produit par rust/comparer.js reference (JavaScript d’origine). bateau,vent,allure,t,x,z,cap,vx,vz,giration,gite,equip,pale,bome,chavire,bout'];
  for (let b = 0; b < 3; b++) for (const U of [5, 9, 14]) for (const allure of [70, 170]) {
    poserMer('iles', U); MER.air = () => .8; const s = BAT[b][1]({ cap: -allure * RAD, bout: 1, vent: U, ecoute: .3 });
    for (let i = 0; i < 7200; i++) { const t = i / 60; if (!s.shunt && !s.vire) { s.pale = .55 + .3 * Math.sin(t * .19); s.ecoute = .4 + .3 * Math.sin(t * .083); s.ecoute2 = s.ecoute; } if (i === 2400 && !s.chavire) { if (b) J.lancerVire(s); else { s.ecoute = 0; s.shunt = 1e-6; } } MER.pas(1 / 60, s.x, s.z); BAT[b][2](s, 1 / 60); if ((i + 1) % 600 === 0) L.push([b, U, allure, i + 1, s.x, s.z, s.cap, s.vx, s.vz, s.giration, s.gite, s.equip, s.pale, s.bome, +s.chavire, s.bout].join()); }
  }
  fs.writeFileSync(path.join(__dirname, 'tests/reference.csv'), L.join('\n') + '\n'); console.log('référence écrite,', L.length - 1, 'lignes');
}

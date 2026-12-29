
// Physique en Rust (rust/, WebAssembly) : mêmes fonctions, mêmes arguments et mêmes résultats que simulation*.js, un appel par pas.
// À charger après simulation*.js, vagues.js et physique_wasm.js. Si le module ne démarre pas, le JavaScript d'origine prend le relais.
// PHYSIQUE.pas, pasPahi, pasHolo(s, dt) ; meilleurReglage, reglagePahi, reglageHolo(va, beta) ; PHYSIQUE.moteur : 'rust' ou 'javascript'.
const PHYSIQUE = (() => {
  // ordre des nombres en mémoire : Etat et Mesures dans rust/src/physique.rs, Mer dans rust/src/vagues.rs
  const ETAT = ['x', 'z', 'cap', 'bout', 'vx', 'vz', 'giration', 'ecoute', 'pale', 'equip', 'equipAuto', 'gite', 'dGite', 'ventDe', 'vent', 'shunt', 'chavire', 't', 'bome', 'ecoute2', 'bome2', 'vire', 'rate', 'cote', 'vireBord'];
  const FINI = 25, M = 26, NE = 51, NM = 55, COMMUN = 19;   // COMMUN : champs que le camakau possède ; les suivants sont ceux des pirogues qui virent
  const LU = ['equipAuto', 'ventDe', 'vent', 'ecoute2', 'vireBord'];                    // jamais changés par la physique : on ne les réécrit pas
  const ECRIT = ETAT.map((k, i) => [k, i]).filter(([k]) => !LU.includes(k) && k !== 'chavire');
  let w = null, E, W, R;
  const lancer = i => {
    const x = i.exports; if (x.tailles() !== NE * 1000 + NM) throw Error('module de physique d’une autre version');
    const a = x.adresse_etat(), b = x.adresse_mer(), c = x.adresse_reglage();            // aucune allocation ensuite : la mémoire ne bouge plus
    E = new Float64Array(x.memory.buffer, a, NE); W = new Float64Array(x.memory.buffer, b, NM); R = new Float64Array(x.memory.buffer, c, 4); w = x;
  };
  try {
    const o = Uint8Array.from(atob(PHYSIQUE_WASM), c => c.charCodeAt(0));
    try { lancer(new WebAssembly.Instance(new WebAssembly.Module(o))); }
    catch (e) { WebAssembly.instantiate(o).then(r => lancer(r.instance)).catch(e => console.warn('Physique en JavaScript :', e)); }   // anciens navigateurs : pas de gros module sans attendre
  } catch (e) { console.warn('Physique en JavaScript :', e); }

  function ecrireMer(s, B) {
    const r = MER.ref; W[0] = r.x; W[1] = r.z; let k = 2;
    for (const o of MER.o) { W[k] = o.kx; W[k + 1] = o.kz; W[k + 2] = o.w; W[k + 3] = o.a; W[k + 4] = o.ph; k += 5; }
    const n = W[37] = Math.min(3, MER.iles.length); for (let i = 0; i < n; i++) { const I = MER.iles[i]; k = 38 + i * 4; W[k] = I.x; W[k + 1] = I.z; W[k + 2] = I.r; W[k + 3] = I.w; }
    if (!MER.air) { W.fill(1, 50, 55); return; }
    const f = Math.sin(s.cap), g = -Math.cos(s.cap), e = B.demi, l = B.large, air = (a, b) => MER.air(s.x + f * a - g * b, s.z + g * a + f * b);   // hauteur du clapot : lue aux cinq points utiles
    W[50] = air(e, l); W[51] = air(e, -l); W[52] = air(-e, l); W[53] = air(-e, -l); W[54] = MER.air(s.x, s.z);
  }
  function avancer(b, s, dt) {
    const n = b ? 25 : COMMUN; ecrireMer(s, b ? b > 1 ? INERTIE.holopuni : INERTIE.pahi : INERTIE.camakau);
    for (let i = 0; i < n; i++) E[i] = s[ETAT[i]]; E[FINI] = 0; w.avancer(b, dt);
    for (const [k, i] of ECRIT) if (i < n) s[k] = E[i]; if (E[16]) s.chavire = true; if (E[FINI]) s[b ? 'vientDeVirer' : 'vientDeShunter'] = true;
    const q = i => E[M + i], m = s.m = { f: [q(0), q(1)], am: [q(2), q(3)], u: q(4), w: q(5), va: q(6), beta: q(7), reel: q(8), pente: q(9), alpha: q(10), contre: !!q(12), avant: q(13), cote: q(14), couple: q(15), mouille: q(17), hauteur: q(18), pivot: q(19) };
    if (!b) { m.mr = q(16); if (s.chavire) delete m.pivot; } else if (b === 1) { m.alpha2 = q(11); m.charge = q(20); } else { m.frein = q(21); m.appui = q(22); m.enfonce = q(23); m.auVent = !!q(24); }
    return s;
  }
  const regler = (b, va, beta) => { w.regler(b, va, beta); return { ideal: R[0], min: R[1], max: R[2], force: R[3] }; };
  return {
    get moteur() { return w ? 'rust' : 'javascript'; }, get module() { return w; }, ecrireMer,
    pas: (s, dt) => w ? avancer(0, s, dt) : pas(s, dt), pasPahi: (s, dt) => w ? avancer(1, s, dt) : pasPahi(s, dt), pasHolo: (s, dt) => w ? avancer(2, s, dt) : pasHolo(s, dt),
    meilleurReglage: (a, b) => w ? regler(0, a, b) : meilleurReglage(a, b), reglagePahi: (a, b) => w ? regler(1, a, b) : reglagePahi(a, b), reglageHolo: (a, b) => w ? regler(2, a, b) : reglageHolo(a, b),
  };
})();

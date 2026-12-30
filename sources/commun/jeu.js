
// Boucle du jeu, leçons, conseils, commandes.
{
  const VERSION = '0.17', $ = i => document.getElementById(i), ND = 1.944, leger = matchMedia('(pointer:coarse)').matches;
  const SOURCES = `<p>Côtes, récifs, villages : © les contributeurs d’<a href="https://www.openstreetmap.org/copyright" target=_blank rel=noopener>OpenStreetMap</a>, licence ODbL.</p><p>Lagons, récifs et corail : contient des données Copernicus Sentinel modifiées (2016-2026).</p><p lang=en>Relief: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</p><p lang=en>The original data used for this product have been supplied by JAXA’s ALOS World 3D. SRTM data courtesy of the U.S. Geological Survey.</p><p>Relief adapté : sommets de Tahiti et de quelques îles reconstitués. Ne pas utiliser pour naviguer.</p>`;
  const lire = (k, d) => { try { return JSON.parse(localStorage.getItem('pirogues-ensemble.' + k) ?? (k === 'depart' ? null : localStorage.getItem('pirogues-carte.' + k))) ?? d; } catch { return d; } }, garder = (k, v) => { try { localStorage.setItem('pirogues-ensemble.' + k, JSON.stringify(v)); } catch { } };
  let faites = lire('faites', []), record = lire('record', 0), aides = lire('aides', true), son = lire('son', true);

  const rendu = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: true, powerPreference: 'high-performance' });
  rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.12; rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  let finesse = Math.min(devicePixelRatio, leger ? 1.6 : 2);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .3, 9000), miroir = new THREE.PerspectiveCamera(); cam.layers.enable(1); miroir.layers.set(0);
  scene.fog = new THREE.FogExp2(0x86b4c8, .00019);
  const sol = new THREE.DirectionalLight(0xffe6c0, 3.3), amb = new THREE.HemisphereLight(0xd2e8ff, 0x6f9c92, 1.7); sol.castShadow = true; sol.shadow.mapSize.set(leger ? 1024 : 2048, leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 5, far: 60 }); sol.shadow.normalBias = .03; sol.shadow.bias = -.0006; scene.add(sol, sol.target, amb);
  const monde = creerMonde(scene, leger), camakau = creerPirogue(scene), nuit = creerNuit(scene, monde, sol, amb, leger), pahi = creerPahi(scene, camakau.outils), holopuni = creerHolopuni(scene, camakau.outils), mondeReel = creerMondeReel(scene, monde, leger); mondeReel.vue.choisir(lire('echelle', '')); let pir = camakau;
  const carteEcran = creerCarteEcran(mondeReel, { etat: () => s, enJeu: () => joue, visible: () => n >= 0 && grande, pause: oui => { joue = !oui; for (const k in touches) delete touches[k]; }, partir: () => { const ms = fiche ? 0 : O.ms; fiche = 0; prochain = { ...carteEcran.depart(), ms }; commencer(n); }, lire, garder });   // partir d'une île garde l'heure
  const ilesM = creerIlesMeteo(mondeReel), lagon = creerLagon(monde), ciel = creerCiel(scene, monde, leger, sol, amb); let meteo = null, forceLibre = 6, fiche = 0, visee = null, air = {}, grande = false;   // météo : navigation libre et Grande traversée. grande : la Polynésie complète et ses cartes ; sinon, le lagon
  const cible = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }); monde.U.refl.value = cible.texture;
  const biais = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), planEau = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .04)];

  // ---------- leçons ----------
  // Chaque étape : dit ce qu'il faut faire, et fait avancer sa jauge de 0 à 1.
  const tenir = (cond, dt, duree) => { L.j = borne(L.j + (cond ? dt : -dt * .5) / duree, 0, 1); return L.j >= 1; };
  const bienRegle = () => s.ecoute >= reg.min - .04 && s.ecoute <= reg.max + .04, reel = () => s.m.reel / RAD, pres = (q, r) => Math.hypot(q[0] - s.x, q[1] - s.z) < r;
  const LECONS = [
    { t: 'L’écoute', r: 'Faire avancer la pirogue', intro: 'La voile est attachée à deux perches, la vergue et la bôme. L’<b>écoute</b> est la corde qui retient la bôme. Lâchée, la voile bat et ne pousse pas. Tirée (« bordée »), elle prend le vent. Trop bordée, elle freine. Le barreur tient le cap pour toi.',
      init: { cap: 90 * RAD, vent: 6 }, et: [{ d: 'Borde l’écoute jusqu’à la zone verte, et atteins 5 nœuds', f: dt => tenir(s.m.u * ND > 5, dt, 2) }] },
    { t: 'La rame de gouverne', r: 'Tenir un cap et tourner', intro: 'On dirige avec une longue <b>rame</b>, en appui contre la coque à l’arrière. <b>Enfonce-la</b> : la proue s’éloigne du vent. <b>Relève-la</b> : la proue va vers le vent. Plus la voile force, plus elle tourne la proue vers le vent : <b>enfonce davantage</b> pour rester droit. À l’arrêt, la pirogue ne tourne pas.',
      init: { cap: 88 * RAD, vent: 6, ecoute: .3, vx: 2 }, b: [[118, -44], [118, -20], [232, 12], [232, 36], [345, -34], [345, -10]],
      et: [[118, -32, [0, 1]], [232, 24, [2, 3]], [345, -22, [4, 5]]].map((p, i) => ({ d: `Passe entre les bouées de la porte ${i + 1} sur 3`, c: { x: p[0], z: p[1], i: p[2] }, f: () => pres(p, 11.5) })) },
    { t: 'Les allures', r: 'Régler la voile selon le vent', intro: 'Plus on va vers le vent, plus on borde. Plus on s’en éloigne, plus on lâche (« choque »). Dans le secteur rouge, face au vent, aucune voile ne pousse.',
      init: { cap: 90 * RAD, vent: 6, ecoute: .3, vx: 2 }, et: [
        { d: 'Remonte au près : pointe la proue juste au bord du secteur rouge, voile dans le vert', f: dt => tenir(reel() > 40 && reel() < 64 && bienRegle() && s.m.u > 1.3, dt, 6) },
        { d: 'Redescends au largue, dos au vent, et choque l’écoute', f: dt => tenir(reel() > 112 && reel() < 165 && bienRegle(), dt, 6) }] },
    { t: 'Le flotteur', r: 'Équilibrer avec l’équipage', intro: 'Le flotteur (<b>cama</b>) reste toujours <b>du côté du vent</b>. Il sert de contrepoids : le vent veut le soulever, l’équipage l’en empêche en s’asseyant dessus. <b>À fleur d’eau</b>, juste au-dessus, la pirogue va le plus vite. Plus bas, il frotte. Plus haut, la voile penche et perd de la force, puis on chavire.',
      init: { cap: 90 * RAD, vent: 8, ecoute: .2, equip: 1, equipAuto: false, vx: 2 }, et: [{ d: 'Vent frais. Déplace l’équipage pour amener le flotteur à fleur d’eau, et tiens-le là', f: dt => tenir(s.m.hauteur > -.01 && s.m.hauteur < .3, dt, 7) }] },
    { t: 'Le changement de bout', r: 'Faire demi-tour sans virer', intro: 'Une pirogue ordinaire tourne et le vent change de côté. Ici c’est interdit : le flotteur passerait sous le vent. Alors on <b>échange l’avant et l’arrière</b>. L’équipage porte le pied de la voile à l’autre bout, le mât bascule, la rame change de place, et on repart dans l’autre sens.',
      init: { cap: 70 * RAD, vent: 6, ecoute: .35, vx: 2.4, equipAuto: false, equip: .3, pale: .6 }, et: [
        { d: 'Mets-toi en travers du vent, puis lâche toute l’écoute', f: dt => tenir(reel() > 72 && reel() < 118 && s.ecoute < .1, dt, 1.2) },
        { d: 'Lance le changement de bout', f: () => shunts > 0 },
        { d: 'Borde l’écoute et repars : l’ancien arrière est devenu l’avant', f: dt => tenir(s.m.u * ND > 4 && !s.shunt, dt, 1.5) }] },
    { t: 'Remonter au vent', r: 'Atteindre un point face au vent', intro: 'La bouée est droit dans le vent. On ne peut pas y aller directement : il faut monter en <b>zigzag</b>, au près, et changer de bout à chaque angle.',
      init: { cap: 58 * RAD, vent: 6, ecoute: .5, vx: 2, ventDe: 0, equipAuto: false, equip: .3, pale: .6 }, b: [[0, -160]], et: [{ d: 'Rejoins la bouée au vent, en changeant de bout au moins une fois', c: { x: 0, z: -160 }, f: () => pres([0, -160], 13) && shunts > 0 }] },
    { t: 'Le tour du lagon', r: 'Tout ensemble, contre la montre', intro: 'Quatre bouées à toucher dans l’ordre. Le chronomètre part tout de suite. À toi de choisir la route.', chrono: true,
      init: { cap: 90 * RAD, vent: 6.5, ecoute: .3, vx: 2, equipAuto: false, equip: .4, pale: .6 }, b: [[150, -70], [190, 95], [-10, 115], [-75, -60]],
      et: [[150, -70], [190, 95], [-10, 115], [-75, -60]].map((p, i) => ({ d: `Touche la bouée ${i + 1} sur 4`, c: { x: p[0], z: p[1], i: [i] }, f: () => pres(p, 13) })) },
    { t: 'Navigation libre', r: 'Le lagon est à toi', libre: true, intro: 'Aucun objectif. Tu choisis la force du vent en haut de l’écran.', init: { cap: 90 * RAD, vent: 6, ecoute: .25, vx: 1.5, equipAuto: false, equip: .4, pale: .6 }, et: [] },
    { t: 'Pahi, navigation libre', r: 'Pirogue double de Tahiti', libre: true, pahi: true, init: { cap: 90 * RAD, vent: 6, ecoute: .35, vx: 1.5, pale: .6 }, et: [] },
    { t: 'Holopuni, navigation libre', r: 'Pirogue à deux balanciers', libre: true, holo: true, init: { cap: 90 * RAD, vent: 6, ecoute: .35, vx: 1.5, pale: .6 }, et: [] },
  ], LIBRE = 7, PAHI = 8, HOLO = 9, NUIT = 10;

  // ---------- état ----------
  let s = nouvelEtat({ cap: 90 * RAD, ecoute: .3, vx: 2.5 }), reg = { min: 0, max: 0, ideal: 0 }, n = -1, L = { e: 0, j: 0, t: 0 }, shunts = 0, joue = false, refus = '', refusT = 0, t = 0, forceVent = 6, felicite = 0;
  PHYSIQUE.pas(s, 1e-4);
  const C = { ciel: 0, az: 0, de: .19, di: 1, oa: 0, oe: 0 };
  C.az = s.cap + Math.PI - .7;

  // Les trois pirogues : leçon « navigation libre », affichage, physique, textes des commandes.
  const BATEAUX = [
    { id: 'camakau', go: LIBRE, nom: 'Camakau', dit: 'Fidji, un flotteur, une voile', vue: camakau, neuf: nouvelEtat, bome: angleBome, regle: PHYSIQUE.meilleurReglage, avance: PHYSIQUE.pas, refus: refusShunt, bouton: 'Changer de bout', eq: ['coque', 'flotteur'], aide: '↑ ↓ écoute · Espace changer', loin: 14.5, haut: 0 },
    { id: 'pahi', go: PAHI, nom: 'Pahi', dit: 'Tahiti, deux coques, deux voiles', vue: pahi, neuf: nouveauPahi, bome: bomePahi, regle: PHYSIQUE.reglagePahi, avance: PHYSIQUE.pasPahi, refus: refusVire, bouton: 'Virer de bord', eq: ['milieu', 'au vent'], aide: '↑ ↓ les deux · ← → arrière · Espace virer', loin: 17.5, haut: .9 },
    { id: 'holopuni', go: HOLO, nom: 'Holopuni', dit: 'Hawaï, deux balanciers, une voile', vue: holopuni, neuf: nouveauHolo, bome: bomeHolo, regle: PHYSIQUE.reglageHolo, avance: PHYSIQUE.pasHolo, refus: refusVire, bouton: 'Virer de bord', eq: ['milieu', 'au vent'], aide: '↑ ↓ écoute · Espace virer', loin: 15, haut: .5 },
  ];
  let bateau = BATEAUX[0]; const avance = (s, dt) => bateau.avance(s, dt), refusVirage = s => bateau.refus(s);
  function habiller(b) {                             // pirogue affichée et commandes qui vont avec
    bateau = b; pir = b.vue; for (const q of BATEAUX) q.vue.racine.visible = q === b; document.body.classList.toggle('pahi', b.id === 'pahi'); garder('bateau', b.id);
    $('shunt').textContent = b.bouton; $('eqA').textContent = b.eq[0]; $('eqB').textContent = b.eq[1]; $('aideD').textContent = b.aide;
  }
  // Même leçon « navigation libre » pour les deux modes : g = true pour la Grande traversée, false pour le lagon, absent pour garder le mode.
  function commencer(i, g) {
    if (g != null) grande = g; if (!LECONS[i].libre) grande = false; n = i; const l = LECONS[i]; if (!l.nuit) trav.quitter(); habiller(l.nuit ? bateau : BATEAUX.find(b => b.go === i) || BATEAUX[0]); s = bateau.neuf({ ...l.init }); if (l.libre) s.vent = forceVent; forceVent = s.vent; const v = l.init.vx || 0; s.vx = Math.sin(s.cap) * v; s.vz = -Math.cos(s.cap) * v; s.bome = s.bome2 = bateau.bome(s.ecoute); s.ecoute0 = s.ecoute; if (l.libre) entrerMeteo(); else { ciel.activer(false); mondeReel.activer(false); prochain = null; MER.lagon(); MER.niveau = 0; fiche = 0; } avance(s, 1e-4);
    L = { e: 0, j: 0, t: 0 }; shunts = 0; refusT = 0; felicite = 0; monde.vide(); monde.poserBouees(l.b || []); C.oa = C.oe = C.haut = C.lat = C.ciel = 0; C.az = s.cap + Math.PI; if (l.libre) { viser(); if (!fiche && O.sombre0()) { C.oe = -.17; C.ciel = .2; } }
    fermer(); joue = true; $('vents').hidden = !l.libre; $('auto').checked = s.equipAuto; $('jauge').parentElement.hidden = !!l.libre || !!l.sansJauge; titrer(); $('bMeteo').hidden = !l.libre; peindreVent(); demarrerSon(); $('vue').focus({ preventScroll: true });
  }
  const titrer = () => { const l = LECONS[n]; $('titre').textContent = !l.libre ? l.t : fiche ? PHENOMENES[fiche - 1][0] : grande ? 'Grande traversée' + (mondeReel.vue.voie ? ' · ' + mondeReel.vue.voie : '') : l.t; };
  // ---------- navigation libre et Grande traversée : météo, ciel réel ----------
  // Navigation libre : le lagon (lagon.js). Grande traversée : la carte réelle (monde_reel.js). Les phénomènes se jouent toujours autour d'une île modèle de la carte réelle, sans carte à l'écran en navigation libre.
  // Une seule horloge : nuit.O.ms (temps universel). Le Soleil, la Lune et les étoiles en sortent ; meteo.heure est l'heure du Soleil au-dessus de la pirogue.
  const O = nuit.O, P = { get x() { return mondeReel.actif ? mondeReel.G.x : s.x; }, get z() { return mondeReel.actif ? mondeReel.G.z : s.z; }, get air() { return air; } }, FICHES = [2026, 7, 27];   // fiches : 27 août 2026, pleine lune
  const aujourdhui = () => { const d = new Date(); return [d.getFullYear(), d.getMonth(), d.getDate()]; }, soleilHaut = v => { const a = O.lat * RAD; return (Math.atan2(-v[0], Math.cos(a) * v[1] + Math.sin(a) * v[2]) / RAD / 15 + 36) % 24; };
  function lireCiel() { const p = POSITION.versReel(P.x, P.z); O.lat = p.lat; O.lon = p.lon; const q = Astres.mobiles(O.ms, O.lat, O.lon); meteo.astre = q.soleil.v; meteo.lune = q.lune.v; meteo.part = q.lune.part; meteo.heure = soleilHaut(q.soleil.v); }
  function caler(h, jour) { if (jour || fiche) { const j = jour || FICHES; O.ms = Date.UTC(j[0], j[1], j[2]) + (h - O.lon / 15) * 36e5; } for (let i = 0; i < 3; i++) { lireCiel(); O.ms += ((h - meteo.heure + 36) % 24 - 12) * 36e5; } lireCiel(); }
  function mouillage(nom) {                                          // en eau libre près d'une île : à bonne distance de toutes les côtes, sous le vent si possible
    const I = mondeReel.iles.find(i => i.n === nom) || mondeReel.iles[0]; for (let d = I.r; d < I.r + 2600; d += 60) for (let k = 0; k < 16; k++) { const a = -1.2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .39, x = I.x + Math.sin(a) * d, z = I.z - Math.cos(a) * d; if (mondeReel.iles.every(J => Math.hypot(J.x - x, J.z - z) > J.r + 700 || J.c.every((v, i) => i % 2 || Math.hypot(J.x + v - x, J.z + J.c[i + 1] - z) > 620))) return { x, z }; }
    return { x: REEL.DEPART[0], z: REEL.DEPART[1] };
  }
  const LARGE = { x: 1500, z: -3300 }; let prochain = null, decX = 0, decZ = 0, ilesT = 0;   // LARGE : entre Tahiti et Tetiaroa, pour les phénomènes du grand large
  const poser = q => { if (!q) { mondeReel.activer(false); decX = decZ = 0; ciel.W.dec.value.set(0, 0); lagon.poser(ilesM); return; } mondeReel.activer(true, q.x, q.z); decX = -q.x; decZ = -q.z; ciel.W.dec.value.set(decX, decZ); ilesM.maj(mondeReel.G); };
  function entrerMeteo() {
    if (!meteo) { meteo = creerMeteo(ilesM.iles); meteo.passes = ilesM.passes; meteo.modele = ilesM.modele; meteo.caler = caler; ciel.activer(true, meteo); } else ciel.activer(true);
    Object.assign(O, { actif: true, lumiere: false }); trav.aides(); meteo.base = fiche ? 6 : forceLibre; meteo.saut.x = meteo.saut.z = 0; s.x = s.z = 0; let q = fiche ? LARGE : !grande ? DEPART_LAGON : prochain || carteEcran.depart() || { x: REEL.DEPART[0], z: REEL.DEPART[1] }; if (!fiche && !grande) { s.x = q.x; s.z = q.z; } poser(fiche || grande ? q : null);
    if (fiche) { q = mettreEnPlace(meteo, fiche, LARGE); poser(q); } else { finReglages(); meteo.cellules = []; meteo.trombe = meteo.rafale = null; if (grande && prochain?.ms) { O.ms = prochain.ms; lireCiel(); } else caler(10, aujourdhui()); }
    mondeReel.lent = !!fiche; q = { vers: null, ...q }; prochain = null; lireCiel();
    forceVent = meteo.base; visee = q; meteo.pas(1e-4, P); meteo.vent(P.x, P.z, air); air.lisse = null; s.ventDe = air.de; s.vent = air.v; let rel = q.vers == null ? 95 * RAD : ang(q.vers - s.ventDe); if (Math.abs(rel) < 62 * RAD) rel = (rel < 0 ? -1 : 1) * 85 * RAD; if (Math.abs(rel) > 160 * RAD) rel = Math.sign(rel) * 150 * RAD; if (q.caps?.length) { let m = 9; for (const c of q.caps) { const v = ang(c * RAD - s.ventDe), e = Math.abs(Math.abs(v) - 1.65); if (Math.abs(v) > 1.08 && Math.abs(v) < 2.8 && e < m) { m = e; rel = v; } } }   // départ d'une île : cap dégagé de tout récif. Vent sur le côté, face à ce qu'il y a à voir si possible
    s.cap = ang(s.ventDe + rel); s.bout = rel > 0 ? -1 : 1; const v = Math.min(1.5, s.vent * .3); s.vx = Math.sin(s.cap) * v; s.vz = -Math.cos(s.cap) * v; const m = mesures(s); s.ecoute = s.ecoute2 = bateau.regle(m.va, Math.abs(m.beta)).ideal * (1 - .6 * doux(7, 9.5, s.vent)); s.equip = borne((s.vent - 4.5) / 5, .1, 1); s.bome = s.bome2 = bateau.bome(s.ecoute); s.equipAuto = true;
    MER.ref.x = s.x; MER.ref.z = s.z; MER.niveau = 0; mer(0); s.air = air; ciel.net(P);
  }
  function mer(dt) { ciel.mer(P, dt); if (!mondeReel.actif) MER.o[5].a = meteo.houle.a * HOULE_LAGON; }   // lagon : houle amortie par le récif
  function viser() { if (visee?.vers == null) return; C.az = s.cap + Math.PI - s.bout * .3; C.lat = (cam.aspect < 1 ? .10 : .5) * (ang(s.ventDe - visee.vers) < 0 && Math.abs(ang(s.cap - visee.vers)) < 1.2 ? -1 : 1); C.oa = ang(visee.vers + Math.PI - C.az - Math.atan(C.lat)); C.oe = visee.haut ? -.155 : -.11; C.haut = visee.haut || .2; }
  const HEURES = [[5.6, 'Aube'], [9, 'Matin'], [12.5, 'Midi'], [15, 'Après-midi'], [17.6, 'Couchant'], [21, 'Nuit']], hhmm = h => Math.floor(h) + ' h ' + String(Math.floor(h % 1 * 60)).padStart(2, '0');
  function menuMeteo(ch) {
    const pil = (d, x, on) => `<button ${d} aria-pressed="${!!on}">${x}</button>`;
    if (ch != null) { const a = CHAPITRES[ch][1], b = CHAPITRES[ch + 1]?.[1] || 46; carte(`<h2>${CHAPITRES[ch][0]}</h2><ol>${PHENOMENES.slice(a - 1, b - 1).map((p, i) => `<li><button data-fiche="${a + i}"><b>${a + i}. ${p[0]}</b><span>${p[1]}</span></button></li>`).join('')}</ol><div class=rang><button data-meteo>Retour</button></div>`, 'large'); return; }
    carte(`<h2>Météo</h2><p>Il est ${hhmm(meteo.heure)}. ${meteo.auto && !fiche ? 'Le temps change tout seul.' : 'Le temps reste comme tu l’as choisi.'}</p><div class=rang><button class=fort data-reprendre>Reprendre</button>${pil('data-auto', 'Temps changeant', meteo.auto && !fiche)}${fiche ? `<button data-finir>${grande ? 'Quitter ce phénomène' : 'Revenir au lagon'}</button>` : ''}</div>
      <h3>Voir un phénomène</h3><div class=rang>${CHAPITRES.map((c, i) => `<button data-chap="${i}">${c[0]}</button>`).join('')}</div>
      <h3>Choisir le temps</h3><div class="rang pil">${Object.values(TEMPS).map(q => pil(`data-temps="${q.id}"`, q.nom, meteo.id === q.id && !fiche)).join('')}</div>
      <h3>Choisir l’heure</h3><div class="rang pil">${HEURES.map(h => pil(`data-heure="${h[0]}"`, h[1], Math.abs(meteo.heure - h[0]) < .6)).join('')}</div>
      <small>Heure du Soleil, ciel du ${new Date(O.ms - 10 * 36e5).toLocaleDateString('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })}. Distances et durées raccourcies par rapport à la réalité.</small>`, 'large');
  }
  const relancer = f => { fiche = f; commencer(bateau.go); };
  function finReglages() { meteo.fige = false; meteo.tenu = null; meteo.lent = meteo.rayons = meteo.mirage = 0; meteo.paliers = null; meteo.p.grains = TEMPS[meteo.id].grains; }
  function finFiche() { if (!fiche) return; fiche = 0; if (!grande) { const h = meteo.heure; commencer(n); caler(h, aujourdhui()); return; } finReglages(); mondeReel.lent = false; caler(meteo.heure, aujourdhui()); meteo.base = forceVent = forceLibre; peindreVent(); titrer(); }
  const carte = (h, cls) => { $('carte').className = cls || ''; $('carte').innerHTML = h; $('voile').hidden = false; joue = false; const b = $('carte').querySelector('.fort'); if (b) b.focus({ preventScroll: true }); }, fermer = () => { $('voile').hidden = true; };
  const duree = x => Math.floor(x / 60) + ' min ' + String(Math.floor(x % 60)).padStart(2, '0') + ' s';
  function presenter(i) { const l = LECONS[i]; carte(`<h2>${l.t}</h2><p>${l.intro}</p>${l.chrono && record ? `<p>Ton meilleur temps : <b>${duree(record)}</b></p>` : ''}<div class=rang><button class=fort data-go="${i}">C’est parti</button><button data-menu>Toutes les leçons</button></div>`); }
  function menu() {
    const l = LECONS[n], re = l && !s.chavire && felicite <= 0 && (l.libre || L.e < l.et.length), libre = LIBRE;
    carte(`<h1>${bateau.nom}</h1><div class=bateaux role=group aria-label="Choix de la pirogue">${BATEAUX.map(b => `<button data-go="${b.go}" data-grande="${grande ? 1 : ''}" aria-pressed="${b === bateau}"><b>${b.nom}</b><span>${b.dit}</span></button>`).join('')}</div><div class=rang><button class=fort ${re && l.libre ? 'data-reprendre>Reprendre la navigation' : `data-go="${bateau.go}">Navigation libre`}</button>${re && l.libre && grande ? `<button data-go="${bateau.go}">Navigation libre</button>` : `<button data-go="${bateau.go}" data-grande=1>Grande traversée</button>`}${re && !l.libre ? `<button data-reprendre>${l.nuit ? 'Reprendre la traversée' : 'Reprendre la leçon'}</button>` : ''}<button data-nuit>Naviguer de nuit</button></div>
      <p>${re && l.libre && grande ? 'Tu es en Grande traversée : les 109 îles de Polynésie française. Pour choisir une île, ouvre « Carte » en haut à droite pendant la navigation.' : 'Navigation libre : le lagon est à toi. Grande traversée : les 109 îles de Polynésie française, avec leur carte.'}</p>
      ${re && l.libre && grande && !fiche ? mondeReel.vue.menu() : ''}<p>Envie d’apprendre ? Sept leçons courtes avec le camakau, dans l’ordre que tu veux.</p>
      <ol>${LECONS.slice(0, libre).map((l, i) => `<li><button data-voir="${i}"><b>${l.t}</b><span>${l.r}</span><i>${faites.includes(i) ? 'réussie' : ''}</i></button></li>`).join('')}</ol><small>Version ${VERSION}</small><details class=sources><summary>Sources de la carte</summary>${SOURCES}</details>`, 'large');
  }
  function reussir() {
    const l = LECONS[n]; if (l.fin) return l.fin(); if (!faites.includes(n)) { faites.push(n); garder('faites', faites); } let x = '';
    if (l.chrono) { const nv = !record || L.t < record; if (nv) { record = L.t; garder('record', record); } x = `<p>Ton temps : <b>${duree(L.t)}</b>${nv ? ', c’est ton record.' : `. Record : ${duree(record)}.`}</p>`; }
    if (n === 5) x = `<p>Changements de bout : <b>${shunts}</b>.</p>`;
    carte(`<h2>Leçon réussie</h2>${x}<p>${['La voile pousse mieux juste avant de battre : lâche jusqu’à ce qu’elle tremble, puis reborde un peu.', 'Quand la voile force, garde la rame un peu enfoncée pour rester droit.', 'Au près on borde, au largue on choque. Si tu changes de cap, reprends l’écoute.', 'Si le flotteur monte trop, choque l’écoute d’abord : c’est plus rapide que de déplacer l’équipage.', 'C’est toute l’astuce du camakau : le vent reste du même côté, c’est la pirogue qui repart à l’envers.', 'De longs bords et peu de changements : chacun coûte une dizaine de secondes.', 'Tu sais mener un camakau.'][n]}</p>
      <div class=rang><button class=fort ${LECONS[n + 1].libre ? 'data-go' : 'data-voir'}="${n + 1}">${LECONS[n + 1].t}</button><button data-go="${n}">Recommencer</button>${LECONS[n + 1].libre ? '' : `<button data-go="${LIBRE}">Navigation libre</button>`}</div>`);
  }
  function chavire() { carte(s.holo ? `<h2>Chaviré</h2><p>Le balancier sous le vent s’est enfoncé et n’a plus porté. La prochaine fois, <b>choque l’écoute</b> dès qu’il plonge, et garde l’équipage du côté du vent.</p><div class=rang><button class=fort data-redresser>Redresser la pirogue</button><button data-menu>Menu</button></div>` : s.pahi ? `<h2>Chaviré</h2><p>Une coque a quitté l’eau et le vent a fini le travail. La prochaine fois, <b>choque les deux écoutes</b> dès que la coque au vent se soulève.</p><div class=rang><button class=fort data-redresser>Redresser la pirogue</button><button data-menu>Menu</button></div>` : `<h2>Chaviré</h2><p>Le vent a poussé plus fort que le poids posé sur le flotteur. La prochaine fois, <b>choque l’écoute</b> dès que le flotteur monte, ou envoie l’équipage vers lui.</p><div class=rang><button class=fort data-redresser>Redresser la pirogue</button><button data-menu>Leçons</button></div>`); }
  $('carte').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const q = b.dataset;
    if ('meteo' in q) menuMeteo(); else if ('chap' in q) menuMeteo(+q.chap); else if ('fiche' in q) relancer(+q.fiche); else if ('finir' in q) { finFiche(); meteo.auto = true; meteo.choisir('alize', true); ciel.net(P); fermer(); joue = true; }
    else if ('auto' in q) { finFiche(); meteo.auto = true; meteo.p.grains = TEMPS[meteo.id].grains; menuMeteo(); } else if ('temps' in q) { finFiche(); meteo.auto = false; meteo.choisir(q.temps, true); s.air = air; ciel.net(P); fermer(); joue = true; } else if ('heure' in q) { finFiche(); caler(+q.heure); ciel.net(P); fermer(); joue = true; }
    else if ('echelle' in q) { mondeReel.vue.choisir(q.echelle); garder('echelle', q.echelle); if (!q.echelle) O.rythme = 30; titrer(); menu(); } else if ('approche' in q) { const a = mondeReel.approche(+q.approche); if (a) { prochain = { ...a, ms: O.ms }; commencer(n); } }   // essai des échelles
    else if ('voir' in q) presenter(+q.voir); else if ('go' in q) { fiche = 0; commencer(+q.go, !!q.grande); } else if ('menu' in q) menu(); else if ('nuit' in q) trav.choisir(); else if ('reprendre' in q) { fermer(); joue = true; }
    else if ('redresser' in q) { Object.assign(s, { chavire: false, gite: s.holo ? .2 : 0, dGite: 0, ecoute: 0, ecoute2: 0, vx: 0, vz: 0, equip: 1, shunt: 0, vire: 0 }); fermer(); joue = true; }
  });

  // ---------- commandes ----------
  const touches = {}, tenus = {};
  const lancerShunt = () => { if (!joue) return; const r = refusVirage(s); if (r === 'non') return; if (r) { refus = r; refusT = 4; } else if (s.virer) lancerVire(s); else { s.shunt = 1e-6; shunts++; } };
  const JEU = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyQ', 'KeyE', 'KeyW', 'KeyS'];
  addEventListener('keydown', e => { if (e.target.matches?.('input[type=range]') || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') { if (joue) menu(); else if ($('carte').querySelector('[data-reprendre]')) { fermer(); joue = true; } return; } if (!joue) return; if (JEU.includes(e.code)) { e.preventDefault(); touches[e.code] = 1; if (e.code === 'Space' && !e.repeat) lancerShunt(); } if (e.code === 'KeyC' && !e.repeat) recadrer(); });
  addEventListener('keyup', e => { delete touches[e.code]; }); addEventListener('blur', () => { for (const k in touches) delete touches[k]; for (const k in tenus) delete tenus[k]; });
  $('shunt').addEventListener('click', lancerShunt);
  const piste = $('piste');
  for (const [id, k] of [['piste', 'ecoute'], ['piste2', 'ecoute2']]) { const q = $(id), f = e => { const r = q.getBoundingClientRect(); if (!s.shunt) s[k] = borne((e.clientY - r.top - 12) / (r.height - 24), 0, 1); }; q.addEventListener('pointerdown', e => { q.setPointerCapture(e.pointerId); tenus[k] = 1; f(e); }); q.addEventListener('pointermove', e => tenus[k] && f(e)); for (const x of ['pointerup', 'pointercancel']) q.addEventListener(x, () => delete tenus[k]); }
  { const q = $('pistePag'), f = e => { const r = q.getBoundingClientRect(); const v = borne((e.clientY - r.top - 12) / (r.height - 24), 0, 1); if (!s.shunt && !s.vire) s.pale = Math.abs(v - .5) < .05 ? .5 : v; }; q.addEventListener('pointerdown', e => { q.setPointerCapture(e.pointerId); tenus.pg = 1; f(e); }); q.addEventListener('pointermove', e => tenus.pg && f(e)); for (const x of ['pointerup', 'pointercancel']) q.addEventListener(x, () => delete tenus.pg); }
  $('equipage').addEventListener('input', e => { s.equip = +e.target.value; s.equipAuto = $('auto').checked = false; }); $('equipage').addEventListener('pointerup', e => e.target.blur()); $('auto').addEventListener('change', e => { s.equipAuto = e.target.checked; });
  const replier = o => { $('outils').classList.toggle('ouvert', o); $('bPlus').setAttribute('aria-expanded', $('outils').classList.contains('ouvert')); };
  $('bPlus').onclick = () => replier(); $('vue').addEventListener('pointerdown', () => replier(false)); $('bMenu').addEventListener('click', () => replier(false)); for (const b of ['bVue', 'bCarte']) $(b).addEventListener('click', () => replier(false));
  $('bMenu').onclick = menu; $('bMeteo').onclick = () => { replier(false); menuMeteo(); }; $('bVue').onclick = () => recadrer(); $('bAide').onclick = () => { aides = !aides; garder('aides', aides); etats(); }; $('bSon').onclick = () => { son = !son; garder('son', son); demarrerSon(); etats(); };
  const etats = () => { $('bAide').setAttribute('aria-pressed', aides); $('bSon').setAttribute('aria-pressed', son); }; etats();
  const peindreVent = () => $('vents').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === forceVent)); $('vents').onclick = e => { const b = e.target.closest('button'); if (b) { forceVent = +b.dataset.v; if (meteo) { meteo.base = forceLibre = forceVent; meteo.paliers = null; } peindreVent(); } };
  const recadrer = () => { C.oa = C.oe = C.haut = C.lat = C.ciel = 0; C.di = 1; if (trav.enCours) trav.regarder(); };
  { const p = new Map(); let ec = 0; const v = $('vue');
    v.addEventListener('pointerdown', e => { v.setPointerCapture(e.pointerId); p.set(e.pointerId, [e.clientX, e.clientY]); ec = 0; });
    v.addEventListener('pointermove', e => { const q = p.get(e.pointerId); if (!q) return; if (p.size === 1) { C.oa -= (e.clientX - q[0]) * .006; const dy = (e.clientY - q[1]) * .004; if (nuit.O.actif && (C.ciel > 0 && dy > 0 || C.oe <= -.169 && dy < 0)) C.ciel = borne(C.ciel - dy, 0, 1.45); else C.oe = borne(C.oe + dy, -.17, 1.2); } q[0] = e.clientX; q[1] = e.clientY; if (p.size === 2) { const [a, b] = [...p.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ec) C.di = borne(C.di * ec / d, .55, 3.2); ec = d; } });
    for (const x of ['pointerup', 'pointercancel']) v.addEventListener(x, e => { p.delete(e.pointerId); ec = 0; });
    v.addEventListener('wheel', e => { e.preventDefault(); C.di = borne(C.di * Math.exp(e.deltaY * .001), .55, 3.2); }, { passive: false }); v.addEventListener('dblclick', recadrer); }

  // ---------- son : vent et eau, bruit filtré ----------
  let au = null;
  function demarrerSon() {
    if (!son) { if (au) au.c.suspend(); return; } try {
      if (!au) { const c = new (window.AudioContext || webkitAudioContext)(), b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const voie = (type, f, q) => { const o = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); o.buffer = b; o.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; o.connect(k).connect(g).connect(c.destination); o.start(0, Math.random() * 2); return { g: g.gain, f: k.frequency }; }; au = { c, vent: voie('bandpass', 420, .7), eau: voie('lowpass', 700, .3), bat: voie('bandpass', 180, 1.2), pluie: voie('highpass', 2400, .3), tonnerre: voie('lowpass', 95, .6) }; }
      au.c.resume(); } catch { au = null; }
  }
  document.addEventListener('visibilitychange', () => { if (au) document.hidden ? au.c.suspend() : son && au.c.resume(); });

  // ---------- conseil du moment ----------
  function conseilPahi() {
    const m = s.m, r = reel(), bat = e => e < reg.min - .04, trop = e => e > reg.max + .04, a = s.ecoute, b = s.ecoute2;
    if (s.chavire) return ['La pirogue chavire', 2];
    if (s.vire) return [s.vireBord === s.bout ? (r > 36 ? 'Rame relevée : la proue monte vers le vent' : 'Face au vent : les voiles battent, l’élan fait le reste') : 'La proue a passé le vent : la rame s’enfonce, l’équipage change de côté', 0];
    if (s.rate > 0) return ['Virement manqué : plus assez de vitesse. Remets-toi en travers et recommence', 1];
    if (refusT > 0) return [{ vitesse: 'Pas assez de vitesse pour virer : prends de l’élan, vent sur le côté', lofeV: 'Trop dos au vent pour virer : relève la rame pour revenir vers le vent' }[refus], 1];
    if (m.hauteur > -.06) return ['La coque au vent se soulève : choque les deux écoutes, vite !', 2];
    if (r < 36) return [m.u < .6 ? 'Arrêtée face au vent : lâche les écoutes, elle va se remettre en travers' : 'Trop face au vent : enfonce la rame pour éloigner la proue', 1];
    if (s.pale > .9 && s.giration * s.bout > -.01 && r < 120) return ['La rame ne suffit plus : lâche un peu la voile arrière', 1];
    if (bat(a) && bat(b)) return ['Les deux voiles battent : borde les écoutes', 1]; if (bat(a)) return ['La voile avant bat : borde-la', 1]; if (bat(b)) return ['La voile arrière bat : borde-la', 1];
    if (trop(a) && trop(b)) return ['Voiles trop bordées, elles freinent : choque un peu', 1]; if (trop(a)) return ['Voile avant trop bordée : choque-la un peu', 1]; if (trop(b)) return ['Voile arrière trop bordée : choque-la un peu', 1];
    if (m.u > 1 && r < 75 && s.giration * s.bout > .05 && s.pale > .3 && s.pale < .8) return ['Les voiles tournent la proue vers le vent : enfonce un peu la rame', 0];
    if (r > 160) return ['Plein vent arrière : en continuant à tourner, les voiles changeront de bord', 0];
    return ['Bon réglage, les deux voiles poussent bien', 0];
  }
  function conseilHolo() {
    const m = s.m, r = reel();
    if (s.chavire) return ['La pirogue chavire', 2];
    if (s.vire) return [s.vireBord === s.bout ? (r > 36 ? 'Rame relevée : la proue monte vers le vent' : 'Face au vent : la voile bat, l’élan fait le reste') : 'La proue a passé le vent : l’équipage et la rame changent de côté', 0];
    if (s.rate > 0) return ['Virement manqué : plus assez de vitesse. Remets-toi en travers et recommence', 1];
    if (refusT > 0) return [{ vitesse: 'Pas assez de vitesse pour virer : prends de l’élan, vent sur le côté', lofeV: 'Trop dos au vent pour virer : relève la rame pour revenir vers le vent' }[refus], 1];
    if (m.enfonce > .75) return ['Le balancier sous le vent plonge : choque l’écoute, vite !', 2];
    if (r < 36) return [m.u < .6 ? 'Arrêtée face au vent : lâche l’écoute, elle va se remettre en travers' : 'Trop face au vent : enfonce la rame pour éloigner la proue', 1];
    if (m.auVent && s.gite < -.17) return ['Elle s’appuie sur le balancier au vent : ramène l’équipage au milieu ou borde, elle va basculer sur l’autre', 0];
    if (m.enfonce > .4 && s.equip < .7) return ['Le balancier sous le vent s’enfonce : envoie l’équipage au vent', 1];
    if (s.ecoute < reg.min - .04) return ['La voile bat : borde l’écoute', 1]; if (s.ecoute > reg.max + .04) return ['Voile trop bordée, elle freine : choque un peu', 1];
    if (m.u > 1 && r < 75 && s.giration * s.bout > .05 && s.pale > .3 && s.pale < .8) return ['La voile tourne la proue vers le vent : enfonce un peu la rame', 0];
    if (r > 160) return ['Plein vent arrière : en continuant à tourner, la voile changera de bord', 0];
    return [m.enfonce > 0 ? 'Bon réglage : un balancier porte, l’autre est en l’air' : 'Bon réglage, la voile pousse bien', 0];
  }
  function conseil() {
    if (s.pahi) return conseilPahi(); if (s.holo) return conseilHolo();
    const m = s.m, r = reel(), h = n === 3 || n >= 5;
    if (s.chavire) return ['La pirogue chavire', 2];
    if (s.shunt) { const p = s.shunt; return [p < .14 ? 'L’écoute est lâchée, la voile se vide' : p < .4 ? 'On porte le pied de la voile vers le milieu, le mât se redresse' : p < .62 ? 'Le mât bascule vers l’autre bout : « Tuku ! »' : p < .86 ? 'Pied de voile calé. La rame passe à l’autre bout' : 'L’arrière est devenu l’avant : prépare-toi à border', 0]; }
    if (refusT > 0) return [{ abats: 'Trop face au vent pour changer de bout : éloigne la proue du secteur rouge', lofe: 'Trop dos au vent pour changer de bout : remets-toi en travers du vent', choque: 'Lâche d’abord l’écoute, sinon la voile emporte l’équipage' }[refus], 1];
    if (m.contre) return ['Pris à contre : le vent vient du mauvais côté. Lâche l’écoute et attends, le flotteur va se replacer au vent', 2];
    if (s.gite > 19 * RAD) return ['Le flotteur monte trop : choque l’écoute, vite !', 2];
    const haut = s.m.hauteur > .3, frotte = s.m.hauteur < -.01, coince = frotte && s.equip < .03, equipage = haut ? 'Flotteur trop haut, la voile penche : écarte l’équipage vers le flotteur' : 'Le flotteur frotte l’eau : ramène l’équipage vers la coque';
    if (r < 36) return [s.m.u < .6 ? 'Arrêtée face au vent : lâche l’écoute, elle va dériver et se remettre en travers' : 'Trop face au vent : enfonce la rame pour éloigner la proue', 1];
    const c = LECONS[n]?.et[L.e]; if (n === 4 && L.e === 0) return [r <= 72 ? 'Enfonce la rame, jusqu’à avoir le vent pile sur le côté' : r >= 118 ? 'Relève la rame pour revenir un peu vers le vent' : 'Bien en travers. Lâche toute l’écoute', 0];
    if (n === 4 && L.e === 1) return ['La pirogue est prête : touche « Changer de bout »', 0];
    if (n >= 5 && c?.c && !s.shunt) { const v = -ang(Math.atan2(c.c.x - s.x, -(c.c.z - s.z)) - s.ventDe) * s.bout / RAD; if (v < -56 && v > -170) return ['La bouée est maintenant à portée de l’autre bord : change de bout', 0]; if (v < 50 && r > 68) return ['Serre le vent pour monter : relève la rame et borde', 0]; }
    if (n === 3 && s.equipAuto) return ['Décoche l’équipage automatique pour le déplacer toi-même', 1];
    if (n === 3) return [haut || frotte ? equipage : 'Flotteur à fleur d’eau : garde-le comme ça', haut ? 1 : 0];
    if (s.ecoute < reg.min - .04) return ['La voile bat : borde l’écoute', 1];
    if (s.ecoute > reg.max + .04) return ['Voile trop bordée, elle freine : choque un peu', 1];
    if (n === 2 && L.e === 0 && r >= 64) return ['Relève la rame pour aller vers le vent, et borde à mesure', 0];
    if (n === 2 && L.e === 1 && r <= 112) return ['Enfonce la rame pour t’éloigner du vent, et choque à mesure', 0];
    if (n && s.m.u > 1 && s.m.reel < 75 * RAD && s.giration * s.bout > .05 && s.pale > .3 && s.pale < .75) return ['La voile tourne la proue vers le vent : enfonce un peu la rame', 0];
    if (s.equipAuto ? haut : haut || frotte && !coince) return [equipage, haut ? 1 : 0];
    if (!frotte) return ['Flotteur à fleur d’eau : vitesse maximale', 0];
    return ['Bon réglage, la voile pousse bien', 0];
  }

  // ---------- cadran : le vent vient toujours du haut ----------
  const cd = $('cadran'), g2 = cd.getContext('2d');
  function cadranPahi(c) {
    c.strokeStyle = '#e2b787'; c.lineWidth = 2.2; for (const y of [-22, -7, 8, 23]) { c.beginPath(); c.moveTo(-12, y); c.lineTo(12, y); c.stroke(); }
    for (const x of [-11, 11]) { c.fillStyle = x * s.bout > 0 && s.m.hauteur > 0 ? '#ffe14d' : '#c98a58'; c.beginPath(); c.moveTo(x, -45); c.quadraticCurveTo(x + 5, -10, x + 3.5, 14); c.quadraticCurveTo(x + 3, 30, x, 42); c.quadraticCurveTo(x - 3, 30, x - 3.5, 14); c.quadraticCurveTo(x - 5, -10, x, -45); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -56); c.lineTo(6, -45); c.lineTo(-6, -45); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round';
    for (const [y, b, al, l] of [[-15, s.bome, s.m.alpha, 30], [13, s.bome2, s.m.alpha2, 27]]) { const ex = -s.bout * Math.sin(b) * l, ey = y + Math.cos(b) * l, k = al > 4 ? 5 : 0; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(ex / 2 - s.bout * k * Math.cos(b), (y + ey) / 2 - k * Math.sin(b), ex, ey); c.stroke(); }
  }
  function cadranHolo(c) {
    c.strokeStyle = '#e2b787'; c.lineWidth = 2.2; for (const y of [-11, 10]) { c.beginPath(); c.moveTo(-20, y); c.lineTo(20, y); c.stroke(); }
    for (const x of [-20, 20]) { c.fillStyle = (x * s.bout < 0 ? s.m.enfonce > 0 : s.m.auVent) ? '#ffe14d' : '#e2b787'; c.beginPath(); c.ellipse(x, 0, 3.2, 23, 0, 0, 7); c.fill(); }   // jaune : balancier qui porte
    c.fillStyle = '#c98a58'; c.beginPath(); c.moveTo(0, -45); c.quadraticCurveTo(6.5, -12, 5, 12); c.quadraticCurveTo(4, 30, 0, 44); c.quadraticCurveTo(-4, 30, -5, 12); c.quadraticCurveTo(-6.5, -12, 0, -45); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -54); c.lineTo(5, -43); c.lineTo(-5, -43); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round';
    const y = -13, l = 39, ex = -s.bout * Math.sin(s.bome) * l, ey = y + Math.cos(s.bome) * l, k = s.m.alpha > 4 ? 6 : 0; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(ex / 2 - s.bout * k * Math.cos(s.bome), (y + ey) / 2 - k * Math.sin(s.bome), ex, ey); c.stroke();
  }
  function cadran(ci) {
    const k = Math.min(devicePixelRatio, 2.5), W = cd.clientWidth; if (!W) return; if (cd.width !== Math.round(W * k)) cd.width = cd.height = Math.round(W * k);
    const c = g2, R = 92; c.setTransform(cd.width / 200, 0, 0, cd.width / 200, cd.width / 2, cd.width / 2); c.clearRect(-100, -100, 200, 200); const N = -Math.PI / 2;
    c.fillStyle = 'rgba(4,38,46,.78)'; c.beginPath(); c.arc(0, 0, 98, 0, 7); c.fill();
    const part = (a, b, f, r0 = 0) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, R, N + a, N + b); c.arc(0, 0, r0, N + b, N + a, true); c.fill(); };
    const co = s.bout < 0 ? 1 : -1;                                        // caps permis : à droite ou à gauche du vent
    if (s.virer) part(.7, 2 * Math.PI - .7, 'rgba(104,240,200,.24)', 52); else part(co > 0 ? .7 : -Math.PI, co > 0 ? Math.PI : -.7, 'rgba(104,240,200,.24)', 52); part(-.7, .7, 'rgba(255,82,70,.62)', 52);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -56); c.lineTo(-9, -76); c.lineTo(0, -71); c.lineTo(9, -76); c.fill(); c.font = '600 13px Outfit,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('vent', 0, -80);
    if (ci) { const a = Math.atan2(ci.x - s.x, -(ci.z - s.z)) - s.ventDe; c.save(); c.rotate(a); c.fillStyle = '#ffe14d'; c.beginPath(); c.moveTo(0, -96); c.lineTo(8, -80); c.lineTo(-8, -80); c.fill(); c.restore(); }
    c.save(); c.rotate(s.cap - s.ventDe); const am = s.bout;                // proue vers le haut
    if (s.virer) { (s.pahi ? cadranPahi : cadranHolo)(c); c.restore(); return; }
    c.strokeStyle = '#e2b787'; c.lineWidth = 2.2; for (const y of [-11, 0, 11]) { c.beginPath(); c.moveTo(0, y); c.lineTo(am * 20, y); c.stroke(); }
    c.fillStyle = s.m.mouille === 0 ? '#ffe14d' : '#e2b787'; c.beginPath(); c.ellipse(am * 20, 0, 3.6, 19, 0, 0, 7); c.fill();
    c.fillStyle = '#c98a58'; c.beginPath(); c.moveTo(0, -45); c.quadraticCurveTo(7, -12, 5, 12); c.quadraticCurveTo(4, 30, 0, 42); c.quadraticCurveTo(-4, 30, -5, 12); c.quadraticCurveTo(-7, -12, 0, -45); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -52); c.lineTo(5, -42); c.lineTo(-5, -42); c.fill();
    const q = s.shunt, b = q ? mel(s.bome, Math.PI - P.ecouteMax, borne((q - .1) / .56, 0, 1)) : s.bome, y0 = mel(-34, 34, borne((q - .14) / .5, 0, 1)); c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, y0); const ex = -am * Math.sin(b) * 60, ey = y0 + Math.cos(b) * 60, cr = s.m.alpha > 4 && !q ? 9 : 0; c.quadraticCurveTo(ex * .45 - am * cr * Math.cos(b), (y0 + ey) / 2 - cr * Math.sin(b), ex, ey); c.stroke();
    c.restore();
  }

  // ---------- image ----------
  function taille() { const w = innerWidth, h = innerHeight; rendu.setPixelRatio(finesse); rendu.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 48; cam.updateProjectionMatrix(); const k = leger ? .4 : .5; cible.setSize(Math.max(2, w * finesse * k | 0), Math.max(2, h * finesse * k | 0)); }
  addEventListener('resize', taille); taille();
  const vise = new THREE.Vector3();
  function camera(dt) {
    let but = s.cap + Math.PI - s.bout * .30, el = .2;
    if (s.shunt) { but = s.cap + s.bout * (Math.PI / 2 + .25) ; el = .24; }
    if (!joue && n < 0) { but = C.az + .5; C.az += dt * .05; } else C.az += ang(but - C.az) * (1 - Math.exp(-dt * (s.shunt ? 1.1 : 1.5)));
    C.de += (el - C.de) * Math.min(1, dt * 2); const po = cam.aspect < 1 ? 1.45 : 1, D = bateau.loin * C.di * po, a = C.az + C.oa, e = borne(C.de + C.oe, .035, 1.45);
    const ni = MER.niveau; vise.set(s.x, (cam.aspect < 1 ? 1.9 : 2.3) + bateau.haut + ni, s.z); cam.position.set(s.x + Math.sin(a) * Math.cos(e) * D, 2.7 * (1 - e * .5) + Math.sin(e) * D, s.z - Math.cos(a) * Math.cos(e) * D); cam.position.y = Math.max(.7, cam.position.y) + ni; if (ciel.actif) { cam.position.y = Math.max(cam.position.y, hauteurEau(cam.position.x, cam.position.z) + .9); vise.y += (C.haut || 0) * D; vise.x -= Math.cos(a) * (C.lat || 0) * D; vise.z -= Math.sin(a) * (C.lat || 0) * D; } if (C.ciel && O.actif) { const u = vise.sub(cam.position), l = u.length(), h = Math.min(1.5, Math.asin(u.y / l) + C.ciel), q = Math.atan2(u.x, u.z); vise.set(cam.position.x + Math.sin(q) * Math.cos(h) * l, cam.position.y + Math.sin(h) * l, cam.position.z + Math.cos(q) * Math.cos(h) * l); }   // lever les yeux
    cam.lookAt(vise); cam.updateMatrixWorld();
  }
  function dessiner() {
    const ni = MER.niveau; planEau[0].constant = .04 - ni; miroir.position.set(cam.position.x, 2 * ni - cam.position.y, cam.position.z); miroir.up.set(0, -1, 0); miroir.lookAt(vise.x, 2 * ni - vise.y, vise.z); miroir.projectionMatrix.copy(cam.projectionMatrix); miroir.projectionMatrixInverse.copy(cam.projectionMatrixInverse); miroir.updateMatrixWorld();
    monde.U.reflM.value.copy(biais).multiply(miroir.projectionMatrix).multiply(miroir.matrixWorldInverse);
    rendu.setClearColor(0, 0); monde.detail(rendu); rendu.clippingPlanes = planEau; rendu.setRenderTarget(cible); rendu.clear(); pir.lumiere(miroir.matrixWorldInverse); rendu.render(scene, miroir);
    rendu.setRenderTarget(null); rendu.clippingPlanes = []; pir.lumiere(cam.matrixWorldInverse); rendu.shadowMap.autoUpdate = false; rendu.render(scene, cam); rendu.shadowMap.autoUpdate = true;
  }

  // ---------- déroulé ----------
  let dernierDit = '', ditT = 9;
  function avancer(dt) {
    const pl = (touches.KeyS ? 1 : 0) - (touches.KeyW ? 1 : 0);
    if (tenus.pg || pl) L.main = 1;                // le joueur prend la rame : le barreur ne corrige plus
    if (n === 0 && !L.main && window.__barre == null) s.pale += borne(.5 - .5 * s.bout * borne(ang(LECONS[0].init.cap - s.cap) * 4 - s.giration * 3, -1, 1) - s.pale, -dt, dt);
    else if (window.__barre == null && LECONS[n]?.barreur?.(s, tenus.pg || pl, dt)); else if (window.__barre != null) s.pale += borne(.5 - .5 * window.__barre * s.bout - s.pale, -dt * 1.8, dt * 1.8); else if (!s.shunt && !s.vire) s.pale = borne(s.pale + pl * dt * .6, 0, 1);
    if (!s.shunt) s.ecoute = borne(s.ecoute + ((touches.ArrowDown ? 1 : 0) - (touches.ArrowUp ? 1 : 0)) * dt * .45, 0, 1);
    if (s.pahi) s.ecoute2 = borne(s.ecoute2 + ((touches.ArrowDown || touches.ArrowRight ? 1 : 0) - (touches.ArrowUp || touches.ArrowLeft ? 1 : 0)) * dt * .45, 0, 1);
    const eq = (touches.KeyE ? 1 : 0) - (touches.KeyQ ? 1 : 0); if (eq) { s.equipAuto = $('auto').checked = false; s.equip = borne(s.equip + eq * dt * .5, 0, 1); }
    const l = LECONS[n]; if (l?.libre && meteo) avancerMeteo(dt); else { s.ventDe = l?.ventDe ? l.ventDe(L.t) : l && (l.libre || l.chrono) ? Math.sin(t * .021) * .1 : 0; const f = l?.libre ? forceVent : l ? l.init.vent : 6; s.vent += (f * (1 + (n === 3 || l?.libre ? .05 : .03) * Math.sin(t * .37) * Math.sin(t * .13 + 1)) - s.vent) * Math.min(1, dt * .5); MER.pas(dt, s.x, s.z); }
    avance(s, dt); if (s.vientDeShunter) s.vientDeShunter = false;
    if (mondeReel.actif) { mondeReel.pas(s, dt); const a = s.x - P.x, b = s.z - P.z; meteo.suivre(decX - a, decZ - b); decX = a; decZ = b; ciel.W.dec.value.set(a, b); } else for (const o of monde.obstacles) { const x = s.x - o[0], z = s.z - o[1], q = Math.hypot(x, z); if (q < o[2]) { s.x = o[0] + x / q * o[2]; s.z = o[1] + z / q * o[2]; s.vx *= .9; s.vz *= .9; } }
    if (!joue || !l) return; L.t += dt; refusT -= dt;
    if (s.chavire && s.gite > 1.5) { chavire(); return; }
    if (felicite > 0) { felicite -= dt; if (felicite <= 0) reussir(); return; }
    const e = l.et[L.e]; if (e && e.f(dt)) { L.e++; L.j = 0; if (L.e >= l.et.length) felicite = 1.6; }
  }
  const crt = {};
  function avancerMeteo(dt) {
    if (joue) { meteo.pas(dt, P); if (meteo.tenu) Object.assign(meteo.p, meteo.tenu); if (fiche) meteo.p.grains = 0; if (meteo.paliers != null) { meteo.paliers += dt; meteo.base = [2.6, 4.2, 6.5, 9, 11][Math.min(4, meteo.paliers / 14 | 0)]; } }
    mer(dt); MER.pas(dt, s.x, s.z); meteo.vent(P.x, P.z, air); const k = 1 - Math.exp(-dt / .8), q = air.lisse || (air.lisse = { x: air.vx, z: air.vz }); q.x += (air.vx - q.x) * k; q.z += (air.vz - q.z) * k; s.vent = Math.max(.15, Math.hypot(q.x, q.z)); s.ventDe = Math.atan2(-q.x, q.z); if (!fiche) s.vent = Math.max(s.vent, .36 * meteo.base);   // hors fiche, il reste toujours de quoi avancer, même derrière une grande île
    s.air = air; meteo.courant(P.x, P.z, crt); s.x += crt.x * dt; s.z += crt.z * dt;
  }
  // La pirogue suit la pente de l'eau, mesurée à l'avant, à l'arrière et sur les côtés.
  const nor = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0), qPente = new THREE.Quaternion(), pente = { x: 0, z: 0, h: 0 };
  function porter(dt) {
    const e = 3.4, l = 1.7, f = s.m.f, a = (u, v) => hauteurEau(s.x + f[0] * u - f[1] * v, s.z + f[1] * u + f[0] * v), av = a(e, 0), ar = a(-e, 0), dr = a(0, l), ga = a(0, -l), h = (av + ar + dr + ga) / 4, k = 1 - Math.exp(-dt * 7), pf = (av - ar) / (2 * e), pl = (dr - ga) / (2 * l) * .55; pente.h += (h - pente.h) * (dt > .5 ? 1 : 1 - Math.exp(-dt * 14)); pente.x += (f[0] * pf - f[1] * pl - pente.x) * k; pente.z += (f[1] * pf + f[0] * pl - pente.z) * k;
    const r = pir.racine; r.position.y += pente.h - hauteurEau(s.x, s.z) * (s.virer ? .6 : .7); nor.set(-pente.x, 1, -pente.z).normalize(); r.quaternion.premultiply(qPente.setFromUnitVectors(HAUT, nor)); r.updateMatrixWorld(true); MER.niveau = pente.h;
  }
  const mettre = (id, x) => { const e = $(id); if (e.textContent !== x) e.textContent = x; };
  function afficher(dt) {
    const l = LECONS[n], e = l?.et[Math.min(L.e, l.et.length - 1)], ci = joue && e?.c ? { ...e.c } : null; document.body.classList.toggle('jeu', n >= 0);
    if (l) {
      const lu = l.libre && meteo ? meteo.lecture(P, { x: s.vx, z: s.vz }, air) : ['', 0]; $('but').dataset.n = fiche ? 0 : lu[1]; if (l.libre) mettre('chrono', meteo ? hhmm(meteo.heure) + (fiche ? '' : ' · ' + TEMPS[meteo.id].nom) : '');
      mettre('but', felicite > 0 ? 'Réussi !' : l.libre ? (mondeReel.texteSeul() ? mondeReel.texte() : fiche ? PHENOMENES[fiche - 1][1] : lu[1] || lu[0] && t % 14 < 5 ? lu[0] : grande ? mondeReel.texte() : 'Le lagon est à toi') : e.d); const T = l.et.length || 1; $('jauge').style.width = 100 * Math.min(1, (L.e + (L.e < T ? L.j : 0)) / T) + '%';
      mettre('dist', ci ? Math.round(Math.hypot(ci.x - s.x, ci.z - s.z)) + ' m' : ''); if (!l.libre) mettre('chrono', l.chrono ? duree(L.t) : l.heure?.() || '');
      const [x, niv] = conseil(); ditT += dt; if (x !== dernierDit && (ditT > 1.1 || niv === 2 || s.shunt)) { dernierDit = x; ditT = 0; $('conseil').textContent = x; $('conseil').dataset.n = niv; } $('conseil').hidden = !aides && !s.shunt && refusT <= 0 && niv < 2;
    }
    mettre('vit', Math.max(0, s.m.u * ND).toFixed(1).replace('.', ',')); mettre('ventN', Math.round(s.vent * ND) + ' nd');
    const h = piste.clientHeight - 24; $('poignee').style.transform = `translateY(${s.ecoute * h}px)`; if (s.pahi) $('poignee2').style.transform = `translateY(${s.ecoute2 * h}px)`; $('vert').style.cssText = $('vert2').style.cssText = aides && !s.shunt && !s.vire && s.m.reel > .3 && !(n === 4 && L.e < 2) ? `top:${12 + Math.max(0, reg.min - .03) * h}px;height:${Math.max(16, (Math.min(1, reg.max + .03) - Math.max(0, reg.min - .03)) * h)}px` : 'display:none';
    $('poigneePag').style.transform = `translateY(${s.pale * ($('pistePag').clientHeight - 24)}px)`;
    if (document.activeElement !== $('equipage') || s.equipAuto) $('equipage').value = s.equip; $('shunt').classList.toggle('pret', refusVirage(s) === ''); $('shunt').disabled = !!s.shunt || !!s.vire || s.chavire; cadran(ci); return ci;
  }
  let av = performance.now(), lent = 0, ims = 0, arret = false;
  function image(m) {
    requestAnimationFrame(image); if (arret) { av = m; return; } const dt = Math.min(.05, Math.max(.001, (m - av) / 1000)), brut = (m - av) / 1000; av = m; tour(dt);
    if (brut < .2 && ++ims > 60) { lent += brut > 1 / 38 ? 1 : -.7; lent = Math.max(0, lent); if (lent > 70 && finesse > .9) { finesse = Math.max(.9, finesse * .8); lent = 0; ims = 0; taille(); } }
  }
  function tour(dt) {
    t += dt; if (joue || n < 0) { if (n < 0) { s.pale = .5 - .5 * s.bout * borne(ang(Math.PI / 2 - s.cap) * 3, -1, 1); s.ecoute = reg.ideal || .3; } const k = Math.ceil(dt * 120); for (let i = 0; i < k; i++) avancer(dt / k); }
    reg = bateau.regle(s.m.va, s.m.beta); const ci = afficher(dt); MER.envoyer(); pir.maj(s, t, dt); if (ciel.actif) { porter(dt); lireCiel(); if ((ilesT -= dt) < 0) { ilesT = .5; if (mondeReel.actif) ilesM.maj(mondeReel.G); } } monde.maj(s, t, joue || n < 0 ? dt : 0, ci, aides && joue, pir.angle(s));
    mondeReel.maj(s, dt); carteEcran.maj(dt); if (ciel.actif) { ciel.maj(P, joue ? dt : 0, cam); O.voile = ciel.etat.couvert; mondeReel.vue.habiller(s, mondeReel.G, ciel, nuit, cam); if (mondeReel.actif && mondeReel.vue.nouveau) O.rythme = borne(mondeReel.k * 10, 1, 50); } sol.target.position.set(s.x, 2 + MER.niveau, s.z); sol.position.copy(sol.target.position).addScaledVector(SOLEIL, 30); camera(dt); if (window.__cam) { const [a, b] = __cam.map(q => pir.racine.localToWorld(new THREE.Vector3(...q))); cam.position.copy(a); cam.lookAt(b); cam.updateMatrixWorld(); vise.copy(b); } trav.maj(joue ? dt : 0); nuit.maj(s, joue ? dt : 0, cam, { px: finesse * innerHeight / 800 * .6 + finesse * .4, w: innerWidth * finesse, h: innerHeight * finesse }); dessiner();
    if (au) { const c = au.c.currentTime, q = joue ? 1 : .35; au.vent.g.setTargetAtTime(.012 * s.m.va * .5 * q, c, .3); au.vent.f.setTargetAtTime(260 + s.m.va * 38, c, .4); au.eau.g.setTargetAtTime(borne(Math.abs(s.m.u) * .022, .006, .13) * q, c, .3); au.pluie.g.setTargetAtTime(ciel.actif ? ciel.etat.pluie * .09 * q : 0, c, .4); if (ciel.actif) for (const k of meteo.cellules) { const f = k.gronde; if (f && !f.fait && meteo.t - f.t > f.d / 340) { f.fait = 1; const v = borne(1.5 - f.d / 2600, .12, 1.2) * q, T = au.tonnerre.g; T.cancelScheduledValues(c); T.setTargetAtTime(v, c, .06); T.setTargetAtTime(v * .35, c + .5, .3); T.setTargetAtTime(v * .6, c + 1.1, .15); T.setTargetAtTime(0, c + 1.6, .9); } } au.bat.g.setTargetAtTime((s.m.alpha < 4 && !s.chavire ? .16 * (.5 + .5 * Math.sin(t * 22)) : 0) * q, c, .03); }
  }
  O.sombre0 = () => meteo.astre[1] < -.1;
  const trav = creerTraversee({ nuit, monde, scene, C, carte, lire, garder, $, commencer, reel: mondeReel, index: NUIT, libre(nom, ms) { fiche = 0; prochain = { ...mouillage(nom), ms }; commencer(bateau.go, true); }, get s() { return s; }, get L() { return L; }, get bateau() { return bateau.id; } }); LECONS.push(trav.LECON);
  window.essai = { nuit, monde, trav, reel: mondeReel, carte: carteEcran, P, caler, lireCiel, mouillage, set arret(v) { arret = v; }, get s() { return s; }, get reg() { return reg; }, get L() { return L; }, get n() { return n; }, get shunts() { return shunts; }, C, commencer, lancerShunt, get grande() { return grande; }, get fiche() { return fiche; }, lagon, get pir() { return pir; }, tour, calcul(dt) { const k = Math.ceil(dt * 60); for (let i = 0; i < k; i++) avancer(dt / k); t += dt; reg = bateau.regle(s.m.va, s.m.beta); }, rendu, LECONS, conseil, get meteo() { return meteo; }, ciel, iles: ilesM, voir: relancer, get air() { return air; }, cam };
  commencer((BATEAUX.find(b => b.id === lire('bateau', '')) || BATEAUX[0]).go, false); for (const x of ['pointerdown', 'keydown']) addEventListener(x, demarrerSon, { once: true });   // le navigateur n'autorise le son qu'après un geste
  requestAnimationFrame(image);
}

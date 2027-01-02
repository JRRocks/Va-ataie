
// Boucle du jeu, leçons, conseils, commandes.
{
  const VERSION = '0.20', $ = i => document.getElementById(i), ND = 1.944, leger = matchMedia('(pointer:coarse)').matches;
  const SOURCES = `<p>Côtes, récifs, villages : © les contributeurs d’<a href="https://www.openstreetmap.org/copyright" target=_blank rel=noopener>OpenStreetMap</a>, licence ODbL.</p><p>Lagons, récifs et corail : contient des données Copernicus Sentinel modifiées (2016-2026).</p><p lang=en>Relief: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</p><p lang=en>The original data used for this product have been supplied by JAXA’s ALOS World 3D. SRTM data courtesy of the U.S. Geological Survey.</p><p>Relief adapté : sommets de Tahiti et de quelques îles reconstitués. Ne pas utiliser pour naviguer.</p>`;
  const lire = (k, d) => { try { return JSON.parse(localStorage.getItem('pirogues-ensemble.' + k) ?? (k === 'depart' ? null : localStorage.getItem('pirogues-carte.' + k))) ?? d; } catch { return d; } }, garder = (k, v) => { try { localStorage.setItem('pirogues-ensemble.' + k, JSON.stringify(v)); } catch { } };
  let aides = lire('aides', true), son = lire('son', true);

  const rendu = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: true, powerPreference: 'high-performance' });
  rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.12; rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  let finesse = Math.min(devicePixelRatio, leger ? 1.6 : 2);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .3, 9000), miroir = new THREE.PerspectiveCamera(); cam.layers.enable(1); miroir.layers.set(0);
  scene.fog = new THREE.FogExp2(0x86b4c8, .00019);
  const sol = new THREE.DirectionalLight(0xffe6c0, 3.3), amb = new THREE.HemisphereLight(0xd2e8ff, 0x6f9c92, 1.7); sol.castShadow = true; sol.shadow.mapSize.set(leger ? 1024 : 2048, leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 5, far: 60 }); sol.shadow.normalBias = .03; sol.shadow.bias = -.0006; scene.add(sol, sol.target, amb);
  const monde = creerMonde(scene, leger), camakau = creerPirogue(scene), nuit = creerNuit(scene, monde, sol, amb, leger), pahi = creerPahi(scene, camakau.outils), holopuni = creerHolopuni(scene, camakau.outils), mondeReel = creerMondeReel(scene, monde, leger); mondeReel.vue.choisir(lire('tailleIles', 'C')); let pir = camakau;
  const carteEcran = creerCarteEcran(mondeReel, { etat: () => s, enJeu: () => joue, visible: () => n >= 0 && grande, pause: oui => { joue = !oui; for (const k in touches) delete touches[k]; }, partir: () => { const ms = fiche ? 0 : O.ms; fiche = 0; prochain = { ...carteEcran.depart(), ms }; commencer(n); }, lire, garder, meteo: () => meteo, ilesM: () => ilesM, ciel: () => ciel, plancher: () => fiche ? .15 : .36 * meteo.base });   // partir d'une île garde l'heure
  const ilesM = creerIlesMeteo(mondeReel), lagon = creerLagon(monde), ciel = creerCiel(scene, monde, leger, sol, amb); let meteo = null, forceLibre = 6, fiche = 0, visee = null, air = {}, grande = false;   // météo : navigation libre et Grande traversée. grande : la Polynésie complète et ses cartes ; sinon, le lagon
  const cible = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }); monde.U.refl.value = cible.texture;
  const biais = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), planEau = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .04)];

  const ecran = creerAffichage($, nuit);

  // ---------- leçons ----------
  // Réussites et record, une fiche par pirogue. Le camakau garde les siennes d'avant.
  const cleLecon = (k, id) => k + (id === 'camakau' ? '' : '-' + id), faites = id => lire(cleLecon('faites', id), []), record = id => lire(cleLecon('record', id), 0);
  // mene : ce que le joueur mène, le sujet de la leçon (v voile, r rame, e équipage, b changement de bout). L'équipage fait tout le reste : commandes cachées, réglées toutes seules.
  // angle : cap tenu par l'équipage, en degrés par rapport au vent. Sans « mene », tout est au joueur.
  // Chaque étape : dit ce qu'il faut faire, et fait avancer sa jauge de 0 à 1.
  const tenir = (cond, dt, duree) => { L.j = borne(L.j + (cond ? dt : -dt * .5) / duree, 0, 1); return L.j >= 1; };
  const dansLeVert = e => e >= reg.min - .04 && e <= reg.max + .04, bienRegle = () => dansLeVert(s.ecoute) && (!s.pahi || dansLeVert(s.ecoute2)), reel = () => s.m.reel / RAD, pres = (q, r) => Math.hypot(q[0] - s.x, q[1] - s.z) < r;
  const LECONS = [
    { mene: 'v', t: 'L’écoute', r: 'Faire avancer la pirogue', intro: 'La voile est attachée à deux perches, la vergue et la bôme. L’<b>écoute</b> est la corde qui retient la bôme. Lâchée, la voile bat et ne pousse pas. Tirée (« bordée »), elle prend le vent. Trop bordée, elle freine.',
      init: { cap: 90 * RAD, vent: 6 }, et: [{ d: 'Borde l’écoute jusqu’à la zone verte, et atteins 5 nœuds', f: dt => tenir(s.m.u * ND > 5, dt, 2) }] },
    { mene: 'r', t: 'La rame de gouverne', r: 'Tenir un cap et tourner', intro: 'On dirige avec une longue <b>rame</b>, en appui contre la coque à l’arrière. <b>Enfonce-la</b> : la proue s’éloigne du vent. <b>Relève-la</b> : la proue va vers le vent. Plus la voile force, plus elle tourne la proue vers le vent : <b>enfonce davantage</b> pour rester droit. À l’arrêt, la pirogue ne tourne pas.',
      init: { cap: 88 * RAD, vent: 6, ecoute: .3, vx: 2 }, b: [[118, -44], [118, -20], [232, 12], [232, 36], [345, -34], [345, -10]],
      et: [[118, -32, [0, 1]], [232, 24, [2, 3]], [345, -22, [4, 5]]].map((p, i) => ({ d: `Passe entre les bouées de la porte ${i + 1} sur 3`, c: { x: p[0], z: p[1], i: p[2] }, f: () => pres(p, 11.5) })) },
    { mene: 'v', angle: () => L.e ? 135 : 52, t: 'Les allures', r: 'Régler la voile selon le vent', intro: 'Plus on va vers le vent, plus on borde. Plus on s’en éloigne, plus on lâche (« choque »). Dans le secteur rouge, face au vent, aucune voile ne pousse.',
      init: { cap: 90 * RAD, vent: 6, ecoute: .3, vx: 2 }, et: [
        { d: 'La pirogue remonte vers le vent : borde à mesure, voile dans le vert', f: dt => tenir(reel() > 40 && reel() < 64 && bienRegle() && s.m.u > 1.3, dt, 6) },
        { d: 'Elle s’éloigne du vent : choque à mesure, voile dans le vert', f: dt => tenir(reel() > 112 && reel() < 165 && bienRegle(), dt, 6) }] },
    { mene: 'e', t: 'Le flotteur', r: 'Équilibrer avec l’équipage', intro: 'Le flotteur (<b>cama</b>) reste toujours <b>du côté du vent</b>. Il sert de contrepoids : le vent veut le soulever, l’équipage l’en empêche en s’asseyant dessus. <b>À fleur d’eau</b>, juste au-dessus, la pirogue va le plus vite. Plus bas, il frotte. Plus haut, la voile penche et perd de la force, puis on chavire.',
      init: { cap: 90 * RAD, vent: 8, ecoute: .2, equip: 1, equipAuto: false, vx: 2 }, et: [{ d: 'Vent frais. Déplace l’équipage pour amener le flotteur à fleur d’eau, et tiens-le là', f: dt => tenir(s.m.hauteur > -.01 && s.m.hauteur < .3, dt, 7) }] },
    { mene: 'vb', angle: () => 95, t: 'Le changement de bout', r: 'Faire demi-tour sans virer', intro: 'Une pirogue ordinaire tourne et le vent change de côté. Ici c’est interdit : le flotteur passerait sous le vent. Alors on <b>échange l’avant et l’arrière</b>. L’équipage porte le pied de la voile à l’autre bout, le mât bascule, la rame change de place, et on repart dans l’autre sens.',
      init: { cap: 70 * RAD, vent: 6, ecoute: .35, vx: 2.4, equip: .3, pale: .6 }, et: [
        { d: 'Lâche toute l’écoute', f: dt => tenir(reel() > 72 && reel() < 118 && s.ecoute < .1, dt, 1.2) },
        { d: 'Lance le changement de bout', f: () => shunts > 0 },
        { d: 'Borde l’écoute et repars : l’ancien arrière est devenu l’avant', f: dt => tenir(s.m.u * ND > 4 && !s.shunt, dt, 1.5) }] },
    { mene: 'rb', t: 'Remonter au vent', r: 'Atteindre un point face au vent', intro: 'La bouée est droit dans le vent. On ne peut pas y aller directement : il faut monter en <b>zigzag</b>, au près, et changer de bout à chaque angle.',
      init: { cap: 58 * RAD, vent: 6, ecoute: .5, vx: 2, ventDe: 0, equip: .3, pale: .6 }, b: [[0, -160]], et: [{ d: 'Rejoins la bouée au vent, en changeant de bout au moins une fois', c: { x: 0, z: -160 }, f: () => pres([0, -160], 13) && shunts > 0 }] },
    { t: 'Le tour du lagon', r: 'Tout ensemble, contre la montre', intro: 'Quatre bouées à toucher dans l’ordre. Le chronomètre part tout de suite. À toi de choisir la route.', chrono: true,
      init: { cap: 90 * RAD, vent: 6.5, ecoute: .3, vx: 2, equip: .4, pale: .6 }, b: [[150, -70], [190, 95], [-10, 115], [-75, -60]],
      et: [[150, -70], [190, 95], [-10, 115], [-75, -60]].map((p, i) => ({ d: `Touche la bouée ${i + 1} sur 4`, c: { x: p[0], z: p[1], i: [i] }, f: () => pres(p, 13) })) },
    { t: 'Navigation libre', r: 'Le lagon est à toi', libre: true, intro: 'Aucun objectif. Tu choisis la force du vent en haut de l’écran.', init: { cap: 90 * RAD, vent: 6, ecoute: .25, vx: 1.5, equipAuto: false, equip: .4, pale: .6 }, et: [] },
    { t: 'Pahi, navigation libre', r: 'Pirogue double de Tahiti', libre: true, pahi: true, init: { cap: 90 * RAD, vent: 6, ecoute: .35, vx: 1.5, pale: .6 }, et: [] },
    { t: 'Holopuni, navigation libre', r: 'Pirogue à deux balanciers', libre: true, holo: true, init: { cap: 90 * RAD, vent: 6, ecoute: .35, vx: 1.5, pale: .6 }, et: [] },
  ], LIBRE = 7, PAHI = 8, HOLO = 9, NUIT = 10;
  // Ce qui change avec les deux pirogues qui virent de bord (pahi, holopuni). Le reste de la leçon est commun.
  const VIRER = { t: 'Le virement de bord', r: 'Faire passer la proue face au vent', mene: 'vb', angle: () => 65, intro: 'Cette pirogue a toujours le même avant. Pour changer de côté, la proue <b>traverse le vent</b>. Pendant ce temps, les voiles battent et ne poussent plus : seul l’<b>élan</b> fait tourner. Sans vitesse, le virement est manqué.',
    init: { cap: 65 * RAD, vent: 6, ecoute: .2, vx: 1, equip: .4, pale: .5 }, et: [
      { d: 'Prends de l’élan : règle la voile et atteins 3 nœuds', f: dt => tenir(s.m.u * ND > 3, dt, 1.5) }, { d: 'Lance le virement de bord', f: () => shunts > 0 }, { d: 'Le vent vient de l’autre côté : règle la voile et repars', f: dt => tenir(s.m.u * ND > 2.5 && !s.vire && s.bout === 1, dt, 1.5) }] };
  const ZIGZAG = { intro: 'La bouée est droit dans le vent. On ne peut pas y aller directement : il faut monter en <b>zigzag</b>, au près, et virer de bord à chaque angle.', et: LECONS[5].et.map(e => ({ ...e, d: 'Rejoins la bouée au vent, en virant de bord au moins une fois' })) };
  const VARIANTES = {
    pahi: {
      0: { t: 'Les deux écoutes', intro: 'Le pahi a deux voiles, chacune avec son <b>écoute</b>, la corde qui la retient. Lâchée, la voile bat et ne pousse pas. Tirée (« bordée »), elle prend le vent. Trop bordée, elle freine. Règle les deux.', et: [{ d: 'Borde les deux écoutes jusqu’à la zone verte, et atteins 4 nœuds', f: dt => tenir(s.m.u * ND > 4 && bienRegle(), dt, 2) }] },
      1: { intro: 'On dirige avec une longue <b>rame</b>, à l’arrière. <b>Enfonce-la</b> : la proue s’éloigne du vent. <b>Relève-la</b> : la proue va vers le vent. Le pahi est lourd : il tourne lentement, commence tôt. À l’arrêt, il ne tourne pas.' },
      3: { t: 'L’équilibre des coques', r: 'Répartir le poids de l’équipage', intro: 'Le vent appuie sur la <b>coque sous le vent</b> et soulage l’autre. L’équipage compense en se déplaçant du <b>côté du vent</b>. Quand les deux coques portent autant, la pirogue est bien à plat. Si la coque au vent se soulève vraiment, on risque de chavirer.', init: { cap: 90 * RAD, vent: 6, ecoute: .3, equip: 0, equipAuto: false, vx: 2 }, et: [{ d: 'Déplace l’équipage pour que les deux coques portent autant, et tiens-les ainsi', f: dt => tenir(s.m.u > 1 && Math.abs(s.m.charge) < .045, dt, 7) }] },
      4: { ...VIRER, et: VIRER.et.map(e => ({ ...e, d: e.d.replace('la voile', 'les voiles') })) }, 5: ZIGZAG
    },
    holopuni: {
      1: { intro: 'On dirige avec une longue <b>rame</b>, à l’arrière. <b>Enfonce-la</b> : la proue s’éloigne du vent. <b>Relève-la</b> : la proue va vers le vent. Le holopuni est léger : il tourne vite. À l’arrêt, il ne tourne pas.' },
      3: { t: 'Les deux balanciers', r: 'Équilibrer avec l’équipage', angle: () => 135, intro: 'Un seul balancier touche l’eau à la fois. Le vent enfonce celui <b>sous le vent</b>, et il freine. L’équipage le soulage en allant du <b>côté du vent</b>. S’il va trop loin, la pirogue bascule sur l’autre balancier. Entre les deux, elle va le plus vite.', init: { cap: 135 * RAD, vent: 8, ecoute: .2, equip: 0, equipAuto: false, vx: 2 }, et: [{ d: 'Déplace l’équipage pour que le balancier sous le vent touche à peine l’eau, et tiens-le là', f: dt => tenir(s.m.u > 1 && !s.m.auVent && s.m.enfonce > .01 && s.m.enfonce < .15, dt, 7) }] },
      4: VIRER, 5: ZIGZAG
    }
  };
  const LECONS_COMMUNES = LECONS.slice(0, LIBRE), leconDe = (i, id) => ({ ...LECONS_COMMUNES[i], ...VARIANTES[id]?.[i] });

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
  let bateau = BATEAUX[0], choisi = bateau;   // choisi : pirogue du prochain départ
  const avance = (s, dt) => bateau.avance(s, dt), aMoi = x => !LECONS[n]?.mene || LECONS[n].mene.includes(x), refusVirage = s => bateau.refus(s);
  function habiller(b) {                             // pirogue affichée et commandes qui vont avec
    bateau = b; pir = b.vue; for (const q of BATEAUX) q.vue.racine.visible = q === b; document.body.classList.toggle('pahi', b.id === 'pahi');
    $('shuntN').textContent = b.bouton; $('eqA').textContent = b.eq[0]; $('eqB').textContent = b.eq[1];
  }
  const retenir = b => { choisi = b; garder('bateau', b.id); };
  function changer(id) {                             // en navigation libre : autre pirogue, même place, même cap, même temps. Ailleurs : pour le prochain départ
    const b = BATEAUX.find(q => q.id === id), a = s; retenir(b); if (b === bateau || !LECONS[n]?.libre) return; n = b.go; habiller(b); s = b.neuf({ ...LECONS[n].init });
    Object.assign(s, { x: a.x, z: a.z, cap: a.cap, bout: a.bout, ventDe: a.ventDe, vent: a.vent, vx: a.vx * .6, vz: a.vz * .6, equipAuto: true, air }); const m = mesures(s); s.ecoute = s.ecoute2 = s.ecoute0 = b.regle(m.va, Math.abs(m.beta)).ideal * .6; s.bome = s.bome2 = b.bome(s.ecoute); avance(s, 1e-4); refusT = 0; shunts = 0; titrer();
  }
  // Même leçon « navigation libre » pour les deux modes : g = true pour la Grande traversée, false pour le lagon, absent pour garder le mode.
  function commencer(i, g) {
    if (g != null) grande = g; if (!LECONS[i].libre) grande = false; n = i; if (i < LIBRE) LECONS[i] = leconDe(i, choisi.id); const l = LECONS[i]; if (!l.nuit) trav.quitter(); habiller(l.nuit || i < LIBRE ? choisi : BATEAUX.find(b => b.go === i) || BATEAUX[0]); if (l.libre) retenir(bateau); s = bateau.neuf({ ...l.init }); if (l.libre) s.vent = forceVent; forceVent = s.vent; const v = l.init.vx || 0; s.vx = Math.sin(s.cap) * v; s.vz = -Math.cos(s.cap) * v; s.bome = s.bome2 = bateau.bome(s.ecoute); s.ecoute0 = s.ecoute; if (l.libre) entrerMeteo(); else { ciel.activer(false); mondeReel.activer(false); prochain = null; MER.lagon(); MER.niveau = 0; fiche = 0; } avance(s, 1e-4);
    L = { e: 0, j: 0, t: 0 }; shunts = 0; refusT = 0; felicite = 0; dernierDit = $('conseil').textContent = ''; ditT = 9; monde.vide(); monde.poserBouees(l.b || []); C.oa = C.oe = C.haut = C.lat = C.ciel = 0; C.az = s.cap + Math.PI; if (l.libre) { viser(); if (!fiche && O.sombre0()) { C.oe = -.17; C.ciel = .2; } }
    fermer(); joue = true; $('vents').hidden = !l.libre; $('auto').checked = s.equipAuto; $('jauge').parentElement.hidden = !!l.libre || !!l.sansJauge; titrer(); $('bMeteo').hidden = !l.libre; for (const [c, x] of [['sansVoile', 'v'], ['sansRame', 'r'], ['sansEquipage', 'e']]) document.body.classList.toggle(c, !aMoi(x)); document.body.classList.toggle('leconEquipage', !!l.mene && aMoi('e')); peindreVent(); demarrerSon(); $('vue').focus({ preventScroll: true });
  }
  const titrer = () => { const l = LECONS[n]; $('titre').textContent = !l.libre ? l.t : fiche ? PHENOMENES[fiche - 1][0] : ''; };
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
  const HEURES = [[5.6, 'Aube'], [9, 'Matin'], [12.5, 'Midi'], [15, '15 h'], [17.6, 'Couchant'], [21, 'Nuit']], hhmm = h => Math.floor(h) + ' h ' + String(Math.floor(h % 1 * 60)).padStart(2, '0');
  const relancer = f => { fiche = f; commencer(bateau.go); };
  function finReglages() { meteo.fige = false; meteo.tenu = null; meteo.lent = meteo.rayons = meteo.mirage = 0; meteo.paliers = null; meteo.p.grains = TEMPS[meteo.id].grains; }
  function finFiche() { if (!fiche) return; fiche = 0; if (!grande) { const h = meteo.heure; commencer(n); caler(h, aujourdhui()); return; } finReglages(); mondeReel.lent = false; caler(meteo.heure, aujourdhui()); meteo.base = forceVent = forceLibre; peindreVent(); titrer(); }
  const carte = (h, cls) => { $('carte').className = cls || ''; $('carte').innerHTML = h; $('voile').hidden = false; joue = false; ecran.fiche(true); const b = $('carte').querySelector('.fort'); if (b) b.focus({ preventScroll: true }); }, fermer = () => { $('voile').hidden = true; ecran.fiche(false); };
  const duree = x => Math.floor(x / 60) + ' min ' + String(Math.floor(x % 60)).padStart(2, '0') + ' s';
  const enCours = () => { const l = LECONS[n]; return !!l && !s.chavire && felicite <= 0 && (l.libre || L.e < l.et.length); }, reprendre = () => { fermer(); joue = true; };
  const menu = () => menus.ouvrir('accueil'), menuMeteo = () => menus.ouvrir('meteo'), presenter = i => menus.presenter(i);
  function reussir() {
    const l = LECONS[n]; if (l.fin) return l.fin(); const id = bateau.id, F = faites(id), R = record(id); if (!F.includes(n)) garder(cleLecon('faites', id), [...F, n]); let x = '';
    if (l.chrono) { const nv = !R || L.t < R; if (nv) garder(cleLecon('record', id), L.t); x = duree(L.t) + (nv ? ', record !' : ` (record : ${duree(R)})`); } if (n === 5) x = shunts + (shunts > 1 ? ' demi-tours' : ' demi-tour'); menus.reussie(n, x);
  }
  const chavire = () => menus.ouvrir('chavire');
  // Ce que les menus (sources/interface/menus.js) lisent et demandent.
  const pourMenus = {
    $, garder, LECONS, BATEAUX, HEURES, VERSION, SOURCES, O, hhmm, reel: mondeReel, carte: carteEcran, montrer: (h, c) => carte(h, c), reprendre, enCours, changer,
    get n() { return n; }, get bateau() { return bateau; }, get choisi() { return choisi; }, get trav() { return trav; }, get meteo() { return meteo; }, get grande() { return grande; }, get fiche() { return fiche; }, get libre() { return !!LECONS[n]?.libre; }, get vent() { return forceVent; }, leconDe: i => leconDe(i, choisi.id), get faites() { return faites(choisi.id); }, get record() { return record(choisi.id); }, get aides() { return aides; }, get son() { return son; }, get voie() { return mondeReel.vue.voie; },
    faitNuit: () => n === NUIT || !!LECONS[n]?.libre && !!meteo?.astre && O.sombre0(), km: I => { const d = POSITION.kmReels(P.x, P.z, Math.max(0, I.cote)); return d < 10 ? d.toFixed(1).replace('.', ',') : String(Math.round(d)); },
    jouer(i, g) { fiche = 0; commencer(i, g); }, partirDe(d) { const ms = LECONS[n]?.libre && !fiche ? O.ms : 0; garder('depart', d); fiche = 0; prochain = { ...d, ms }; commencer(choisi.go, true); },
    heure(h) { finFiche(); caler(h); ciel.net(P); }, temps(id) { finFiche(); meteo.auto = id === 'auto'; if (meteo.auto) meteo.p.grains = TEMPS[meteo.id].grains; else { meteo.choisir(id, true); s.air = air; ciel.net(P); } }, phenomene: f => relancer(f), finir() { finFiche(); meteo.auto = true; meteo.choisir('alize', true); ciel.net(P); reprendre(); },
    taille(v) { mondeReel.vue.choisir(v); garder('tailleIles', v); if (!v) O.rythme = 30; }, approche(d) { const a = mondeReel.approche(d); if (a) { prochain = { ...a, ms: O.ms }; commencer(n); } },
    redresser(moins) { Object.assign(s, { chavire: false, gite: s.holo ? .2 : 0, dGite: 0, ecoute: 0, ecoute2: 0, vx: 0, vz: 0, equip: 1, shunt: 0, vire: 0 }); if (moins) souffler([4, 6, 8, 10].filter(v => v < forceVent).pop() || 4); reprendre(); }
  };

  // ---------- commandes ----------
  const touches = {}, tenus = {};
  const lancerShunt = () => { if (!joue || !aMoi('b')) return; if (!aMoi('v') && refusVirage(s) === 'choque') { L.virer = true; return; } const r = refusVirage(s); if (r === 'non') return; if (r) { refus = r; refusT = 4; } else if (s.virer) { lancerVire(s); shunts++; } else { s.shunt = 1e-6; shunts++; } };
  const JEU = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyQ', 'KeyE', 'KeyW', 'KeyS'];
  addEventListener('keydown', e => { if (e.target.matches?.('input[type=range]') || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') { if (menus.aideOuverte || !joue) menus.echap(); else menu(); return; } if (!joue) return; if (JEU.includes(e.code)) { e.preventDefault(); touches[e.code] = 1; if (e.code === 'Space' && !e.repeat) lancerShunt(); } if (e.code === 'KeyC' && !e.repeat) recadrer(); });
  addEventListener('keyup', e => { delete touches[e.code]; }); addEventListener('blur', () => { for (const k in touches) delete touches[k]; for (const k in tenus) delete tenus[k]; });
  $('shunt').addEventListener('click', lancerShunt);
  for (const [id, k] of [['piste', 'ecoute'], ['piste2', 'ecoute2']]) ecran.fil($(id), () => s[k], v => { if (!s.shunt && aMoi('v')) s[k] = v; }, () => {});
  ecran.fil($('pistePag'), () => s.pale, v => { if (!s.shunt && !s.vire && aMoi('r')) s.pale = Math.abs(v - .5) < .05 ? .5 : v; }, oui => { if (oui) tenus.pg = 1; else delete tenus.pg; });
  $('equipage').addEventListener('input', e => { s.equip = +e.target.value; s.equipAuto = $('auto').checked = false; }); $('equipage').addEventListener('pointerup', e => e.target.blur()); $('auto').addEventListener('change', e => { s.equipAuto = e.target.checked; });
  $('bMenu').onclick = menu; $('bMeteo').onclick = () => menuMeteo(); $('bVue').onclick = () => recadrer(); $('bAide').onclick = () => { aides = !aides; garder('aides', aides); etats(); }; $('bSon').onclick = () => { son = !son; garder('son', son); demarrerSon(); etats(); };
  const etats = () => { $('bAide').setAttribute('aria-pressed', aides); $('bSon').setAttribute('aria-pressed', son); }; etats();
  const peindreVent = () => $('vents').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === forceVent)); $('vents').onclick = e => { const b = e.target.closest('button'); if (b) souffler(+b.dataset.v); };
  const souffler = v => { forceVent = v; if (meteo) { meteo.base = forceLibre = v; meteo.paliers = null; } peindreVent(); };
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
  // Leçons avec une pirogue qui vire : ce qui dépend de l'étape.
  function conseilLecon(r) {
    const m = s.m, c = LECONS[n]?.et[L.e];
    if (n === 2) return L.e === 0 && r >= 64 ? ['Elle remonte vers le vent : borde à mesure', 0] : L.e === 1 && r <= 112 ? ['Elle s’éloigne du vent : choque à mesure', 0] : null;
    if (n === 3) return s.pahi ? [m.charge > .045 ? 'La coque sous le vent porte trop : envoie l’équipage au vent' : m.charge < -.045 ? 'La coque au vent porte trop : ramène l’équipage vers le milieu' : 'Les deux coques portent autant : garde-les comme ça', 0] : [m.auVent ? 'Elle s’appuie sur l’autre balancier : ramène l’équipage vers le milieu' : m.enfonce >= .15 ? 'Le balancier sous le vent freine : envoie l’équipage au vent' : 'Il touche à peine l’eau : garde-le comme ça', 0];
    if (n === 4 && L.e === 1) return ['Assez de vitesse : touche « Virer de bord »', 0];
    if (n >= 5 && n < LIBRE && c?.c) { const v = -ang(Math.atan2(c.c.x - s.x, -(c.c.z - s.z)) - s.ventDe) * s.bout / RAD; if (v < -56 && v > -170) return ['La bouée est maintenant à portée de l’autre bord : vire de bord', 0]; if (v < 50 && r > 68) return ['Serre le vent pour monter : relève la rame' + (aMoi('v') ? ' et borde' : ''), 0]; }
    return null;
  }
  function conseilPahi() {
    const m = s.m, r = reel(), bat = e => e < reg.min - .04, trop = e => e > reg.max + .04, a = s.ecoute, b = s.ecoute2;
    if (s.chavire) return ['La pirogue chavire', 2];
    if (s.vire) return [s.vireBord === s.bout ? (r > 36 ? 'Rame relevée : la proue monte vers le vent' : 'Face au vent : les voiles battent, l’élan fait le reste') : 'La proue a passé le vent : la rame s’enfonce, l’équipage change de côté', 0];
    if (s.rate > 0) return ['Virement manqué : plus assez de vitesse. Remets-toi en travers et recommence', 1];
    if (refusT > 0) return [{ vitesse: 'Pas assez de vitesse pour virer : prends de l’élan, vent sur le côté', lofeV: 'Trop dos au vent pour virer : relève la rame pour revenir vers le vent' }[refus], 1];
    if (m.hauteur > -.06) return ['La coque au vent se soulève : ' + (aMoi('v') ? 'choque les deux écoutes, vite !' : 'envoie l’équipage au vent, vite !'), 2];
    if (r < 36 && (aMoi('r') || m.u < .6 && aMoi('v'))) return [m.u < .6 ? 'Arrêtée face au vent : lâche les écoutes, elle va se remettre en travers' : 'Trop face au vent : enfonce la rame pour éloigner la proue', 1];
    if (aMoi('v') && aMoi('r') && s.pale > .9 && s.giration * s.bout > -.01 && r < 120) return ['La rame ne suffit plus : lâche un peu la voile arrière', 1];
    if (aMoi('v')) {
    if (bat(a) && bat(b)) return ['Les deux voiles battent : borde les écoutes', 1]; if (bat(a)) return ['La voile avant bat : borde-la', 1]; if (bat(b)) return ['La voile arrière bat : borde-la', 1];
    if (trop(a) && trop(b)) return ['Voiles trop bordées, elles freinent : choque un peu', 1]; if (trop(a)) return ['Voile avant trop bordée : choque-la un peu', 1]; if (trop(b)) return ['Voile arrière trop bordée : choque-la un peu', 1];
    }
    { const c = conseilLecon(r); if (c) return c; }
    if (aMoi('r') && m.u > 1 && r < 75 && s.giration * s.bout > .05 && s.pale > .3 && s.pale < .8) return ['Les voiles tournent la proue vers le vent : enfonce un peu la rame', 0];
    if (aMoi('r') && r > 160) return ['Plein vent arrière : en continuant à tourner, les voiles changeront de bord', 0];
    return ['Bon réglage, les deux voiles poussent bien', 0];
  }
  function conseilHolo() {
    const m = s.m, r = reel();
    if (s.chavire) return ['La pirogue chavire', 2];
    if (s.vire) return [s.vireBord === s.bout ? (r > 36 ? 'Rame relevée : la proue monte vers le vent' : 'Face au vent : la voile bat, l’élan fait le reste') : 'La proue a passé le vent : l’équipage et la rame changent de côté', 0];
    if (s.rate > 0) return ['Virement manqué : plus assez de vitesse. Remets-toi en travers et recommence', 1];
    if (refusT > 0) return [{ vitesse: 'Pas assez de vitesse pour virer : prends de l’élan, vent sur le côté', lofeV: 'Trop dos au vent pour virer : relève la rame pour revenir vers le vent' }[refus], 1];
    if (m.enfonce > .75) return ['Le balancier sous le vent plonge : ' + (aMoi('v') ? 'choque l’écoute, vite !' : 'envoie l’équipage au vent, vite !'), 2];
    if (r < 36 && (aMoi('r') || m.u < .6 && aMoi('v'))) return [m.u < .6 ? 'Arrêtée face au vent : lâche l’écoute, elle va se remettre en travers' : 'Trop face au vent : enfonce la rame pour éloigner la proue', 1];
    if (m.auVent && s.gite < -.17 && aMoi('e')) return ['Elle s’appuie sur le balancier au vent : ramène l’équipage au milieu' + (aMoi('v') ? ' ou borde' : '') + ', elle va basculer sur l’autre', 0];
    if (m.enfonce > .4 && s.equip < .7 && aMoi('e')) return ['Le balancier sous le vent s’enfonce : envoie l’équipage au vent', 1];
    if (aMoi('v') && s.ecoute < reg.min - .04) return ['La voile bat : borde l’écoute', 1]; if (aMoi('v') && s.ecoute > reg.max + .04) return ['Voile trop bordée, elle freine : choque un peu', 1];
    { const c = conseilLecon(r); if (c) return c; }
    if (aMoi('r') && m.u > 1 && r < 75 && s.giration * s.bout > .05 && s.pale > .3 && s.pale < .8) return ['La voile tourne la proue vers le vent : enfonce un peu la rame', 0];
    if (aMoi('r') && r > 160) return ['Plein vent arrière : en continuant à tourner, la voile changera de bord', 0];
    return [m.enfonce > 0 ? 'Bon réglage : un balancier porte, l’autre est en l’air' : 'Bon réglage, la voile pousse bien', 0];
  }
  function conseil() {
    if (s.pahi) return conseilPahi(); if (s.holo) return conseilHolo();
    const m = s.m, r = reel(), h = n === 3 || n >= 5;
    if (s.chavire) return ['La pirogue chavire', 2];
    if (s.shunt) { const p = s.shunt; return [p < .14 ? 'L’écoute est lâchée, la voile se vide' : p < .4 ? 'On porte le pied de la voile vers le milieu, le mât se redresse' : p < .62 ? 'Le mât bascule vers l’autre bout : « Tuku ! »' : p < .86 ? 'Pied de voile calé. La rame passe à l’autre bout' : 'L’arrière est devenu l’avant : ' + (aMoi('v') ? 'prépare-toi à border' : 'l’équipage reprend la voile'), 0]; }
    if (refusT > 0) return [{ abats: 'Trop face au vent pour changer de bout : éloigne la proue du secteur rouge', lofe: 'Trop dos au vent pour changer de bout : remets-toi en travers du vent', choque: 'Lâche d’abord l’écoute, sinon la voile emporte l’équipage' }[refus], 1];
    if (m.contre) return ['Pris à contre : le vent vient du mauvais côté. ' + (aMoi('v') ? 'Lâche l’écoute et attends' : 'Attends') + ', le flotteur va se replacer au vent', 2];
    if (s.gite > 19 * RAD && (aMoi('v') || aMoi('e'))) return ['Le flotteur monte trop : ' + (aMoi('v') ? 'choque l’écoute, vite !' : 'envoie l’équipage vers lui, vite !'), 2];
    const haut = s.m.hauteur > .3, frotte = s.m.hauteur < -.01, coince = frotte && s.equip < .03, equipage = haut ? 'Flotteur trop haut, la voile penche : écarte l’équipage vers le flotteur' : 'Le flotteur frotte l’eau : ramène l’équipage vers la coque';
    if (r < 36 && (aMoi('r') || s.m.u < .6 && aMoi('v'))) return [s.m.u < .6 ? 'Arrêtée face au vent : ' + (aMoi('v') ? 'lâche l’écoute' : 'attends') + ', elle va dériver et se remettre en travers' : 'Trop face au vent : enfonce la rame pour éloigner la proue', 1];
    const c = LECONS[n]?.et[L.e]; if (n === 4 && L.e === 0) return [r <= 72 || r >= 118 ? 'L’équipage met la pirogue en travers du vent' : 'Bien en travers. Lâche toute l’écoute', 0];
    if (n === 4 && L.e === 1) return ['La pirogue est prête : touche « Changer de bout »', 0];
    if (n >= 5 && c?.c && !s.shunt) { const v = -ang(Math.atan2(c.c.x - s.x, -(c.c.z - s.z)) - s.ventDe) * s.bout / RAD; if (v < -56 && v > -170) return ['La bouée est maintenant à portée de l’autre bord : change de bout', 0]; if (v < 50 && r > 68) return ['Serre le vent pour monter : relève la rame' + (aMoi('v') ? ' et borde' : ''), 0]; }
    if (n === 3) return [haut || frotte ? equipage : 'Flotteur à fleur d’eau : garde-le comme ça', haut ? 1 : 0];
    if (aMoi('v') && s.ecoute < reg.min - .04) return ['La voile bat : borde l’écoute', 1];
    if (aMoi('v') && s.ecoute > reg.max + .04) return ['Voile trop bordée, elle freine : choque un peu', 1];
    if (n === 2 && L.e === 0 && r >= 64) return ['Elle remonte vers le vent : borde à mesure', 0];
    if (n === 2 && L.e === 1 && r <= 112) return ['Elle s’éloigne du vent : choque à mesure', 0];
    if (aMoi('r') && s.m.u > 1 && s.m.reel < 75 * RAD && s.giration * s.bout > .05 && s.pale > .3 && s.pale < .75) return ['La voile tourne la proue vers le vent : enfonce un peu la rame', 0];
    if (aMoi('e') && (s.equipAuto ? haut : haut || frotte && !coince)) return [equipage, haut ? 1 : 0];
    if (!frotte) return ['Flotteur à fleur d’eau : vitesse maximale', 0];
    return ['Bon réglage, la voile pousse bien', 0];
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
  // Leçon : l'équipage tient ce qui n'est pas le sujet, avec les mêmes commandes que le joueur.
  function equipageAide(dt) {
    const l = LECONS[n]; s.equipAuto = !aMoi('e'); if (s.shunt || s.vire || s.chavire) { L.virer = false; return; }
    if (!aMoi('r')) {                                // la rame : cap de départ, ou angle au vent demandé, rejoint doucement pour laisser le temps de régler la voile
      const but = l.angle ? s.ventDe - s.bout * l.angle() * RAD : l.init.cap; if (L.cap == null || L.bout !== s.bout) { L.cap = s.cap; L.bout = s.bout; } L.cap += borne(ang(but - L.cap), -dt * 9 * RAD, dt * 9 * RAD);
      s.pale += borne(borne(.5 - .5 * s.bout * borne(ang(L.cap - s.cap) * 4 - s.giration * 2, -1, 1), 0, 1) - s.pale, -dt * 1.4, dt * 1.4);
    }
    if (!aMoi('v')) {                                // la voile : réglage idéal, lâchée face au vent ou pour changer de bout
      const r = refusVirage(s); if (L.virer && r !== 'choque') { L.virer = false; if (!r) { s.shunt = 1e-6; shunts++; return; } }
      const x = L.virer || s.m.contre || reel() < 36 || (s.pahi ? s.m.hauteur > -.06 : s.holo ? s.m.enfonce > .75 : s.gite > 17 * RAD) ? 0 : reg.ideal; s.ecoute += borne(x - s.ecoute, -dt * .6, dt * .3); if (s.pahi) s.ecoute2 = s.ecoute;
    }
  }
  function avancer(dt) {
    const pl = aMoi('r') ? (touches.KeyS ? 1 : 0) - (touches.KeyW ? 1 : 0) : 0;
    if (LECONS[n]?.mene) equipageAide(dt);
    if (!aMoi('r') && window.__barre == null);
    else if (window.__barre == null && LECONS[n]?.barreur?.(s, tenus.pg || pl, dt)); else if (window.__barre != null) s.pale += borne(.5 - .5 * window.__barre * s.bout - s.pale, -dt * 1.8, dt * 1.8); else if (!s.shunt && !s.vire) s.pale = borne(s.pale + pl * dt * .6, 0, 1);
    if (!s.shunt && aMoi('v')) s.ecoute = borne(s.ecoute + ((touches.ArrowDown ? 1 : 0) - (touches.ArrowUp ? 1 : 0)) * dt * .45, 0, 1);
    if (s.pahi && aMoi('v')) s.ecoute2 = borne(s.ecoute2 + ((touches.ArrowDown || touches.ArrowRight ? 1 : 0) - (touches.ArrowUp || touches.ArrowLeft ? 1 : 0)) * dt * .45, 0, 1);
    const eq = !aMoi('e') ? 0 : (touches.KeyE ? 1 : 0) - (touches.KeyQ ? 1 : 0); if (eq) { s.equipAuto = $('auto').checked = false; s.equip = borne(s.equip + eq * dt * .5, 0, 1); }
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
      const lu = l.libre && meteo ? meteo.lecture(P, { x: s.vx, z: s.vz }, air) : ['', 0], colle = l.libre && mondeReel.texteSeul(), seul = l.libre || l.nuit;
      const but = felicite > 0 ? 'Réussi !' : !l.libre ? (l.nuit ? e.d.replace(/^Cap [^.]*\. (?=\S)/, '') : e.d) : colle ? mondeReel.texte() : fiche ? (L.t < 14 ? PHENOMENES[fiche - 1][1] : '') : lu[1] ? lu[0] : ''; mettre('but', but); $('but').dataset.n = fiche ? 0 : lu[1];
      const T = l.et.length || 1; $('jauge').style.width = 100 * Math.min(1, (L.e + (L.e < T ? L.j : 0)) / T) + '%'; mettre('dist', ci ? Math.round(Math.hypot(ci.x - s.x, ci.z - s.z)) + ' m' : ''); mettre('chrono', l.chrono ? duree(L.t) : '');
      const [x, niv] = conseil(), dit = ecran.utile(x, niv, dt, { libre: seul, aides, force: !!s.shunt || !!s.vire || refusT > 0 }) ? x : ''; ditT += dt; if (dit !== dernierDit && (ditT > 1.6 || niv === 2 || s.shunt || refusT > 0)) { dernierDit = dit; ditT = 0; $('conseil').textContent = dit; $('conseil').dataset.n = niv; }
      ecran.reperes(aides, seul, L.t); ecran.manoeuvre(aMoi('b') && (refusVirage(s) === '' || !aMoi('v') && refusVirage(s) === 'choque'), !!s.shunt || !!s.vire || s.chavire, dt);
      if (ecran.ouvert) { ecran.tiroir(nuit.O.sombre); const p0 = mondeReel.actif && !fiche && mondeReel.proches?.[0]; menus.etat({ heure: l.libre && meteo ? meteo.heure : l.nuit ? 21 : null, dit: l.libre && meteo ? hhmm(meteo.heure) : l.nuit ? l.heure() : '', vent: Math.round(s.vent * ND), lieu: p0 ? `${p0.n} ${pourMenus.km(p0)} km` : l.libre && meteo && !fiche ? TEMPS[meteo.id].nom : '', icone: p0 ? 'distance' : 'meteo', cap: l.nuit || l.libre && O.sombre0() ? (e?.d.match(/^Cap [^,]*, ([^.]+)\./) || [])[1] : Math.hypot(s.vx, s.vz) > .3 ? String(Math.round((Math.atan2(s.vx, -s.vz) / RAD + 360) % 360)).padStart(3, '0') + '°' : '' }); mettre('detail', !l.libre ? e.d : fiche ? PHENOMENES[fiche - 1][1] : [lu[0], grande && mondeReel.texteSeul() ? mondeReel.texte() : ''].filter(Boolean).join('. ')); }
    }
    mettre('vit', Math.max(0, s.m.u * ND).toFixed(1).replace('.', ','));
    const vert = aides && !s.shunt && !s.vire && s.m.reel > .3 && !(n === 4 && L.e < 2 && !s.virer); for (const [a, b, c, v] of [['piste', 'poignee', 'vert', s.ecoute], ['piste2', 'poignee2', 'vert2', s.ecoute2]]) { if (c === 'vert2' && !s.pahi) break; ecran.poser($(b), $(a), v); ecran.zone($(c), $(a), vert ? reg.min - .03 : null, reg.max + .03); }
    ecran.poser($('poigneePag'), $('pistePag'), s.pale); $('eq').hidden = $('auto').checked = s.equipAuto;
    if (document.activeElement !== $('equipage') || s.equipAuto) $('equipage').value = s.equip; return ci;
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
  const trav = creerTraversee({ nuit, monde, scene, C, carte: h => menus.traversee(h), lire, garder, $, commencer, reel: mondeReel, index: NUIT, libre(nom, ms) { fiche = 0; prochain = { ...mouillage(nom), ms }; commencer(choisi.go, true); }, get s() { return s; }, get L() { return L; }, get bateau() { return (joue ? bateau : choisi).id; } }); LECONS.push(trav.LECON); ecran.brancherCompas(() => trav.enCours); const menus = creerMenus(pourMenus);
  window.essai = { menus, nuit, monde, trav, reel: mondeReel, carte: carteEcran, P, caler, lireCiel, mouillage, set arret(v) { arret = v; }, get s() { return s; }, get reg() { return reg; }, get L() { return L; }, get n() { return n; }, get shunts() { return shunts; }, C, commencer, lancerShunt, get grande() { return grande; }, get fiche() { return fiche; }, lagon, get pir() { return pir; }, tour, calcul(dt) { const k = Math.ceil(dt * 60); for (let i = 0; i < k; i++) avancer(dt / k); t += dt; reg = bateau.regle(s.m.va, s.m.beta); }, rendu, LECONS, conseil, get meteo() { return meteo; }, ciel, iles: ilesM, voir: relancer, get air() { return air; }, cam };
  commencer((BATEAUX.find(b => b.id === lire('bateau', '')) || BATEAUX[0]).go, false); for (const x of ['pointerdown', 'keydown']) addEventListener(x, demarrerSon, { once: true });   // le navigateur n'autorise le son qu'après un geste
  requestAnimationFrame(image);
}

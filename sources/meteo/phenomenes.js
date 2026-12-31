
// Les 45 fiches de docs/meteo/Ciel_et_mer_en_croquis.html, chacune jouable : [titre, ce qu'il faut regarder, mise en place].
// X : M le moteur ; I(haute, i) une île ; pres(ile, a, b) un point en rayons, a sous le vent, b à droite du vent ; vent, sous : caps d'où vient et où va le vent.
// La mise en place rend { x, z, vers } : où poser la pirogue et où regarder. Sans place : là où elle est.
const CHAPITRES = [['Les nuages', 1], ['Le vent', 10], ['L’île et le vent', 20], ['L’île et la houle', 24], ['L’île et les nuages', 30], ['Pluie et orage', 36], ['La lumière du ciel', 39]];
const PHENOMENES = [
  ['Petits cumulus d’alizé', 'Bases plates, toutes à la même hauteur. Beau temps, alizé établi.', X => { X.temps('alize', 10); return { vers: 0 }; }],
  ['Cumulus qui grandit', 'Une tour plus haute que large, base sombre : averse et vent irrégulier dessous.', X => { X.temps('alize', 10.5); X.cel('congestus', 1250, .1); return { vers: 0 }; }],
  ['Cumulonimbus, le nuage d’orage', 'L’enclume de glace s’étale en haut. Rafales et foudre : s’en écarter tôt.', X => { X.temps('alize', 15); X.cel('orage', 3300, .1); return { vers: .1 }; }],
  ['Nappe de stratocumulus', 'Plafond en rouleaux gris et blancs : temps stable, pluie faible au plus.', X => { X.temps('strato', 9); return { vers: 0 }; }],
  ['Altocumulus, les moutons du ciel', 'Bancs de petits galets, un étage au-dessus des cumulus.', X => { X.temps('alize', 9); X.p({ alto: 1, cirrus: 0, cum: .3 }); return { vers: 0 }; }],
  ['Voile gris et pluie qui dure', 'Ciel sans relief, soleil flou : la pluie s’installe pour des heures.', X => { X.temps('gris', 10); return { vers: 0 }; }],
  ['Cirrus, les cheveux de glace', 'Filaments blancs très hauts. Épars et stables : rien à craindre.', X => { X.temps('alize', 10); X.p({ cirrus: 1, cum: .3 }); return { vers: 0, haut: .5 }; }],
  ['Deux étages qui se croisent', 'Les cumulus vont vers l’ouest, les cirrus vers l’est. Le vent qui te pousse est celui du bas.', X => { X.temps('alize', 14); X.p({ cirrus: 1, cum: .5 }); return { vers: 0, haut: .45 }; }],
  ['Rues de nuages', 'Les files de nuages s’alignent sur le vent : une boussole.', X => { X.temps('rues', 10); return { vers: X.vent, haut: .32 }; }],
  ['L’alizé', 'Vent régulier d’est, moutons bien répartis. Idéal pour tenir un cap au vent.', X => { X.temps('alize', 11); return { vers: X.vent }; }],
  ['Lire la force du vent sur l’eau', 'Le vent monte par paliers : rides, premiers moutons, moutons partout. Réduis en choquant.', X => { X.temps('alize', 11); X.M.paliers = 0; return { vers: 0 }; }],
  ['La risée', 'La tache sombre qui glisse vers toi, c’est du vent en plus. Choque un peu juste avant.', X => { X.temps('alize', 11, 4); X.M.p.raf = .05; X.M.rafale = { ...X.loin(X.vent, 420), reste: 160 }; return { vers: X.vent }; }],
  ['Le grain', 'Rouleau sombre, ligne blanche sur l’eau : le plus fort arrive au début. Choque avant la ligne.', X => { X.temps('grains', 11, 5); X.cel('grain', 1050, X.vent).vise = true; return { vers: X.vent }; }],
  ['Suivre un grain et s’en écarter', 'Compare-le à un repère du bateau. S’il se décale, il passe à côté. S’il grossit sur place, il vient sur toi.', X => { X.temps('grains', 11, 5); X.cel('grain', 1300, X.vent - .62); return { vers: X.vent - .5 }; }],
  ['Brise de mer', 'L’après-midi, l’île chaude aspire l’air du large.', X => { X.temps('calme', 14.3, 5); return { ...X.pres(X.I(1), 1.5, .5), vers: X.versIle(X.I(1), 1.5, .5) }; }],
  ['Brise de terre', 'La nuit, l’air frais descend de l’île vers le large. Bon moment pour partir.', X => { X.temps('calme', 4.6, 5); return { ...X.pres(X.I(1), 1.4, .3), vers: X.versIle(X.I(1), 1.4, .3) }; }],
  ['La grande bande nuageuse du Pacifique Sud', 'Une muraille de nuages : pluie, calmes et grains, vent qui hésite.', X => { X.temps('zcps', 11); X.cel('grain', 1500, X.vent); X.cel('averse', 1500, X.vent - .6); X.cel('orage', 2300, X.vent + .7); return { vers: X.vent }; }],
  ['Le mara’amu', 'Sud-est fort et frais, mer courte et raide.', X => { X.temps('maraamu', 10); return { vers: X.vent }; }],
  ['Dépression tropicale et cyclone', 'Houle longue sans vent, cirrus en éventail. Le point de fuite montre où il est. Rentre à l’abri.', X => { X.temps('tempete', 17.1); return { vers: X.M.houle.de * DEG }; }],
  ['Vent accéléré aux pointes', 'Limite nette sur l’eau : calme derrière l’île, moutons au ras de la pointe.', X => { X.temps('alize', 10); const I = X.I(1); return { ...X.pres(I, .1, 1.5), vers: X.vise(X.pres(I, 1.7, .8), X.pres(I, .1, 1.5)) }; }],
  ['Le dévent', 'L’eau devient lisse, la voile bat, les risées viennent de partout.', X => { X.temps('alize', 10); const I = X.I(1); return { ...X.pres(I, 1.55, 0), vers: X.vent }; }],
  ['Sillage et tourbillons', 'Loin derrière l’île, des tourbillons partent tour à tour de chaque bord et s’en vont avec le vent. Regarde tourner les nuages.', X => { X.temps('alize', 10); X.p({ sillage: 1, cum: .15 }); const I = X.I(1); X.M.sil = I.r; return { ...X.pres(I, 4.6, 0), vers: X.vent, haut: .3 }; }],
  ['Rafales descendues du relief', 'Des coups de vent tombent des vallées. Garde l’écoute en main.', X => { X.temps('alize', 10, 8); const I = X.I(1); return { ...X.pres(I, 1.3, .06), vers: X.vent }; }],
  ['Houle et mer du vent', 'Grandes collines du sud-ouest, petites vagues de l’alizé par-dessus. La houle garde son cap.', X => { X.temps('houle', 10); return { vers: 215 * DEG }; }],
  ['La houle tourne autour de l’île (réfraction)', 'Près de la côte, les vagues tournent pour arriver de face.', X => { X.temps('houle', 10); const I = X.I(1); return { ...X.houle(I, .1, 1.3), vers: X.versHoule(I, .1, 1.3) + .9 }; }],
  ['L’ombre de houle', 'Derrière l’île la grande ondulation disparaît. Une houle qui tombe d’un coup trahit une terre.', X => { X.temps('houle', 10); const I = X.I(1); return { ...X.houle(I, 1.6, .75), vers: X.versHoule(I, 1.6, .75) }; }],
  ['Houles croisées derrière l’île', 'Deux houles, une par chaque bord. Quand elles te balancent autant, l’île est droit devant.', X => { X.temps('houle', 7.2, 3); X.mer(215, 1.3, 90); const I = X.I('Taiaro'); return { ...X.houle(I, 2.6, 0), vers: 215 * DEG }; }],   // un atoll presque rond : deux bords, donc deux houles
  ['La houle qui rebondit (réflexion)', 'Devant une côte raide, vagues qui se dressent sur place. Ne serre pas une falaise au vent.', X => { X.temps('houle', 10, 4); const I = X.I(1); return { ...X.houle(I, -1.28, 0), vers: 35 * DEG }; }],
  ['Récif, passe et courant', 'La barre blanche s’ouvre : c’est la passe. Le courant sort et lève un clapot raide.', X => { X.temps('alize', 10); const p = X.I(0).passe, d = 190; return { x: p.x + Math.sin(p.a) * d, z: p.z - Math.cos(p.a) * d, vers: p.a + Math.PI }; }],
  ['Le nuage accroché au sommet', 'Les autres nuages défilent, lui reste : une île haute est dessous.', X => { X.temps('alize', 11); const I = X.I(1); return { ...X.pres(I, .3, 2.7), vers: X.versIle(I, .3, 2.7) }; }],
  ['Nuages lisses en lentille', 'Soucoupes immobiles sous le vent du sommet : vent fort en altitude.', X => { X.temps('alize', 10, 8); X.M.lent = 1; X.p({ cum: .2 }); const I = X.I(1); return { ...X.pres(I, 1.1, 2.1), vers: X.vise(X.pres(I, 1.5, 0), X.pres(I, 1.1, 2.1)), haut: .3 }; }],
  ['Traînée de nuages sous le vent', 'La file de nuages part de l’île. La remonter y mène.', X => { X.temps('alize', 14); X.p({ cum: .12 }); const I = X.I(1); return { ...X.pres(I, 2.1, 1.9), vers: X.versIle(I, 1.4, 1.9) }; }],
  ['Le nuage d’une île basse', 'Un cumulus plus gros, immobile à midi : un atoll est dessous.', X => { X.temps('alize', 12.8, 4); X.p({ cum: .2 }); const I = X.I(0); return { ...X.pres(I, -.4, 2.9), vers: X.versIle(I, -.4, 2.9) }; }],
  ['Le reflet du lagon sous les nuages', 'Compare les dessous : celui du lagon est vert pâle, les autres sont gris.', X => { X.temps('alize', 12.3, 4); X.p({ cum: .5 }); const I = X.I(0); return { ...X.pres(I, -.2, 2), vers: X.versIle(I, -.2, 2) }; }],
  ['Une île, deux climats', 'Au vent, vert et sous la pluie. Sous le vent, sec et doré.', X => { X.temps('alize', 13); const I = X.I(1); X.surIle(I); return { ...X.pres(I, 0, -2.5), vers: X.versIle(I, 0, -2.5) }; }],
  ['Rideau de pluie et virga', 'À gauche la pluie touche l’eau. À droite elle s’évapore avant : une rafale peut quand même en sortir.', X => { X.temps('alize', 10); X.cel('averse', 1000, -.24); X.cel('virga', 1000, .24); return { vers: 0 }; }],
  ['Trombe marine', 'Tube sous une base sombre, embruns au pied. Fuis à angle droit de sa route.', X => { X.temps('calme', 10, 6); const q = X.loin(.1, 760); X.M.trombe = { ...q, age: 34, vie: 170, i: 0 }; const c = X.cel('congestus', 760, .1); c.v = .35; c.pluie = 0; c.R = 230; return { vers: .1 }; }],
  ['Éclairs et tonnerre', 'Compte les secondes entre éclair et tonnerre : trois secondes, un kilomètre.', X => { X.temps('alize', 19.6); X.cel('orage', 2600, 0); return { vers: 0 }; }],
  ['Arc-en-ciel', 'Toujours dos au soleil, rouge dehors. Le matin il est à l’ouest : l’averse est passée.', X => { X.temps('alize', 7.7); for (const a of [-.62, 0, .62]) { const c = X.cel('averse', 1050, X.contre() + a); c.R = 330; c.pluie = 1; c.v = .3; } return { vers: X.contre() }; }],
  ['Halo autour du soleil', 'Grand anneau à une main du soleil : voile de cristaux de glace.', X => { X.temps('alize', 8.7); X.p({ voile: 1, cum: .1, cirrus: .2 }); return { vers: X.soleil(), haut: 1 }; }],
  ['Couronne', 'Petit disque serré autour de la lune : fines gouttelettes devant elle.', X => { X.temps('alize', 20.6); X.p({ alto: .75, cum: .06, cirrus: 0 }); return { vers: X.lune(), haut: .9 }; }],
  ['Rayons entre les nuages', 'Les rayons partent du soleil caché : ils le situent.', X => { X.temps('alize', 8); X.M.rayons = .5; X.p({ cum: .6, soleil: 1 }); return { vers: X.soleil(), haut: .32 }; }],
  ['Ciel rouge', 'Aube ou couchant : la lumière rase rougit le dessous des nuages.', X => { X.temps('alize', 6.28); X.p({ alto: .8, cirrus: .5 }); return { vers: X.soleil() }; }],
  ['Rayon vert', 'Regarde le dernier bord du soleil. Une à trois secondes, ciel net à l’horizon.', X => { X.temps('alize', 17.78); X.p({ cum: 0, cirrus: 0 }); return { vers: X.soleil() }; }],
  ['L’îlot qui flotte (mirage)', 'Au loin, une bande de ciel sous les cocotiers : l’atoll semble suspendu.', X => { X.temps('calme', 13, 4); X.M.mirage = 1; X.p({ cum: .2 }); const I = X.I(0); return { ...X.pres(I, 0, 2.9), vers: X.versIle(I, 0, 2.9) }; }],
];
// Prépare le moteur et rend la mise en place d'un phénomène (1 à 45). P : position actuelle.
function mettreEnPlace(M, i, P) {
  const nul = { x: P.x, z: P.z }, attente = [], X = {
    M, get vent() { return M.deMoyen; }, get sous() { return M.deMoyen + Math.PI; },
    temps(id, h, f) { M.auto = false; M.fige = true; M.lent = M.rayons = M.mirage = 0; M.paliers = null; if (f) M.base = f; M.caler(h); M.choisir(id, true); M.p.grains = 0; M.pas(1e-4, P); },
    p(o) { Object.assign(M.p, o); M.tenu = { ...M.tenu, ...o }; },
    I: h => M.modele(typeof h === 'string' ? h : !!h),
    mer(de, a, L) { M.houle = { de, a, L }; M.houleOnde(); X.p({ houle: [de, a, L] }); },
    repere: (I, dx, dz, a, b) => ({ x: I.x + (dx * a - dz * b) * I.r, z: I.z + (dz * a + dx * b) * I.r }), pres: (I, a, b) => X.repere(I, M.dir.x, M.dir.z, a, b),
    houle: (I, a, b) => { const o = MER.o[5], k = Math.hypot(o.kx, o.kz); return X.repere(I, o.kx / k, o.kz / k, a, b); },
    vise: (I, q) => Math.atan2(I.x - q.x, -(I.z - q.z)), versIle: (I, a, b) => X.vise(I, X.pres(I, a, b)), versHoule: (I, a, b) => X.vise(I, X.houle(I, a, b)),
    loin: (cap, d) => ({ x: nul.x + Math.sin(cap) * d, z: nul.z - Math.cos(cap) * d }), cel(type, d, cap) { const c = M.cellule(type, 0, 0); c.age = c.vie * .3; attente.push([c, d, cap]); Object.assign(c, X.loin(cap, d)); return c; },
    surIle(I) { const c = M.cellule('averse', I.x - M.dir.x * I.r * .55, I.z - M.dir.z * I.r * .55); c.age = c.vie * .3; c.v = 0; c.R = I.r * .42; c.haut = I.H + 150; },
    soleil: () => { const s = M.astre; return Math.atan2(s[0], -s[2]); }, contre: () => X.soleil() + Math.PI, lune: () => Math.atan2(M.lune[0], -M.lune[2]),
  };
  M.tenu = null; const q = PHENOMENES[i - 1][2](X); let x = q.x ?? P.x, z = q.z ?? P.z; const terre = () => [X.I(1), X.I(0), ...M.iles].find(I => { for (let a = 0; a < 6.2; a += .78) if (I.alt(x + Math.sin(a) * 45, z - Math.cos(a) * 45) > -1.6) return true; });
  for (let k = 0, I; k < 80 && (I = terre()); k++) { const a = Math.atan2(x - I.x, z - I.z); x += Math.sin(a) * 25; z += Math.cos(a) * 25; }                            // place prise par une île : on s'en écarte
  return { x, z, vers: ang(q.vers), haut: q.haut || 0 };
}

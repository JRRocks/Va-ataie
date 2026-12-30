
// Navigation de nuit : choix du niveau, preparation, traversee aux etoiles entre deux vraies iles, arrivee ou ile manquee.
// Le ciel ne recoit qu'une latitude, une longitude et un instant : on peut brancher une autre carte sur « lieu ».
function creerTraversee(J) {
  const { nuit, monde, C, carte, lire, garder, $ } = J, O = nuit.O;
  const ILES = {                                                               // latitude, longitude, heure locale, haute ou atoll
    tahiti: ['Tahiti', -17.535, -149.57, -10, 1], bora: ['Bora Bora', -16.494, -151.736, -10, 1], rangiroa: ['Rangiroa', -15.125, -147.645, -10, 0], rurutu: ['Rurutu', -22.45, -151.333, -10, 1],
    nuku: ['Nuku Hiva', -8.867, -140.1, -9.5, 1], hiva: ['Hiva Oa', -9.783, -139, -9.5, 1], mangareva: ['Mangareva', -23.1, -134.95, -9, 1], rapa: ['Rapa', -27.58, -144.35, -10, 1] };
  const ROUTES = [['tahiti', 'rangiroa', 125], ['rangiroa', 'tahiti', 110], ['tahiti', 'bora', 45], ['rurutu', 'tahiti', 110], ['nuku', 'hiva', 45]];   // depart, arrivee, direction d'ou vient le vent
  const LIBRES = ['tahiti', 'bora', 'rangiroa', 'nuku', 'mangareva', 'rapa'];
  const NIVEAUX = [
    { nom: 'Facile', dit: 'Étoiles très vives, constellations bien tracées, noms affichés. Un cadran montre ton cap, et l’étoile à suivre est annoncée avec sa place. Le barreur garde le cap quand tu lâches la rame. Le ciel tourne lentement : une étoile sert longtemps.', accent: 2, traces: 2, noms: 1, compas: 2, rythme: 10, vue: 260 },
    { nom: 'Moyen', dit: 'Étoiles un peu plus vives, traits discrets, noms affichés. Le compas d’étoiles est posé sur l’horizon, et l’étoile à suivre est nommée. Le ciel tourne trois fois plus vite : il faut changer d’étoile en route.', accent: 1, traces: 1, noms: 1, compas: 1, rythme: 30, vue: 210 },
    { nom: 'Difficile', dit: 'Le ciel comme en vrai : ni traits, ni noms, ni compas, ni avancement. Retiens tes étoiles avant de partir. Le ciel tourne cinq fois plus vite qu’en facile : les repères bougent sans arrêt.', accent: 0, traces: 0, noms: 0, compas: 0, rythme: 50, vue: 170 }];
  const D = 1800, ALLURE = { camakau: 4, pahi: 2.9, holopuni: 3.2 }, HAUT = 30, DERIVE = 25 * RAD;   // longueur jouee (m), vitesse moyenne de chaque pirogue (m/s), hauteur ou une etoile ne sert plus, rotation du vent pendant la traversee
  const duree = () => D / ALLURE[J.bateau];                                    // duree prevue, en secondes. T.vise : cap un peu au vent de la route, pour compenser la derive
  const ici = new Date(), deux = x => String(x).padStart(2, '0'); let choix = { route: '0', niveau: 0, langue: 0, simple: 1, ...lire('nuit', {}) }, date = `${ici.getFullYear()}-${deux(ici.getMonth() + 1)}-${deux(ici.getDate())}`, T = null, futur = null, compas = true;
  const degres = x => (x % 360 + 360) % 360, deg = v => v / RAD, ROSE = ['nord', 'nord-nord-est', 'nord-est', 'est-nord-est', 'est', 'est-sud-est', 'sud-est', 'sud-sud-est', 'sud', 'sud-sud-ouest', 'sud-ouest', 'ouest-sud-ouest', 'ouest', 'ouest-nord-ouest', 'nord-ouest', 'nord-nord-ouest'];
  const nomMaison = az => { const m = maisonDe(az); return m.nom + (m.quartier ? ' ' + m.quartier : ''); }, nomRose = az => ROSE[Math.round(degres(az) / 22.5) % 16];
  const nomEtoile = h => { const q = NOMS_ETOILES[h], n = q[O.langue] || q[2]; return n === q[2] ? n : `${n} (${q[2]})`; };
  const heure = ms => { const t = new Date(ms + T.tz * 36e5); return `${t.getUTCHours()} h ${deux(t.getUTCMinutes())}`; };

  function tracer(a, b) {                                                      // cap et longueur reels, d'une ile a l'autre
    const n = b[1] - a[1], e = (b[2] - a[2]) * Math.cos((a[1] + b[1]) / 2 * RAD); return { cap: degres(deg(Math.atan2(e, n))), arc: Math.hypot(e, n) };
  }
  const lieu = (x, z) => { const k = T.arc / D, lat = T.a[1] - z * k; return [lat, T.a[2] + x * k / Math.cos((T.a[1] + lat) / 2 * RAD)]; };
  function soir(j, a) {                                                        // instant ou le Soleil passe 15 degres sous l'horizon, ce soir-la
    const [an, mo, jo] = j.split('-').map(Number), d = new Date(Date.UTC(2000, mo - 1, jo, 12)); d.setUTCFullYear(an); let ms = d.getTime() - a[3] * 36e5; for (let k = 0; k < 200 && Astres.mobiles(ms, a[1], a[2]).soleil.haut > -15; k++) ms += 3e5; return ms;
  }
  // Meilleure etoile connue du moment : basse, vive, plutot devant, et qui ne glisse pas trop le long de l'horizon (une etoile qui culmine bas change vite de direction).
  // Rend { h, d } : l'etoile et la place ou la garder, en maisons depuis la proue. La precedente reste tant qu'elle mene au bon cap.
  function guide(ms, lat, lon, avant) {
    const A = Astres.matrice(ms, lat, lon), B = Astres.matrice(ms + 36e5, lat, lon), ou = (M, h) => Astres.position(Astres.mul(M, Astres.etoileJ2000(Astres.parHip.get(h), ms))), faux = (q, d) => Math.abs(deg(ang((q.az - d * 11.25 - T.vise) * RAD)));
    if (avant) { const q = ou(A, avant.h); if (q.haut > 3 && q.haut < HAUT && faux(q, avant.d) < 7) return avant; }
    let best = null, c0 = 1e9; for (const k of Object.keys(NOMS_ETOILES)) { const h = +k, q = ou(A, h); if (q.haut < 3 || q.haut > HAUT - 3) continue; const x = deg(ang((q.az - T.vise) * RAD)), e = Math.abs(x), d = Math.round(x / 11.25), glisse = Math.abs(deg(ang((ou(B, h).az - q.az) * RAD))), c = Math.min(e, 225 - e) + ETOILES[Astres.parHip.get(h) * 7 + 2] / 100 * 8 + (q.haut > 22 ? 12 : 0) + faux(q, d) * 4 + glisse * 4; if (c < c0) { c0 = c; best = { h, d }; } } return best;
  }
  function place(d) {                                                          // ou garder l'etoile par rapport a la pirogue
    const n = Math.abs(d), c = d > 0 ? 'droite' : 'gauche', m = x => x > 1 ? x + ' maisons' : 'une maison';
    return n === 0 ? 'droit devant' : n < 7 ? `devant, ${m(n)} à ${c}` : n < 10 ? `sur le côté ${d > 0 ? 'droit' : 'gauche'}` : n < 16 ? `derrière, ${m(16 - n)} à ${c}` : 'droit derrière';
  }
  function plan() {                                                            // etoiles a suivre, dans l'ordre, si l'on tient la route
    const r = [], N = NIVEAUX[choix.niveau], U = duree(); let g = null; for (let t = 0; t <= U * 1.4; t += 5) { const k = Math.min(1, t / U) * D, ms = T.debut + t * 1000 * N.rythme, [la, lo] = lieu(Math.sin(T.cap * RAD) * k, -Math.cos(T.cap * RAD) * k), n = guide(ms, la, lo, g); if (n && n !== g) r.push({ ...n, ms }); g = n || g; } return r;
  }
  function croix(ms, lat, lon) { const a = Astres.etoile(61084, ms, lat, lon), b = Astres.etoile(60718, ms, lat, lon); return Math.min(a.haut, b.haut) > 4; }

  // ---------- cartes ----------
  const ditConduite = () => choix.simple ? 'L’équipage règle la voile, la rame et le poids. Toi, tu lis les étoiles et tu choisis la direction, dès le départ. En moyen et difficile, il se guide sur le vent, qui tourne : corrige.' : 'Tu fais tout : voile, rame, équipage et étoiles.';
  function choisir() {
    const o = (v, t) => `<option value="${v}"${v === choix.route ? ' selected' : ''}>${t}</option>`;
    carte(`<h2>Naviguer de nuit</h2><p>Pas de boussole. Une étoile basse montre toujours la même direction : garde-la à la même place, et change quand elle monte trop ou glisse de côté.</p>
      <div class=champs><label>Route<select data-n-route><optgroup label="Traversées">${ROUTES.map((r, i) => o(String(i), `${ILES[r[0]][0]} vers ${ILES[r[1]][0]}`)).join('')}</optgroup><optgroup label="Grande traversée de nuit">${LIBRES.map(k => o('l' + k, 'Autour de ' + ILES[k][0])).join('')}</optgroup></select></label>
      <label>Nuit du<input type=date data-n-date value="${date}" min="1000-01-01" max="2500-12-31"></label><label>Noms<select data-n-langue>${['Hawaï', 'Tahiti', 'Français'].map((x, i) => `<option value=${i}${i === choix.langue ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label>Conduite<select data-n-simple>${['Complète', 'Simple'].map((x, i) => `<option value=${i}${i === choix.simple ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>
      <p class=ditN>${ditConduite()}</p>
      <div class=niveaux>${NIVEAUX.map((n, i) => `<button data-n-niveau=${i}${i === choix.niveau ? ' class=vu' : ''}><b>${n.nom}</b><span>${n.dit}</span></button>`).join('')}</div>
      <div class=rang><button data-menu>Menu</button></div>
      <small>Lignes d’étoiles et compas : enseignement de Nainoa Thompson et de la Polynesian Voyaging Society. Étoiles : HYG 4.1, David Nash (CC BY-SA 4.0). Figures : Stellarium (CC BY-SA). Distances raccourcies pour le jeu.</small>`, 'large nuitee');
  }
  function preparer() {
    const libre = choix.route[0] === 'l'; if (libre) { const k = ILES[choix.route.slice(1)] ? choix.route.slice(1) : 'tahiti'; O.langue = choix.langue; return J.libre(k === 'mangareva' ? 'Gambier' : ILES[k][0], soir(date, ILES[k])), libreN = true, conduite(); }
    const r = libre ? null : ROUTES[+choix.route] || ROUTES[0], a = ILES[libre ? choix.route.slice(1) : r[0]] || ILES.tahiti, b = r && ILES[r[1]];
    const avant = T; T = { a, b, tz: a[3], vent: r ? r[2] : 60, ...(b ? tracer(a, b) : { cap: 330, arc: 1 }) }; T.vise = T.cap + (ang((T.vent - T.cap) * RAD) > 0 ? 1 : -1); T.debut = soir(date, a); O.langue = choix.langue;
    T.plan = plan(); const milles = Math.round(T.arc * 60), fin = T.debut + duree() * 1000 * NIVEAUX[choix.niveau].rythme, l = Astres.mobiles(T.debut, a[1], a[2]).lune, sud = croix(T.debut, a[1], a[2]) ? 0 : croix(fin, ...lieu(Math.sin(T.cap * RAD) * D, -Math.cos(T.cap * RAD) * D)) ? 1 : 2;
    carte(`<h2>${a[0]} vers ${b[0]}</h2><p>Cap : maison <b>${nomMaison(T.cap)}</b>, vers le ${nomRose(T.cap)}. En vrai, ${milles} milles ; ici, environ ${Math.round(duree() / 60 + .4)} minutes.</p>
      <p>Tes étoiles, dans l’ordre :</p><ol class=guides>${T.plan.map(q => `<li><b>${nomEtoile(q.h)}</b><span>${place(q.d)}, à partir de ${heure(q.ms)}</span></li>`).join('')}</ol>
      <p>${sud === 2 ? 'La Croix du Sud reste couchée cette nuit pendant la traversée.' : `Perdu ? ${sud ? 'Quand la Croix du Sud sera levée, p' : 'P'}rolonge sa grande barre quatre fois et demie vers le bas : le sud est juste dessous, sur l’horizon.`}${l.haut > 0 && l.part > .5 ? ' La Lune est forte : elle efface les petites étoiles.' : ''} Le vent tourne pendant la nuit : ne te fie pas à lui.</p>
      <div class=rang><button class=fort data-n-partir>C’est parti</button><button data-n-choix>Changer</button><button data-menu>Menu</button></div>`); futur = T; T = avant;   // la traversée en cours reste intacte tant qu'on n'est pas parti
  }
  // ---------- traversee ----------
  const LECON = { t: '', nuit: true, r: '', intro: '', init: {}, et: [{ get d() { return but(); }, f: suivre }], ventDe: t => T.vent * RAD + T.sens * DERIVE * Math.min(1, t / duree()), barreur, fin: arrivee, heure: () => heure(O.ms) };
  function partir() {
    T = futur || T; libreN = false; const N = NIVEAUX[choix.niveau], cote = ang((T.vent - T.cap) * RAD) > 0 ? 1 : -1; T.N = N; T.sens = Math.random() < .5 ? -1 : 1; T.sens = window.__sensVent || T.sens; T.g = T.tenu = null; T.trop = 0; T.vu = false; T.mini = 1e9; T.t = 9; compas = true;
    LECON.t = `${T.a[0]} vers ${T.b[0]}`; LECON.sansJauge = choix.niveau === 2; T.simple = !!choix.simple; LECON.init = { cap: (T.cap + (T.simple ? decale() : 0)) * RAD, bout: cote, vent: 6, ventDe: T.vent * RAD, ecoute: .3, ecoute2: .3, vx: 2, equip: .4, pale: .5 };
    { const R = T.b[4] ? 230 : 130, k = T.b[4] ? .3 : 2.1, d = D + R; T.R = R; T.ix = Math.sin(T.cap * RAD) * d; T.iz = -Math.cos(T.cap * RAD) * d; T.terre = [T.b[4] ? 4 : 0, T.ix, T.iz, k]; const t = T; if (T.b[4]) J.reel.silhouette(T.b[0], R).then(g => { if (g) t.terre[0] = g; }); }
    J.commencer(J.index); conduite(); if (T.simple) avis('Tourne la pirogue pour trouver ton cap', 7); Object.assign(O, { actif: true, lumiere: true, accent: N.accent, traces: N.traces, noms: N.noms, compas: N.compas, rythme: N.rythme, ms: T.debut, lat: T.a[1], lon: T.a[2] }); nuit.ecrire(); monde.large(true); monde.terre(null); feux.visible = false; document.body.classList.add('nuit'); $('bCompas').hidden = !N.compas; etat(); regarder();
  }
  function barreur(s, main, dt) {                                              // en facile, garde le cap laisse par le joueur
    if (choix.simple) return piloter(s, dt); if (choix.niveau) return false; if (s.shunt || s.vire) { T.tenu = null; return false; } if (main || T.tenu == null) { T.tenu = s.cap + s.giration * .8; return !main; }
    s.pale += borne(borne(.5 - .5 * s.bout * borne(ang(T.tenu - s.cap) * 4 - s.giration * 2, -1, 1), 0, 1) - s.pale, -dt * 1.4, dt * 1.4); return true;
  }
  // Grande traversée de nuit, sur la vraie carte : memes aides du ciel, selon le niveau choisi
  function aides() { const N = NIVEAUX[choix.niveau]; O.langue = choix.langue; Object.assign(O, { accent: N.accent, traces: N.traces, noms: N.noms, rythme: 30 }); nuit.ecrire(); $('bCompas').hidden = !N.compas; etat(); }
  const regarder = () => { C.oa = 0; C.oe = -.17; C.ciel = .2; };
  const etat = () => { O.compas = compas ? NIVEAUX[choix.niveau].compas : 0; $('bCompas').setAttribute('aria-pressed', compas); };
  function but() {
    if (!T) return ''; if (T.vu) return `Terre ! ${T.b[0]} est en vue : va vers les feux`;
    const m = `Cap ${nomMaison(T.cap)}, ${nomRose(T.cap)}.`; if (choix.niveau === 2 || !T.g) return m; const n = nomEtoile(T.g.h); return choix.niveau ? `${m} Suis ${n}` : `${m} Garde ${n} ${place(T.g.d)}`;
  }
  function suivre() {                                                          // a chaque pas : terre en vue, arrivee, ou ile depassee
    const s = J.s, L = J.L, d = Math.hypot(T.ix - s.x, T.iz - s.z) - T.R, c = T.cap * RAD, long = s.x * Math.sin(c) - s.z * Math.cos(c), cote = s.x * Math.cos(c) + s.z * Math.sin(c);
    L.j = borne(long / D, 0, .99); T.mini = Math.min(T.mini, d);
    if (!T.vu && d < T.N.vue) { T.vu = true; T.ecart = cote; monde.terre(...T.terre); feux.visible = true; for (const [i, f] of feux.children.entries()) { const a = Math.atan2(s.x - T.ix, s.z - T.iz) + (i - 1) * .22; f.position.set(T.ix + Math.sin(a) * T.R * .82, 5 + i % 2 * 2, T.iz + Math.cos(a) * T.R * .82); } }
    if (T.vu && (d < 45 || long > D + 30)) return true;
    if (!T.vu && (long > D + 120 || Math.abs(cote) > 900 || long < -500) || T.vu && d > T.N.vue + 250) { manquee(cote); } return false;
  }
  const temps = x => `${Math.floor(x / 60)} min ${deux(Math.floor(x % 60))} s`, milles = c => { const n = Math.max(1, Math.round(Math.abs(c) / D * T.arc * 60)); return n + (n > 1 ? ' milles' : ' mille'); };
  function arrivee() {
    const k = `${choix.route}-${choix.niveau}${T.simple ? 's' : ''}`, r = lire('traversees', {}), t = J.L.t, nv = !r[k] || t < r[k]; if (nv) { r[k] = t; garder('traversees', r); } const s = choix.niveau < 2;
    carte(`<h2>${T.b[0]} !</h2><p>Tu as trouvé l’île aux étoiles, niveau ${NIVEAUX[choix.niveau].nom.toLowerCase()}, en <b>${temps(t)}</b>${nv ? '' : ` (record : ${temps(r[k])})`}.</p><p>Écart à la route quand la terre est apparue : ${milles(T.ecart)} à ${T.ecart > 0 ? 'droite' : 'gauche'}.</p>
      <div class=rang>${s ? `<button class=fort data-n-niveau=${choix.niveau + 1}>Essayer en ${NIVEAUX[choix.niveau + 1].nom.toLowerCase()}</button>` : ''}<button ${s ? '' : 'class=fort '}data-n-choix>Autre traversée</button><button data-menu>Menu</button></div>`);
  }
  function manquee(cote) {
    J.L.e = 1; carte(`<h2>L’île t’a échappé</h2><p>Tu es passé à environ <b>${milles(cote)}</b> trop à ${cote > 0 ? 'droite' : 'gauche'} de la route.</p><p>${choix.niveau === 2 ? 'Avant de partir, retiens la place de chaque étoile autour de la pirogue.' : 'Vérifie souvent la place de l’étoile : la pirogue change de cap dès que le vent ou la voile bouge.'} Pense aussi à la dérive : le vent te pousse un peu de côté.</p>
      <div class=rang><button class=fort data-n-refaire>Recommencer</button><button data-n-choix>Changer</button><button data-menu>Menu</button></div>`);
  }
  // feux allumes sur le rivage
  const feux = new THREE.Group(); { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,235,180,1)'); d.addColorStop(.15, 'rgba(255,170,70,.9)'); d.addColorStop(.45, 'rgba(255,110,30,.22)'); d.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); const m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); for (let i = 0; i < 3; i++) { const f = new THREE.Sprite(m); f.scale.setScalar(16); feux.add(f); } feux.visible = false; J.scene.add(feux); }

  // ---------- conduite simple : l'equipage regle voile, rame et poids ; le joueur choisit la direction ----------
  // Q.tenu : cap demande. En moyen et difficile, l'equipage garde l'angle avec le vent : le vent tourne, le cap derive, et les etoiles le montrent.
  const Q = { tenu: null, vent: 0, sens: 0, force: 0, autre: false, reg: 0, ideal: .4 }, PRES = 48, DOS = 160; let libreN = false, regard = 0, avisT = 0;   // PRES, DOS : limites de l'angle avec le vent, en degres
  const simple = () => !!(choix.simple && (T || libreN)), tour2 = a => (a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  function decale() {                                                          // cap de depart faux de 30 a 45 degres, sur un angle ou la voile pousse
    const d = 30 + Math.random() * 15, ok = x => { const a = Math.abs(deg(ang((T.vent - T.cap - x) * RAD))); return a > 60 && a < 150; }, v = Math.random() < .5 ? d : -d; return ok(v) ? v : ok(-v) ? -v : v / 2;
  }
  function piloter(s, dt) {
    if (s.chavire) return true; s.equipAuto = true; const v = s.ventDe, c = s.bout, proa = !s.virer;
    if (Q.tenu == null) { Q.tenu = s.cap; Q.vent = v; } if (T && choix.niveau) Q.tenu = ang(Q.tenu + ang(v - Q.vent)); Q.vent = v;
    if (s.shunt || s.vire) { avis(proa ? 'L’équipage change de bout' : 'L’équipage vire de bord', 1); Q.sens = Q.force = 0; return true; }
    const angle = a => deg(ang(v - a)) * c;                                    // positif : meme bord que maintenant
    if (Q.sens && !Q.autre) {
      const n = ang(Q.tenu + Q.sens * dt * 14 * RAD), r = angle(n), face = r < PRES && r > -90 && Q.sens * c > 0, dos = proa && (r > DOS || r <= -90) && Q.sens * c < 0;
      if (face || dos) { Q.force += dt; avis(`${face ? 'Face au vent' : 'Dos au vent'} : garde appuyé pour changer de bord`, 1); if (Q.force > 2.2) { Q.tenu = ang(v + c * (face ? 65 : 150) * RAD); Q.autre = true; Q.sens = Q.force = 0; } }
      else { Q.force = 0; if (ang(n - s.cap) * Q.sens < 30 * RAD) Q.tenu = n; }
    } else Q.force = 0;
    let r = angle(Q.tenu), but = Q.tenu, lache = false; const reel = angle(s.cap); if (r > 0) Q.autre = false;
    if (Q.autre && proa) { but = v - c * 90 * RAD; lache = true; if (reel > 60 && reel < 125 && s.ecoute < .25) $('shunt').click(); }
    else if (Q.autre && r > -100 && !(s.rate > 0) && refusVire(s) === '') $('shunt').click();
    else if (Math.abs(r) < PRES || proa && r < 0 && r > -90) but = v - c * PRES * RAD; else if (proa && (r > DOS || r < 0)) but = v - c * DOS * RAD;
    const e = proa ? ang(but - s.cap) : tour2(but - v) - tour2(s.cap - v);    // une pirogue qui vire fait le tour sans passer face au vent
    s.pale += borne(borne(.5 - .5 * c * borne(e * 4 - s.giration * 2, -1, 1), 0, 1) - s.pale, -dt * 1.4, dt * 1.4);
    if ((Q.reg -= dt) <= 0) { Q.reg = .1; Q.ideal = (s.pahi ? reglagePahi : s.holo ? reglageHolo : meilleurReglage)(s.m.va, Math.abs(s.m.beta)).ideal; }
    const danger = s.pahi ? s.m.hauteur > -.06 : s.holo ? s.m.enfonce > .75 : s.gite > 15 * RAD, x = lache || danger ? 0 : Q.ideal; s.ecoute += borne(x - s.ecoute, -dt * .6, dt * .3); if (s.pahi) s.ecoute2 = s.ecoute; return true;
  }
  // affichage reduit : direction, consigne, menu replie
  { const st = document.createElement('style'); st.textContent = `
#tourneN{position:fixed;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom));padding:0 calc(16px + env(safe-area-inset-right)) 0 calc(16px + env(safe-area-inset-left));display:none;justify-content:space-between;pointer-events:none}.jeu.simple #tourneN{display:flex}
#tourneN button{pointer-events:auto;touch-action:none;width:84px;height:84px;border-radius:50%;padding:0;display:grid;place-items:center;background:rgba(4,38,46,.6)}#tourneN button.on{background:#68f0c8;color:#04262e}#tourneN svg{width:38px;height:38px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#avisN{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(116px + env(safe-area-inset-bottom));background:#fff;color:#04262e;font-weight:600;font-size:15px;line-height:1.25;border-radius:12px;padding:7px 13px;width:max-content;max-width:min(340px,calc(100vw - 40px));text-align:center;pointer-events:none}body:not(.jeu) #avisN,body:not(.simple) #avisN{display:none}
.jeu.simple #bas,.simple #conseil,.simple #vents,.simple #titre,.simple #outils #bAide{display:none!important}
.simple #haut{width:min(300px,calc(100vw - 84px))}.simple #mission{display:flex;flex-wrap:wrap;gap:0 10px;align-items:baseline;padding:6px 12px;border-radius:12px;background:rgba(4,38,46,.8);width:auto;max-width:100%}.simple #mission .l{order:2}.simple #but{flex:1 1 0;font-size:14px;line-height:1.25;margin:0}.simple #chrono{font-size:13px;opacity:.8}.simple #mission .barre{order:3;flex:0 0 100%;height:3px;margin-top:5px}
.simple #outils{flex-direction:column;align-items:flex-end}.simple #outils button{display:none}.simple #outils #bPlus{display:grid;place-items:center;width:44px;padding:0;background:rgba(4,38,46,.6)}.simple #outils #bPlus svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}.simple #outils.ouvert button:not([hidden]){display:block;background:#0b3a45}.simple #outils.ouvert #bPlus{display:grid}
.simple #cadranN{width:min(190px,36vh);height:min(190px,36vh)}.ditN{font-size:15px!important}
@media(max-width:560px){.simple #cadranN{right:50%!important;transform:translateX(50%);bottom:calc(14px + env(safe-area-inset-bottom));width:150px!important;height:150px!important}.simple #avisN{bottom:calc(176px + env(safe-area-inset-bottom))}#tourneN button{width:76px;height:76px}}
@media(max-height:560px) and (min-width:561px){#carte.nuitee{padding:14px 20px;gap:9px}#carte.nuitee h2{font-size:22px}#carte.nuitee p{font-size:14px!important;line-height:1.3}.nuitee .champs{flex-wrap:nowrap}.nuitee .champs select,.nuitee .champs input{font-size:14px;padding:4px 6px}}`; document.head.append(st); }
  const tourneN = document.createElement('div'), avisN = document.createElement('p'), bSimple = document.createElement('button'); tourneN.id = 'tourneN'; avisN.id = 'avisN'; avisN.hidden = bSimple.hidden = true; avisN.setAttribute('role', 'status'); bSimple.id = 'bSimple'; bSimple.textContent = 'Conduite simple';
  tourneN.innerHTML = [['gauche', 'M19 18v-4a6 6 0 0 0-6-6H5M9 4 5 8l4 4'], ['droite', 'M5 18v-4a6 6 0 0 1 6-6h8M15 4l4 4-4 4']].map(q => `<button aria-label="Tourner à ${q[0]}"><svg viewBox="0 0 24 24"><path d="${q[1]}"/></svg></button>`).join('');
  $('voile').before(tourneN, avisN); $('bCompas').after(bSimple);
  const virage = v => { Q.sens = v; [...tourneN.children].forEach((b, i) => b.classList.toggle('on', v === (i ? 1 : -1))); };
  [...tourneN.children].forEach((b, i) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); virage(i ? 1 : -1); }); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(x, () => virage(0)); b.addEventListener('contextmenu', e => e.preventDefault()); });
  function avis(t, d) { if (avisN.textContent !== t) avisN.textContent = t; avisN.hidden = false; avisT = d; }
  function conduite() { document.body.classList.toggle('simple', simple()); bSimple.hidden = !(T || libreN); bSimple.setAttribute('aria-pressed', !!choix.simple); if (simple() && T) T.simple = true; Object.assign(Q, { tenu: null, force: 0, autre: false, reg: 0 }); regard = 0; virage(0); avisN.hidden = true; }
  bSimple.onclick = () => { choix.simple = choix.simple ? 0 : 1; garder('nuit', choix); conduite(); $('outils').classList.remove('ouvert'); $('bPlus').setAttribute('aria-expanded', false); };
  // clavier : fleches gauche et droite pour tourner, haut et bas pour lever les yeux. Les autres touches de manoeuvre sont sans effet.
  addEventListener('keydown', e => {
    if (!simple() || !$('voile').hidden || e.ctrlKey || e.metaKey || !/^(Arrow(Up|Down|Left|Right)|Space|Key[QEWS])$/.test(e.code)) return; if (e.code === 'Space' && e.target.closest?.('button')) return void e.stopImmediatePropagation();
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'ArrowLeft') virage(-1); else if (e.code === 'ArrowRight') virage(1); else if (e.code === 'ArrowUp') regard = 1; else if (e.code === 'ArrowDown') regard = -1;
  }, true);
  addEventListener('keyup', e => { if (e.code === 'ArrowLeft' && Q.sens < 0 || e.code === 'ArrowRight' && Q.sens > 0) virage(0); if (e.code === 'ArrowUp' || e.code === 'ArrowDown') regard = 0; }); addEventListener('blur', () => { regard = 0; virage(0); });
  let rose = null; J.scene.traverse(o => { if (o.geometry?.type === 'RingGeometry' && o.geometry.parameters.outerRadius === 17) rose = o; });   // cercle du vent pose sur l'eau, dans monde.js

  function maj(dt) {                                                           // une fois par image
    if (avisT > 0 && (avisT -= dt) <= 0) avisN.hidden = true; if (!O.actif) return; const s = J.s; if (simple()) { if (dt && regard) C.ciel = borne(C.ciel + regard * dt * .6, 0, 1.45); if (dt && !T) piloter(s, dt); if (rose) rose.visible = false; } if (!T) { const c = $('cadranN'), v = O.compas === 2 && O.sombre; c.hidden = !v; aidesT = (aidesT + 1) % 3; if (v && !aidesT) nuit.cadran(c, s, null); return; } [O.lat, O.lon] = lieu(s.x, s.z); if (feux.visible) feux.children.forEach((f, i) => f.scale.setScalar(15 + 1.5 * Math.sin(O.ms / 1000 / O.rythme * (9 + i * 2))));
    T.t += dt; if (T.t > .5) { T.t = 0; T.g = guide(O.ms, O.lat, O.lon, T.g) || T.g; const c = $('cadranN'); c.hidden = O.compas !== 2; if (!c.hidden) nuit.cadran(c, s, T.vise * RAD); }
    else if (O.compas === 2) { T.k = (T.k || 0) + 1; if (T.k % 3 === 0) nuit.cadran($('cadranN'), s, T.vise * RAD); }
  }
  let aidesT = 0;
  function quitter() { O.actif = false; libreN = false; $('bCompas').hidden = $('cadranN').hidden = true; const t = T; T = null; conduite(); if (!t) return; monde.large(false); monde.terre(null); feux.visible = false; document.body.classList.remove('nuit'); }
  $('bCompas').onclick = () => { compas = !compas; etat(); T.t = 9; };
  $('carte').addEventListener('change', e => { const q = e.target.dataset; if ('nRoute' in q) choix.route = e.target.value; else if ('nLangue' in q) choix.langue = +e.target.value; else if ('nSimple' in q) { choix.simple = +e.target.value; $('carte').querySelector('.ditN').textContent = ditConduite(); conduite(); } else if ('nDate' in q) { if (e.target.value) date = e.target.value; } else return; garder('nuit', choix); });
  $('carte').addEventListener('click', e => { const b = e.target.closest('button'), q = b?.dataset; if (!q) return; if ('nNiveau' in q) { choix.niveau = +q.nNiveau; garder('nuit', choix); preparer(); } else if ('nChoix' in q) choisir(); else if ('nPartir' in q || 'nRefaire' in q) partir(); });
  return { LECON, choisir, maj, quitter, regarder, aides, get enCours() { return !!T; }, essai: { get T() { return T; }, get futur() { return futur; }, Q, piloter, tourner(v) { Q.sens = v; }, choix, preparer, partir, place, guide, NIVEAUX, ROUTES, set date(d) { date = d; } } };
}

// Chiffres de docs/echelles.md : node outils/echelles.js   (lit le vrai moteur météo et les vraies îles du jeu, ne modifie rien)
const fs = require('fs'), vm = require('vm'), R = __dirname + '/../sources/', lire = f => fs.readFileSync(R + f, 'utf8');
const V = class { constructor(...a) { this.a = a; } set() { } }, ctx = vm.createContext({ console, Math, THREE: { Vector2: V, Vector3: V, Vector4: V } });
vm.runInContext(['physique/inertie.js', 'physique/simulation.js', 'carte/position.js', 'carte/carte_donnees.js', 'carte/passes_courants.js', 'meteo/vagues.js', 'meteo/meteo.js', 'meteo/iles_meteo.js'].map(lire).join('\n') + `
;const REEL={MAILLE:6};globalThis.T={CARTE,creerMeteo,creerIlesMeteo,doux,borne,houleEn,MER};`, ctx);
const { CARTE, creerMeteo, creerIlesMeteo, doux, borne } = ctx.T, ligne = (...a) => console.log(a.map(x => String(x).padStart(13)).join(''));

// ---------- 1. durées : v = vitesse sur l'eau (m/s), L = distance réelle de côte à côte (m) ----------
const v = 4, actuel = d => { const j = d / 10; return 10 * (1 + 4 * doux(450, 650, j)); };              // d : distance réelle à la côte ; rend l'accélération par rapport au réel
const continu = (a, max) => d => borne(d / a, 1, max), dureeMin = (L, k, pres) => { let t = 0; const dx = 5; for (let x = pres; x < L - pres; x += dx) t += dx / (v * k(Math.min(x, L - x))); return t / 60; };
console.log('Durées en minutes, à 4 m/s (8 nœuds), de 200 m d’une côte à 200 m de l’autre'); ligne('trajet', 'km', 'réel (h)', 'actuel', 'a=200 x50', 'a=200 x100', 'a=150 x60');
for (const [n, km] of [['Moorea', 14], ['Hiva Oa', 132.4], ['Bora Bora', 246.1], ['Rangiroa', 302.8]]) ligne(n, km, (km * 1000 / v / 3600).toFixed(1), ...[actuel, continu(200, 50), continu(200, 100), continu(150, 60)].map(k => dureeMin(km * 1000, k, 200).toFixed(1)));
console.log('Passe de 1 km : actuel', (100 / v).toFixed(0), 's ; 1/1 sans accélération', (1000 / v).toFixed(0), 's. Lagon de 5 km : actuel', (500 / v / 60).toFixed(1), 'min ; 1/1', (5000 / v / 60).toFixed(0), 'min ; a=200, à mi-lagon 2,5 km :', dureeMin(5000, continu(200, 50), 10).toFixed(1), 'min');

// ---------- 2. taille vue de Moorea (sommet 1 207 m, rayon moyen 6,5 km), œil à 3 m ----------
const RT = 6371000 * 1.15, H = 1207, r = 6500, oeil = 3, deg = x => (x * 180 / Math.PI).toFixed(2), PX = 720 / 2 / Math.tan(24 * Math.PI / 180);
const cache = d => { const h = Math.sqrt(2 * RT * oeil); return d > h ? (d - h) ** 2 / (2 * RT) : 0; };   // hauteur cachée par la courbure, réfraction comprise
console.log('\nMoorea à l’approche, d = distance réelle à la côte (km). Hauteur vue en degrés'); ligne('d', 'cachée (m)', 'réel', 'actuel', 'écart px', 'A : échelle', 'A : rayon', 'A : au centre');
for (const d of [60, 40, 20, 14, 10, 8, 6, 4, 2, 1]) { const D = d * 1000 + r, reel = (H - cache(D)) / D, act = H / D, s = borne(1 + 9 * (10 - d) / 9, 1, 10), rj = r / 10 * s, c = D / 10; ligne(d, Math.round(cache(D)), deg(reel), deg(act), ((act - reel) * PX).toFixed(1), 'x' + s.toFixed(1), Math.round(rj), Math.round(c) + (rj > c ? ' DEDANS' : '')); }
const portee = h => ((Math.sqrt(2 * RT * oeil) + Math.sqrt(2 * RT * h)) / 1000).toFixed(0); console.log('Portée géométrique (km) : Tahiti 2241 m', portee(2241), '; Moorea', portee(1207), '; Bora Bora 727 m', portee(727), '; atoll, cocotiers 15 m', portee(15));
console.log('Réduction autour de l’œil : ligne d’eau trop basse de', [10, 5, 2].map(d => `${d} km : ${((3 / (d * 100) - 3 / (d * 1000)) * PX).toFixed(1)} px à 1/10`).join(' ; '));

// ---------- 3. ombre de vent de Moorea, alizé, 10 h, vrai moteur météo ----------
const reel = { iles: CARTE.iles.map(d => ({ ...d, etat: 0, r: Math.max(...d.c.map((q, i) => i % 2 ? 0 : Math.hypot(q, d.c[i + 1]))) })) }, ilesM = creerIlesMeteo(reel), O = ilesM.ronds.filter(q => q.nom === 'Moorea');
console.log('\nMoorea pour la météo :', O.map(q => `rayon ${Math.round(q.r)} m, sommet ${q.H} m (jeu) = ${(q.r / 100).toFixed(1)} km, ${q.H * 10} m réels`).join(' ; '));
const moteur = iles => { const M = creerMeteo(iles); M.p.raf = 0; M.pas(1e-4, { x: 0, z: 0 }); return M; }, I = O[0], M0 = moteur([I]), vent = (M, q, d, k) => {   // moyenne sur 60 s et sur le tiers central du sillage, sans la brise, pour ne garder que l'abri
  let m = 0, n = 0; const c = q.r + d * k; M.p.brise = 0; for (let t = 0; t < 60; t += 3) for (const e of [-.3, -.15, 0, .15, .3]) { M.t = t; m += M.vent(q.x + M.dir.x * c - M.dir.z * e * q.r, q.z + M.dir.z * c + M.dir.x * e * q.r, {}).v / M.U; n++; } return m / n; };
const gros = s => { const q = { ...I, r: I.r * s, H: I.H * s }; return [moteur([q]), q]; };
console.log('Vent juste sous le vent (part du vent du large), d = distance réelle à la côte'); ligne('d km', 'actuel', 'C : réel/10', 'A : dessin', '1/1 brut');
for (const d of [1, 2, 5, 10, 20, 40]) { const s = borne(1 + 9 * (10 - d) / 9, 1, 10), [Ma, qa] = gros(s), [Mb, qb] = gros(10); ligne(d, ...[vent(M0, I, d * 1000, .1), vent(M0, I, d * 1000, .1), vent(Ma, qa, d * 1000, .1), vent(Mb, qb, d * 1000, 1)].map(x => (100 * x).toFixed(0) + ' %')); }
console.log('A : dessin = calcul sur la taille affichée. 1/1 brut = île dix fois plus grande dans le moteur d’aujourd’hui, sans adapter ses constantes en mètres.');

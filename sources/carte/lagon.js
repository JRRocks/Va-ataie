
// Le lagon d'origine (monde.js), vu par la météo : mêmes ronds que iles_meteo.js, pour la navigation libre sans la carte réelle.
// Dessiné à sa vraie taille : position du jeu = position en mètres. Lieu : Tahiti (origine de position.js), pour le Soleil et les étoiles.
// Les quatre îlots (moins de 60 m) sont trop petits pour changer le vent ou la houle : on les laisse de côté, comme sur la carte réelle.
const HOULE_LAGON = .3;                                              // le récif arrête l'essentiel de la houle du large
const DEPART_LAGON = { x: 0, z: -500, caps: [330, 345, 0, 15, 30] };     // hors de l'ombre de vent des îles par alizé, cap au nord en eau libre
function creerLagon(monde) {
  const iles = [];
  monde.obstacles.forEach((o, i) => {
    const r = o[2] / .93; if (r < 100) return; const p = monde.decor[i].geometry.attributes.position; let H = 0; for (let k = 0; k < p.count; k++) H = Math.max(H, p.getY(k));
    iles.push({ nom: 'Lagon', x: o[0], z: o[1], r: o[2], H, haute: true, passe: null, alt: (x, z) => Math.hypot(x - o[0], z - o[1]) < o[2] + 40 ? 1 : -9 });
  });
  return { iles, poser(M) { M.iles.length = M.passes.length = 0; M.iles.push(...iles); } };   // sans changer de tableau : le moteur météo garde le sien
}

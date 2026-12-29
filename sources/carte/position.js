
// Position du jeu <-> position réelle. Aucune dépendance. Voir docs/decisions.md (interface avec la navigation aux étoiles).
// Jeu : mètres, origine Papeete, x = est, z = sud. Projection de Mercator à 1/10 : tous les caps réels (loxodromies) sont conservés.
const POSITION = (() => {
  const LAT0 = -17.535, LON0 = -149.5696, K = 6371008.8 * Math.cos(LAT0 * Math.PI / 180) / 10, D = Math.PI / 180, M = la => Math.log(Math.tan(Math.PI / 4 + la * D / 2)), M0 = M(LAT0);
  return {
    ECHELLE: 10,
    versReel: (x, z) => ({ lat: (2 * Math.atan(Math.exp(M0 - z / K)) - Math.PI / 2) / D, lon: LON0 + x / K / D }),
    versJeu: (lat, lon) => ({ x: K * (lon - LON0) * D, z: -K * (M(lat) - M0) }),
    kmReels: (x, z, d) => d * 10 / 1000 * Math.cos((2 * Math.atan(Math.exp(M0 - z / K)) - Math.PI / 2)) / Math.cos(LAT0 * D)   // longueur du jeu (m) -> km réels à cet endroit
  };
})();

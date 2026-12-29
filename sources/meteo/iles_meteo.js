
// Les vraies îles, vues par la météo : chaque île devient un rond, ou une file de ronds quand elle est allongée.
// Un rond : { nom, x, z, r, H, haute, passe, alt }. Positions sur la carte (voir position.js). Passes : passes_donnees.js.
function creerIlesMeteo(reel) {
  const ronds = [], passes = [], M = { iles: [], passes: [] };
  for (const I of reel.iles) {
    const n = I.c.length / 2, haute = I.s >= 12; let mx = 0, mz = 0, a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { mx += I.c[2 * i] / n; mz += I.c[2 * i + 1] / n; }
    for (let i = 0; i < n; i++) { const x = I.c[2 * i] - mx, z = I.c[2 * i + 1] - mz; a += x * x; b += x * z; c += z * z; }
    const t = .5 * Math.atan2(2 * b, a - c), ux = Math.cos(t), uz = Math.sin(t), P = []; for (let i = 0; i < n; i++) { const x = I.c[2 * i] - mx, z = I.c[2 * i + 1] - mz; P.push([x * ux + z * uz, -x * uz + z * ux]); }
    const bornes = (l, k) => [Math.min(...l.map(p => p[k])), Math.max(...l.map(p => p[k]))], [u0, u1] = bornes(P, 0), [v0, v1] = bornes(P, 1), q = (u1 - u0) / Math.max(v1 - v0, 1), nb = q < 1.7 ? 1 : Math.min(5, Math.round(q + .3)), l = (u1 - u0) / nb;
    const alt = (x, z) => { for (let i = 0; i < n; i++) if ((x - I.x - I.c[2 * i]) ** 2 + (z - I.z - I.c[2 * i + 1]) ** 2 < 4900) return 1; return -9; };
    const p = (typeof PASSES === 'undefined' ? [] : PASSES[I.n] || []).map(e => ({ x: I.x + I.ox + e[0], z: I.z + I.oz + e[1], a: e[2] * Math.PI / 180 })); passes.push(...p);
    for (let k = 0; k < nb; k++) {
      const S = P.filter(e => e[0] >= u0 + k * l - 1 && e[0] <= u0 + (k + 1) * l + 1); if (!S.length) continue; const [a0, a1] = bornes(S, 0), [b0, b1] = bornes(S, 1), u = (a0 + a1) / 2, v = (b0 + b1) / 2, r = nb === 1 ? Math.sqrt((u1 - u0) * (v1 - v0)) / 2 : Math.sqrt((b1 - b0) * (a1 - a0)) / 2;
      if (r > 55) ronds.push({ nom: I.n, ile: I, x: I.x + mx + u * ux - v * uz, z: I.z + mz + u * uz + v * ux, r, H: I.s, haute, passe: p[0] || null, alt });
    }
  }
  function sommet(R) {                                               // hauteur propre au rond, connue une fois l'île chargée
    const I = R.ile; R.vu = true; let m = 0; const pas = 3, x0 = (R.x - R.r - I.x - I.ox) / REEL.MAILLE, x1 = x0 + 2 * R.r / REEL.MAILLE, z0 = (R.z - R.r - I.z - I.oz) / REEL.MAILLE, z1 = z0 + 2 * R.r / REEL.MAILLE;
    for (let z = Math.max(0, z0 | 0); z < Math.min(I.h, z1); z += pas) for (let x = Math.max(0, x0 | 0); x < Math.min(I.w, x1); x += pas) m = Math.max(m, I.H[z * I.w + x]); if (m > 0) R.H = m / 10;
  }
  M.maj = G => {                                                     // garde les îles qui comptent ici, sans changer de tableau
    const L = []; for (const R of ronds) { const d = Math.hypot(R.x - G.x, R.z - G.z); if (d < Math.max(R.r * 9, R.haute ? 8500 : 5500)) L.push([d - R.r, R]); if (R.haute && !R.vu && R.ile.etat === 2) sommet(R); }
    L.sort((a, b) => a[0] - b[0]); M.iles.length = 0; for (const q of L.slice(0, 16)) M.iles.push(q[1]);
    M.passes.length = 0; for (const p of passes) if (Math.hypot(p.x - G.x, p.z - G.z) < 2600) M.passes.push(p);
  };
  M.ronds = ronds; M.modele = q => ronds.find(R => R.nom === (typeof q === 'string' ? q : q ? 'Ua Pou' : 'Mataiva'));   // îles seules et presque rondes : les phénomènes s'y lisent bien
  return M;
}

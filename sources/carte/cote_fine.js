// Côte et lagon au pas de 10 m réels (1 unité de carte), d'après Sentinel-2 : tahiti_fin.js, moorea_fin.js, bora_bora_fin.js. Complète les données à 60 m (relief) et 30 m (lagon) de l'île.
// Près de la pirogue, une fenêtre de N x N cases est envoyée à l'eau (eau.js : finA, finC, finP). Coordonnées locales : relatives au centre de l'île.
// P : la fenêtre, commune aux îles (une seule est affichée à la fois).
function creerCoteFine(F, monde, P) {
  const T = 64, N = 1024, nt = F.i.length, ou = new Int32Array(F.nw * F.nh).fill(-1); F.i.forEach((k, t) => { ou[k] = t; }); let S = null, C, R, K, cx = 1e9, cz = 1e9; const U = monde.U;
  const octets = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const M = {
    pret: false,
    async charger() {
      if (M.pret) return; const n = nt * T * T, q = new Uint8Array(await new Response(new Blob([octets(F.d)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      for (let k = 0; k < 3 * nt; k++) { const o = k * T * T; for (let j = 0, i = o; j < T; j++) for (let x = 0; x < T; x++, i++) q[i] += (x ? q[i - 1] : 0) + (j ? q[i - T] : 0) - (x && j ? q[i - T - 1] : 0); }   // chaque case était notée par rapport à ses voisines
      const im = await createImageBitmap(new Blob([octets(F.c)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; im.close();
      K = new Uint8Array(n * 3); for (let t = 0; t < nt; t++) { const X = t % F.cw * 80 + 8, Y = (t / F.cw | 0) * 80 + 8; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const a = ((Y + j) * c.width + X + i) * 4, b = (t * T * T + j * T + i) * 3; K[b] = d[a]; K[b + 1] = d[a + 1]; K[b + 2] = d[a + 2]; } }
      c.width = c.height = 1; S = q.subarray(0, n); C = q.subarray(n, 2 * n); R = q.subarray(2 * n, 3 * n); M.pret = true;
    },
    // rang d'une case, ou -1 hors de la bande côtière
    case(i, j) { if (i < 0 || j < 0 || i >= F.nw * T || j >= F.nh * T) return -1; const t = ou[(j >> 6) * F.nw + (i >> 6)]; return t < 0 ? -1 : t * T * T + (j & 63) * T + (i & 63); },
    bord(x, z) {                                                     // distance à la ligne de côte en unités, positive à terre ; null hors de la bande
      const u = x - F.x, v = z - F.z, i = Math.floor(u), j = Math.floor(v), a = M.case(i, j), b = M.case(i + 1, j), c = M.case(i, j + 1), d = M.case(i + 1, j + 1); if (a < 0 || b < 0 || c < 0 || d < 0) return a < 0 ? null : S[a] / 4 - 15; const f = u - i, g = v - j; return ((S[a] * (1 - f) + S[b] * f) * (1 - g) + (S[c] * (1 - f) + S[d] * f) * g) / 4 - 15;
    },
    dur(i, j) { const k = M.case(i, j); return k < 0 ? 0 : (R[k] & 32) || (R[k] & 7) > 3 ? 1 : 0; },      // récif qui arrête la pirogue
    lagon(x, z, o) { const k = M.case(Math.round(x - F.x), Math.round(z - F.z)); if (k < 0) return false; o.c = C[k] / 31; o.r = (R[k] & 7) / 7; o.e = (R[k] >> 3 & 3) / 3; o.o = M.dur(Math.round(x - F.x), Math.round(z - F.z)); return true; },
    couleur(x, z, o) { const k = M.case(Math.round(x - F.x), Math.round(z - F.z)); if (k < 0) return false; const r = K[3 * k] / 255, g = K[3 * k + 1] / 255, b = K[3 * k + 2] / 255; o.r = r * r; o.g = g * g; o.b = b * b; return true; },
    x: F.x, z: F.z,
    // Fenêtre autour de la pirogue (x, z : position locale). Rien à faire tant qu'on n'a pas bougé de 640 m réels.
    fenetre(x, z) {
      if (!P.tA) { P.A = new Uint8Array(N * N * 4); P.B = new Uint8Array(N * N * 4); const f = d => { const t = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; }; U.finA.value = P.tA = f(P.A); U.finC.value = P.tC = f(P.B); }
      const { A, B } = P;
      const i0 = (Math.round((x - F.x) / T) - N / T / 2) * T, j0 = (Math.round((z - F.z) / T) - N / T / 2) * T; if (P.ile === M && Math.abs(i0 - cx) < T && Math.abs(j0 - cz) < T) return; P.ile = M; cx = i0; cz = j0; A.fill(0); B.fill(0); let vu = 0;
      for (let b = 0; b < N / T; b++) for (let a = 0; a < N / T; a++) { const X = i0 / T + a, Y = j0 / T + b, t = X < 0 || Y < 0 || X >= F.nw || Y >= F.nh ? -1 : ou[Y * F.nw + X]; if (t < 0) continue; vu++; for (let j = 0; j < T; j++) { let k = (t * T + j) * T, o = ((b * T + j) * N + a * T) * 4; for (let i = 0; i < T; i++, k++, o += 4) { A[o] = C[k] * 8.2; A[o + 1] = (R[k] & 7) * 36; A[o + 2] = (R[k] >> 3 & 3) * 85; A[o + 3] = 255; B[o] = K[3 * k]; B[o + 1] = K[3 * k + 1]; B[o + 2] = K[3 * k + 2]; B[o + 3] = 255; } } }
      M.vu = vu; P.tA.needsUpdate = P.tC.needsUpdate = true;
    },
    // Place la fenêtre dans le dessin : ox, oz = position dessinée du centre de l'île, e = échelle
    placer(ox, oz, e) { U.finP.value.set(ox + (F.x + cx - .5) * e, oz + (F.z + cz - .5) * e, M.vu ? 1 / (N * e) : 0, 0); },
    cacher() { U.finP.value.z = 0; },
  };
  return M;
}

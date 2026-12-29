// Essai de l'eau : la même mer et la même pirogue, dessinées par le moteur actuel (à gauche du bouton) ou le nouveau. Rien d'autre du jeu.
import * as N from 'three/webgpu';
import { uniform } from 'three/tsl';
import { creerEau } from './eau.js';
import { creerCiel, copierBruit, creerCopie } from './scene.js';

const $ = i => document.getElementById(i), args = new URLSearchParams(location.search), leger = matchMedia('(pointer:coarse)').matches || innerWidth < 900;
const choix = { eau: args.get('eau') || 'nouvelle', lieu: args.get('lieu') || 'lagon', vent: +(args.get('vent') || 6) };
let finesse = Math.min(devicePixelRatio, leger ? 1.6 : 2);

// ---------- moteur actuel : mêmes réglages que jeu.js ----------
const rA = new THREE.WebGLRenderer({ canvas: $('vueA'), antialias: true, powerPreference: 'high-performance' }); rA.toneMapping = THREE.ACESFilmicToneMapping; rA.toneMappingExposure = 1.12; rA.shadowMap.enabled = true; rA.shadowMap.type = THREE.PCFSoftShadowMap;
const sA = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, .3, 9000), mir = new THREE.PerspectiveCamera(); cam.layers.enable(1); mir.layers.set(0); sA.fog = new THREE.FogExp2(0x86b4c8, .00019);
const lum = (T, sc) => { const sol = new T.DirectionalLight(0xffe6c0, 3.3), amb = new T.HemisphereLight(0xd2e8ff, 0x6f9c92, 1.7), k = leger ? 1024 : 2048; sol.castShadow = true; sol.shadow.mapSize.set(k, k); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 5, far: 60 }); sol.shadow.normalBias = .03; sol.shadow.bias = -.0006; sc.add(sol, sol.target, amb); sol.layers.enableAll?.(); amb.layers.enableAll?.(); return sol; };
const solA = lum(THREE, sA), monde = creerMonde(sA, leger), pir = creerPirogue(sA), cible = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }), plan = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .04)], biais = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
monde.U.refl.value = cible.texture; const airT = new THREE.DataTexture(new Uint8Array([61, 0, 128, 0]), 1, 1); airT.needsUpdate = true;

// ---------- pirogue sur sa route ----------
let s, t = 0, fin = 0;
function mer() {                                                      // mêmes ondes que le jeu ; au large, clapot selon le vent et houle de 120 m
  const U = choix.vent, large = choix.lieu === 'large', k = borne(.8 + U * .62, 1, 6.3); MER.lagon();
  if (large) { VAGUES.forEach((v, i) => { MER.o[i].a = i === 4 ? .34 * doux(6.5, 12, U) : v[0] * k; }); const q = 2 * Math.PI / 120; Object.assign(MER.o[5], { kx: q * .5, kz: -q * .87, w: Math.sqrt(9.81 * q), a: .45 }); } else MER.o.forEach((o, i) => { if (i < 5) o.a *= .55 + U * .075; });
  monde.U.large.value = large ? 1 : 0; airT.image.data[0] = Math.round(U / 25 * 255); airT.needsUpdate = true; monde.U.airT.value = airT; monde.U.vm.value = U; monde.U.avant.value.set(0, 1); monde.large(large);
}
function partir() { s = nouvelEtat({ x: choix.lieu === 'large' ? 0 : -60, z: choix.lieu === 'large' ? 0 : -60, cap: 100 * RAD, bout: -1, vent: choix.vent, ventDe: 0, ecoute: .35, vx: 3 }); MER.ref.x = s.x; MER.ref.z = s.z; monde.vide(); fin = t + 100; PHYSIQUE.pas(s, 1e-4); }
function naviguer(dt) {
  s.vent = choix.vent * (1 + .05 * Math.sin(t * .37) * Math.sin(t * .13 + 1)); const e = borne(.5 - .5 * s.bout * borne(ang(100 * RAD - s.cap) * 4 - s.giration * 3, -1, 1) - s.pale, -dt, dt); s.pale += e;
  const r = PHYSIQUE.meilleurReglage(s.m.va, s.m.beta); s.ecoute += borne(Math.min(r.ideal, choix.vent > 8 ? .3 : 1) - s.ecoute, -dt * .4, dt * .4); MER.pas(dt, s.x, s.z); for (let i = 0; i < 2; i++) PHYSIQUE.pas(s, dt / 2); if (t > fin || s.chavire) partir();
}

// ---------- vue ----------
let az = 2.75, el = .17, dist = 15; const vise = new THREE.Vector3();
{ let a = null, L = 0; const D = new Map(), v = $('scene'); v.addEventListener('pointerdown', e => { D.set(e.pointerId, [e.clientX, e.clientY]); v.setPointerCapture(e.pointerId); }); const hors = e => { D.delete(e.pointerId); L = 0; }; v.addEventListener('pointerup', hors); v.addEventListener('pointercancel', hors);
  v.addEventListener('pointermove', e => { const q = D.get(e.pointerId); if (!q) return; const x = e.clientX, y = e.clientY; if (D.size > 1) { D.set(e.pointerId, [x, y]); const [m, n] = [...D.values()], l = Math.hypot(m[0] - n[0], m[1] - n[1]); if (L) dist = borne(dist * L / l, 6, 60); L = l; return; } az -= (x - q[0]) * .006; el = borne(el + (y - q[1]) * .004, .03, 1.35); D.set(e.pointerId, [x, y]); });
  v.addEventListener('wheel', e => { e.preventDefault(); dist = borne(dist * Math.exp(e.deltaY * .001), 6, 60); }, { passive: false }); }
function camera() { const D = dist * (cam.aspect < 1 ? 1.45 : 1); vise.set(s.x, 2.1, s.z); cam.position.set(s.x + Math.sin(az) * Math.cos(el) * D, 1.4 + Math.sin(el) * D, s.z - Math.cos(az) * Math.cos(el) * D); cam.position.y = Math.max(cam.position.y, hauteurEau(cam.position.x, cam.position.z) + .7); cam.lookAt(vise); cam.updateMatrixWorld(); }

function dessinerA() {
  mir.position.set(cam.position.x, -cam.position.y, cam.position.z); mir.up.set(0, -1, 0); mir.lookAt(vise.x, -vise.y, vise.z); mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mir.updateMatrixWorld(); monde.U.reflM.value.copy(biais).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
  rA.setClearColor(0, 0); rA.clippingPlanes = plan; rA.setRenderTarget(cible); rA.clear(); pir.lumiere(mir.matrixWorldInverse); rA.render(sA, mir); rA.setRenderTarget(null); rA.clippingPlanes = []; pir.lumiere(cam.matrixWorldInverse); rA.shadowMap.autoUpdate = false; rA.render(sA, cam); rA.shadowMap.autoUpdate = true;
}

// ---------- nouveau moteur ----------
let nv = null;
async function preparer() {
  const r = new N.WebGPURenderer({ canvas: $('vueB'), antialias: true, powerPreference: 'high-performance', forceWebGL: args.has('gl'), alpha: true }); await r.init(); r.toneMapping = N.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = N.PCFShadowMap; r.setClearColor(0, 0);
  const sc = new N.Scene(), c = new N.PerspectiveCamera(48, 1, .3, 9000), sol = lum(N, sc), soleil = uniform(new N.Vector3(SOLEIL.x, SOLEIL.y, SOLEIL.z)); c.layers.enable(1); sc.fog = new N.FogExp2(0x86b4c8, .00012);
  const ciel = creerCiel(soleil), bruit = copierBruit(monde.U.tex.value); let voile = null; sA.traverse(o => { if (o.isMesh && o.material.color?.getHex() === 0xd9bd84) voile = o.material; });
  sA.updateMatrixWorld(true); const copie = creerCopie({ ancienne: sA, scene: sc, bruit, ciel, soleil, monde, pirogue: { voile } }), eau = creerEau({ rendu: r, scene: sc, cam: c, leger, bruit, ciel, soleil, obstacles: monde.obstacles });
  nv = { r, sc, c, sol, copie, eau, moteur: r.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2' };
}
function dessinerB() {
  const { r, sc, c, sol, copie, eau } = nv; sA.updateMatrixWorld(); c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); c.aspect = cam.aspect; c.fov = cam.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); sol.target.position.copy(solA.target.position); sol.position.copy(solA.position);
  copie.maj(s, t); eau.maj(s, t, MER, choix.vent, choix.lieu === 'large', pir.angle(s)); eau.detail(); r.render(sc, c);
}

// ---------- déroulé ----------
function taille() { const w = innerWidth, h = innerHeight, k = leger ? .4 : .5; cam.aspect = w / h; cam.fov = w < h ? 62 : 48; cam.updateProjectionMatrix(); rA.setPixelRatio(finesse); rA.setSize(w, h, false); cible.setSize(Math.max(2, w * finesse * k | 0), Math.max(2, h * finesse * k | 0)); if (nv) { nv.r.setPixelRatio(finesse); nv.r.setSize(w, h, false); } }
let avant = 0, durees = [], mesure = null;
function image(ms) {
  const brut = (ms - avant) / 1000 || .016, dt = Math.min(brut, .05); avant = ms; if (!document.hidden && brut < 1) { durees.push(brut); if (durees.length > 90) durees.shift(); if (mesure) mesure.push(brut); }
  tour(dt); requestAnimationFrame(image);
}
function tour(dt) { t += dt; naviguer(dt); MER.envoyer(); pir.maj(s, t, dt); monde.maj(s, t, dt, null, false, pir.angle(s)); solA.target.position.set(s.x, 2, s.z); solA.position.copy(solA.target.position).addScaledVector(SOLEIL, 30); camera(); const neuve = choix.eau === 'nouvelle' && nv; if (neuve) dessinerB(); else dessinerA(); }
const ips = l => l.length ? 1 / (l.reduce((a, b) => a + b, 0) / l.length) : 0, nb = x => Math.round(x);
setInterval(() => { if (!mesure) $('etat').textContent = `${choix.eau === 'nouvelle' ? 'Nouvelle eau, ' + (nv?.moteur || '…') : 'Eau actuelle, WebGL 2'} · ${nb(ips(durees))} images/s`; }, 700);
function peindre() { document.querySelectorAll('[data-c]').forEach(b => { const [k, v] = b.dataset.c.split(':'); b.setAttribute('aria-pressed', String(choix[k]) === v); }); $('vueA').hidden = choix.eau === 'nouvelle' && !!nv; $('vueB').hidden = !$('vueA').hidden; durees = []; }
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.c) { const [k, v] = b.dataset.c.split(':'); if (k === 'eau' && v === 'nouvelle' && !nv) return; choix[k] = k === 'vent' ? +v : v; if (k !== 'eau') { mer(); partir(); } peindre(); }
  if (b.id === 'gl') { const q = new URLSearchParams(choix); if (!args.has('gl')) q.set('gl', 1); location.search = q; }
  if (b.id === 'mesurer') { b.disabled = true; const o = choix.eau, r = {}; for (const v of ['actuelle', 'nouvelle']) { if (v === 'nouvelle' && !nv) continue; choix.eau = v; peindre(); $('etat').textContent = `Mesure de l’eau ${v}…`; await new Promise(q => setTimeout(q, 1500)); mesure = []; await new Promise(q => setTimeout(q, 6000)); const l = mesure.sort((x, y) => y - x); r[v] = [ips(l), ips(l.slice(0, Math.max(1, l.length / 20 | 0)))]; }
    mesure = null; choix.eau = o; peindre(); b.disabled = false; $('bilan').hidden = false; $('bilan').textContent = Object.entries(r).map(([k, v]) => `Eau ${k} : ${nb(v[0])} images/s, ${nb(v[1])} dans les pires moments`).join('\n') + (nv ? `\nMoteur de la nouvelle : ${nv.moteur}` : ''); }
});
addEventListener('resize', taille);
mer(); partir(); taille(); peindre();
preparer().then(() => { taille(); $('gl').textContent = args.has('gl') ? 'Revenir à WebGPU' : 'Essayer sans WebGPU'; $('gl').hidden = nv.moteur !== 'WebGPU' && !args.has('gl'); peindre(); }).catch(e => { console.error(e); choix.eau = 'actuelle'; peindre(); $('bilan').hidden = false; $('bilan').textContent = 'La nouvelle eau ne démarre pas sur cet appareil : ' + e.message; }).finally(() => { window.essaiEau = { choix, tour, mer, partir, peindre, get s() { return s; }, get nv() { return nv; }, vue(a, e, d) { az = a; el = e; dist = d; } }; if (!args.has('fige')) requestAnimationFrame(image); });

// Eau nouvelle : Three.js récent, shaders en TSL, WebGPU avec repli WebGL 2. Les grandes vagues restent celles du jeu (MER, vagues.js) : la pirogue flotte sur ce qu'on voit.
// Les petites vagues viennent d'un spectre de 40 ondes par carreau, calculé à chaque image. La mer transparente est calculée : fond, corail, absorption, reflets du soleil au fond.
import * as N from 'three/webgpu';
import { Fn, If, Loop, abs, cameraPosition, clamp, cos, dot, exp, float, length, max, min, mix, normalize, positionLocal, positionView, pow, reflect, reflector, screenUV, sin, smoothstep, sqrt, texture, uniform, uniformArray, uv, varying, vec2, vec3, vec4, viewportDepthTexture, viewportSharedTexture, perspectiveDepthToViewZ, cameraNear, cameraFar } from 'three/tsl';

const G = 9.81, ONDES = 40;
export function creerEau({ rendu, scene, cam, leger, bruit, ciel, soleil, obstacles }) {
  const n2 = p => texture(bruit, p);                                 // bruit du jeu : rg = pente, b = hauteur
  const U = {
    onde: uniformArray(Array.from({ length: 7 }, () => new N.Vector4())), ref: uniform(new N.Vector2()), centre: uniform(new N.Vector2()), t: uniform(0),
    large: uniform(0), vent: uniform(6), clapot: uniform(1), dir: uniform(new N.Vector2(0, 1)), bateau: uniform(new N.Vector4()),
    ile: uniformArray(Array.from({ length: 9 }, (_, i) => { const o = obstacles[i]; return o ? new N.Vector4(o[0], o[1], o[2], 0) : new N.Vector4(0, 0, 0, 0); })),
  };

  // ---------- grandes vagues : même somme que hauteurEau() ----------
  const vagues = Fn(([p, fin]) => {                                  // -> hauteur, pente x, pente z
    const r = vec3(0).toVar();
    Loop({ start: 0, end: 7, type: 'int', condition: '<' }, ({ i }) => {
      const o = U.onde.element(i), a = dot(o.xy, p.sub(U.ref)).add(o.z), k = o.w.mul(i.lessThan(5).select(fin.mul(U.clapot), float(1)));
      r.addAssign(vec3(k.mul(sin(a)), k.mul(cos(a)).mul(o.x), k.mul(cos(a)).mul(o.y)));
    }); return r;
  });

  // ---------- petites vagues : deux carreaux répétables ----------
  const alea = (g => () => (g = (g * 16807) % 2147483647) / 2147483647)(77), gauss = () => Math.sqrt(-2 * Math.log(alea() + 1e-9)) * Math.cos(6.2832 * alea());
  function carreau(L, k0, k1, etale, part) {
    const n = leger ? 256 : 512, rt = new N.RenderTarget(n, n, { type: N.HalfFloatType, format: N.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: N.LinearMipmapLinearFilter, magFilter: N.LinearFilter, wrapS: N.RepeatWrapping, wrapT: N.RepeatWrapping, anisotropy: 8 });
    const S = [];
    for (let i = 0; i < ONDES; i++) { const k = k0 * Math.pow(k1 / k0, (i + alea()) / ONDES), a = Math.PI / 2 + gauss() * etale, x = Math.round(Math.cos(a) * k), z = Math.round(Math.sin(a) * k) || 1, q = Math.hypot(x, z) * 2 * Math.PI / L; S.push(new N.Vector4(x * 2 * Math.PI, z * 2 * Math.PI, Math.sqrt(G * q + 7.4e-5 * q * q * q), alea() * 6.2832)); }
    const onde = uniformArray(S), s = 1 / Math.sqrt(ONDES / 2), m = new N.NodeMaterial(); m.depthTest = m.depthWrite = false;
    m.fragmentNode = Fn(() => {
      const r = vec3(0).toVar(), p = uv();
      Loop({ start: 0, end: ONDES, type: 'int', condition: '<' }, ({ i }) => { const o = onde.element(i), a = dot(o.xy, p).sub(o.z.mul(U.t)).add(o.w), d = o.xy.div(length(o.xy)), c = cos(a).add(cos(a.mul(2)).mul(.22)); r.addAssign(vec3(d.mul(c), sin(a))); });   // crêtes un peu plus pointues que les creux
      r.mulAssign(s); return vec4(r, dot(r.xy, r.xy));               // a : pente au carré ; réduite avec l'image, elle dit combien de vagues on ne voit plus (reflet plus large au loin)
    })();
    const q = new N.QuadMesh(m); return { rt, L, part, rendre() { rendu.setRenderTarget(rt); q.render(rendu); rendu.setRenderTarget(null); } };
  }
  const c1 = carreau(17, 5, 22, .55, .42), c2 = carreau(3.9, 5, 26, .85, .4);
  const pentes = Fn(([p, D]) => {                                    // -> pente x, z, variance perdue, hauteur
    const mss = U.vent.mul(.00512).add(.003), a = texture(c1.rt.texture, p.div(c1.L)), b = texture(c2.rt.texture, p.div(c2.L));
    const q = vec2(p.x.mul(.8).add(p.y.mul(.6)), p.y.mul(.8).sub(p.x.mul(.6))), c = texture(c1.rt.texture, q.div(47)), rc = vec2(c.x.mul(.8).sub(c.y.mul(.6)), c.y.mul(.8).add(c.x.mul(.6)));
    const risee = mix(.55, 1.45, smoothstep(.36, .64, n2(p.mul(.0042).sub(U.dir.mul(U.t).mul(.012))).b.mul(.6).add(n2(p.yx.mul(.0113)).b.mul(.4))));   // l'air n'est pas égal partout
    const e = sqrt(mss.mul(vec3(c1.part, c2.part, .18))).mul(risee);
    const g = a.xy.mul(e.x).add(b.xy.mul(e.y)).add(rc.mul(e.z));
    const v = max(a.w.sub(dot(a.xy, a.xy)), 0).mul(e.x.mul(e.x)).add(max(b.w.sub(dot(b.xy, b.xy)), 0).mul(e.y.mul(e.y))).add(max(c.w.sub(dot(c.xy, c.xy)), 0).mul(e.z.mul(e.z)));
    return vec4(g, v, a.z.mul(.6).add(c.z.mul(.4)));
  });

  // ---------- fond du lagon ----------
  const profondeur = Fn(([p]) => {
    const b = n2(p.mul(.0021).add(.31)).b.mul(.62).add(n2(p.yx.mul(.0067)).b.mul(.38)), d = mix(13, 1.7, smoothstep(.40, .64, b)).toVar();
    Loop({ start: 0, end: 9, type: 'int', condition: '<' }, ({ i }) => { const o = U.ile.element(i), q = length(p.sub(o.xy)).sub(o.z); If(o.z.greaterThan(1), () => { d.assign(min(d, max(q.mul(.07), .05).add(smoothstep(60, 260, q).mul(14)))); }); });
    return d;
  });
  const caustique = Fn(([p]) => {                                    // filets de lumière au fond
    const w = n2(p.mul(.051).add(U.t.mul(.011))).rg.sub(.5).mul(.9), a = n2(p.mul(.093).add(w.mul(.16)).add(vec2(.017, .011).mul(U.t))).b, b = n2(p.yx.mul(.117).sub(w.yx.mul(.13)).add(vec2(-.013, .019).mul(U.t))).b;
    return pow(float(1).sub(min(abs(a.sub(b)).mul(5.2), 1)), 5).mul(1.9);
  });

  // ---------- surface ----------
  const R = leger ? 90 : 150, K = leger ? 128 : 224, pos = [], idx = [];
  for (let i = 0; i <= R; i++) { const r = i === 0 ? 0 : .32 * i + 10500 * Math.pow(i / R, 5.6); for (let j = 0; j < K; j++) { const a = j / K * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K, c = a + K, d = b + K; idx.push(a, b, c, b, d, c); }
  const ge = new N.BufferGeometry(); ge.setAttribute('position', new N.Float32BufferAttribute(pos, 3)); ge.setIndex(idx);
  const mat = new N.NodeMaterial(); mat.transparent = true; mat.depthWrite = true; mat.side = N.DoubleSide; mat.fog = false; mat.lights = false;

  const loin = length(positionLocal.xz), P0 = positionLocal.xz.add(U.centre), fin0 = float(1).sub(smoothstep(110, 300, loin));
  const VP = varying(vec3(P0.x, 0, P0.y).add(vec3(0, vagues(P0, fin0).x, 0)), 'vEau');
  mat.positionNode = VP;

  const miroir = reflector({ resolutionScale: leger ? .4 : .5, bounces: false }); miroir.target.rotation.x = -Math.PI / 2; miroir.target.position.y = .02; scene.add(miroir.target);
  miroir.reflector.getVirtualCamera(cam).layers.set(0);              // la couche 1 (ciel, eau) ne se reflète pas : le ciel est calculé avec la vraie pente

  mat.fragmentNode = Fn(() => {
    const p = VP.xz, V0 = cameraPosition.sub(VP), D = length(V0), V = V0.div(D).toVar(), pres = exp(D.mul(-.012));
    const g = vagues(p, exp(D.mul(-.006))), q = pentes(p, D), pente = g.yz.add(q.xy), n = normalize(vec3(pente.x.negate(), 1, pente.y.negate())).toVar();
    const nv = max(dot(n, V), .02), rugo = q.z.add(.0006).add(float(1).sub(exp(D.mul(-.006))).mul(g.yz.dot(g.yz)).mul(.5));
    const F = min(pow(float(1).sub(nv), float(5).mul(exp(sqrt(rugo).mul(-1.6)))).mul(.98).add(.02).div(rugo.mul(18).add(1)), .9).toVar();   // Fresnel, adouci quand les vagues sont trop petites pour l'image

    // reflet : ciel, puis pirogue et îles
    const Rf = reflect(V.negate(), n).toVar(); Rf.y.assign(abs(Rf.y).add(sqrt(rugo).mul(.35))); Rf.assign(normalize(Rf));
    const m = miroir.sample(miroir.uvNode.add(vec2(pente.x, pente.y).mul(vec2(.10, .16)).mul(clamp(float(14).div(D), .25, 1)))), refl = mix(ciel(Rf), m.rgb, m.a);

    // sous la surface : rayon réfracté, fond et coque vus à travers l'eau
    const Rr = V.negate().sub(n.mul(.33)).toVar(); Rr.y.assign(min(Rr.y, -.35)); Rr.assign(normalize(Rr));
    const prof = mix(profondeur(p.add(Rr.xz.mul(4))), 60, U.large).toVar(), route = prof.div(Rr.y.negate()), F0 = p.add(Rr.xz.mul(route));
    const grain = n2(F0.mul(.19)).b.mul(.5).add(n2(F0.yx.mul(.071)).b.mul(.5)), corail = smoothstep(.55, .66, n2(F0.mul(.0173).add(.7)).b.mul(.55).add(n2(F0.yx.mul(.049)).b.mul(.45))).mul(smoothstep(1.2, 2.6, prof));
    const rides = n2(vec2(F0.x.mul(.09), F0.y.mul(.42))).b.sub(.5).mul(.22), sable = vec3(.80, .71, .53).mul(rides.add(grain.sub(.5).mul(.3)).add(.95)), recif = mix(vec3(.055, .075, .045), vec3(.27, .22, .12), smoothstep(.36, .66, grain));
    const lum = float(.72).add(caustique(F0).mul(exp(prof.mul(-.11))).mul(exp(D.mul(-.012)))), ombre = float(1).sub(smoothstep(.2, 1, length(F0.sub(U.bateau.xy).sub(vec2(.61, .93).mul(prof)).div(vec2(3.4, 3.4))).oneMinus()).mul(.5).mul(float(1).sub(U.large)));
    const sigma = vec3(.40, .070, .046), S = mix(vec3(.004, .165, .205), vec3(.002, .066, .125), U.large);
    const T = exp(sigma.mul(route.add(prof)).negate()), sous = mix(sable, recif, corail).mul(lum).mul(ombre).mul(T).add(S.mul(T.oneMinus())).toVar();
    const e = screenUV.add(vec2(pente.x, pente.y.negate()).mul(clamp(float(2.2).div(D), 0, .09))), z0 = perspectiveDepthToViewZ(viewportDepthTexture(e).x, cameraNear, cameraFar), bon = z0.lessThan(positionView.z.sub(.02));
    const e2 = bon.select(e, screenUV), z = perspectiveDepthToViewZ(viewportDepthTexture(e2).x, cameraNear, cameraFar), ep = positionView.z.sub(z), dedans = ep.greaterThan(0).and(ep.lessThan(min(route, 30)));   // un objet (coque, plage) plus près que le fond
    const To = exp(sigma.mul(ep.mul(1.35)).negate()); sous.assign(dedans.select(viewportSharedTexture(e2).rgb.mul(To).mul(.86).add(S.mul(To.oneMinus())), sous));

    // lumière qui traverse les crêtes
    const contre = pow(max(dot(V, vec3(soleil.x.negate(), .12, soleil.z.negate())), 0), 3), crete = clamp(g.x.mul(1.5).add(q.w.mul(.05)).add(.12), 0, 1);
    sous.addAssign(mix(vec3(.02, .25, .22), vec3(.01, .20, .20), U.large).mul(crete).mul(contre.mul(.9).add(.16)).mul(float(1).sub(F)));

    const col = mix(sous, refl, F).toVar();
    // soleil : éclats nets de près, traînée large au loin
    const h = normalize(V.add(soleil)), nh = max(dot(n, h), 0), a2 = clamp(rugo.mul(2).add(.0007), .0007, .2), d0 = nh.mul(nh).mul(a2.sub(1)).add(1), Ds = a2.div(d0.mul(d0).mul(3.1416));
    col.addAssign(vec3(1, .90, .72).mul(min(Ds.mul(F.add(.02)).mul(max(soleil.y, .05)).mul(1.5), 14)));

    // écume : sur les crêtes, plus fréquente quand le vent monte
    const e1 = n2(p.mul(.037).sub(U.dir.mul(U.t).mul(.006))).b.mul(.5).add(n2(p.yx.mul(.113).add(U.t.mul(.004))).b.mul(.32)).add(n2(p.mul(.41)).b.mul(.18)), se = mix(.80, .53, smoothstep(4, 15, U.vent)), zone = smoothstep(se, se.add(.2), e1.add(clamp(g.x.mul(.9), -.25, .4).mul(.32)).add(q.w.mul(.018)));
    const f1 = p.add(pente.mul(2.2)), bulles = smoothstep(.24, -.03, min(abs(n2(f1.mul(.13).add(U.t.mul(.004))).b.sub(.5)), abs(n2(f1.yx.mul(.31).sub(U.t.mul(.006))).b.sub(.5)).mul(1.2)).sub(zone.sub(.5).mul(.13))).mul(smoothstep(.28, .62, n2(f1.mul(1.07)).b.add(zone.mul(.22))));
    const ecume = zone.mul(mix(bulles, .5, smoothstep(90, 600, D))).mul(smoothstep(4.2, 6.5, U.vent)), rive = smoothstep(.75, .1, prof.add(sin(U.t.mul(.7).add(n2(p.mul(.02)).b.mul(14))).mul(.22))).mul(smoothstep(.35, .6, n2(p.mul(.21).add(U.t.mul(.01))).b)).mul(float(1).sub(U.large));
    col.assign(mix(col, vec3(.86, .93, .94).mul(max(dot(n, soleil), 0).mul(.35).add(.68)), clamp(max(ecume.mul(.9), rive.mul(.8)), 0, .85)));

    const brume = float(1).sub(exp(pow(D.mul(.00042), 1.5).negate())); col.assign(mix(col, ciel(normalize(vec3(V.x.negate(), .015, V.z.negate()))), brume));
    return vec4(max(col, 0), 1);
  })();

  const eau = new N.Mesh(ge, mat); eau.frustumCulled = false; eau.renderOrder = 2; eau.layers.set(1); scene.add(eau);
  return { eau, U, maj(s, t, MER, vent, large, angle) {
    MER.o.forEach((o, i) => U.onde.array[i].set(o.kx, o.kz, o.ph, o.a)); U.ref.value.set(MER.ref.x, MER.ref.z); U.centre.value.set(s.x, s.z); U.t.value = t; U.vent.value = vent; U.large.value = large ? 1 : 0; U.bateau.value.set(s.x, s.z, angle, 1); miroir.target.position.x = s.x; miroir.target.position.z = s.z; miroir.target.updateMatrixWorld();
  }, detail() { c1.rendre(); c2.rendre(); } };
}

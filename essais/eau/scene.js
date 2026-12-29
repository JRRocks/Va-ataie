// Même scène que le jeu (monde.js, pirogue.js), copiée pour le nouveau moteur : géométries partagées, places recopiées à chaque image.
import * as N from 'three/webgpu';
import { Fn, abs, attribute, cameraViewMatrix, clamp, dot, exp, float, floor, fract, max, mix, mx_noise_float, normalize, positionLocal, pow, smoothstep, texture, uniform, vec2, vec3, vec4, varying, positionView, positionWorld } from 'three/tsl';

export function creerCiel(soleil) {
  return Fn(([d]) => {
    const h = max(d.y, 0), c = mix(mix(vec3(.50, .70, .78), vec3(.17, .45, .76), smoothstep(0, .25, h)), vec3(.03, .16, .46), smoothstep(.15, .9, h)), s = max(dot(d, soleil), 0);
    return c.add(vec3(1, .82, .55).mul(pow(s, 7).mul(.22).add(pow(s, 60).mul(.35))));
  });
}
export function copierBruit(t) { const r = new N.DataTexture(t.image.data, t.image.width, t.image.height); r.wrapS = r.wrapT = N.RepeatWrapping; r.magFilter = N.LinearFilter; r.minFilter = N.LinearMipmapLinearFilter; r.generateMipmaps = true; r.anisotropy = 4; r.needsUpdate = true; return r; }

export function creerCopie({ ancienne, scene, bruit, ciel, soleil, monde, pirogue }) {
  const mats = new Map(), geos = new Map(), paires = [], T = uniform(0), n2 = p => texture(bruit, p).b;
  const geo = g => { if (geos.has(g)) return geos.get(g); const r = new N.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); r.setAttribute(k, new N.BufferAttribute(f, a.itemSize)); } if (g.index) r.setIndex(new N.BufferAttribute(g.index.array.slice(), 1)); geos.set(g, r); return r; };
  const bois = m => { const cle = m.customProgramCacheKey(); if (!cle.startsWith('bois')) return null; const e = cle.slice(4).split(',').map(Number), q = positionLocal.mul(vec3(...e)), g = mx_noise_float(q).mul(.3).add(mx_noise_float(q.mul(2.7)).mul(.17)).add(mx_noise_float(q.mul(6.1)).mul(.1)).add(.5); return vec3(m.color.r, m.color.g, m.color.b).mul(g.mul(.76).add(.62)).mul(mx_noise_float(positionLocal.mul(1.3)).mul(.1).add(1)); };
  function mat(m) {
    if (mats.has(m)) return mats.get(m); let r; const o = { side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, vertexColors: m.vertexColors };
    if (m.isMeshStandardMaterial) { r = new N.MeshStandardNodeMaterial({ ...o, roughness: m.roughness }); r.color.setRGB(m.color.r, m.color.g, m.color.b); r.emissive.setRGB(m.emissive.r, m.emissive.g, m.emissive.b); const b = bois(m); if (b) r.colorNode = b; else if (m === pirogue.voile) {
      const T0 = new N.Vector3(.15, .87, 4.17), e1 = new N.Vector3(-.5581, 5.2218, 1.8738).sub(T0).normalize(), d0 = 17.2848 * Math.PI / 180, e2 = new N.Vector3(-Math.sin(d0), 0, -Math.cos(d0)); e2.addScaledVector(e1, -e2.dot(e1)).normalize();   // repère de la natte, comme pirogue.js
      const q = positionLocal.sub(vec3(T0.x, T0.y, T0.z)), vx = dot(q, vec3(e1.x, e1.y, e1.z)), vy = dot(q, vec3(e2.x, e2.y, e2.z)), u = vx.mul(.92).add(vy.mul(.38)).div(.56), fr = fract(u), a = fract(floor(u).mul(.618).add(.2)), c = vec3(m.color.r, m.color.g, m.color.b).mul(a.mul(.26).add(.86)).mul(smoothstep(.035, 0, fr.min(fr.oneMinus())).mul(.42).oneMinus()).mul(mx_noise_float(vec3(vx, vy, 1).mul(1.7)).mul(.1).add(1));
      r.colorNode = c; r.emissiveNode = c.mul(vec3(1, .86, .6)).mul(max(dot(normalize(positionView.dFdx().cross(positionView.dFdy())), cameraViewMatrix.transformDirection(soleil)).negate(), 0)).mul(1.3); } }   // voile : lés de natte, un peu de jour à travers
    else if (m.isMeshLambertMaterial) { r = new N.MeshLambertNodeMaterial(o); r.color.setRGB(m.color.r, m.color.g, m.color.b); }
    else if (m.isMeshBasicMaterial) { r = new N.MeshBasicNodeMaterial({ ...o, fog: false }); r.color.setRGB(m.color.r, m.color.g, m.color.b); r.colorWrite = m.colorWrite; }
    else if (m.isShaderMaterial && m.vertexShader.includes('attribute vec2 a;')) {   // sillage
      r = new N.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: N.DoubleSide, fog: false }); const v = attribute('a', 'vec2'), w = positionWorld, n = n2(w.xz.mul(.16)).mul(.6).add(n2(w.zx.mul(.47).add(T.mul(.01))).mul(.4)), b = abs(v.x).oneMinus();
      r.colorNode = vec3(.93, .98, .97); r.opacityNode = smoothstep(v.y.mul(-.3).add(.62), v.y.mul(-.2).add(.95), n.add(b.mul(.3))).mul(v.y).mul(smoothstep(0, .35, b)).mul(.85);
    } else return null;
    mats.set(m, r); return r;
  }
  ancienne.traverse(o => {
    if (!o.isMesh || o === monde.eau || o === monde.dome) return; const m = mat(o.material); if (!m) return; const g = geo(o.geometry); let r;
    if (o.isInstancedMesh) { r = new N.InstancedMesh(g, m, o.count); r.instanceMatrix.array.set(o.instanceMatrix.array); if (!m.isMeshLambertNodeMaterial) r.instanceMatrix.setUsage(N.DynamicDrawUsage); } else r = new N.Mesh(g, m);
    r.matrixAutoUpdate = false; r.frustumCulled = false; r.castShadow = o.castShadow; r.receiveShadow = o.receiveShadow; r.renderOrder = o.renderOrder; r.layers.mask = o.layers.mask; scene.add(r); paires.push([o, r, o.isInstancedMesh && !m.isMeshLambertNodeMaterial, o.material.isShaderMaterial]);
  });
  // ciel
  const dm = new N.NodeMaterial(); dm.side = N.BackSide; dm.depthWrite = false; dm.fog = false; const dv = varying(positionLocal, 'vDome');
  dm.fragmentNode = Fn(() => {
    const v = normalize(dv), c = ciel(v).toVar(), y = max(v.y, .012), p = v.xz.div(y.add(.09)).mul(.028).add(T.mul(.00012)), f = n2(p).mul(.55).add(n2(p.mul(2.3).add(.3)).mul(.28)).add(n2(p.mul(5.1).add(.7)).mul(.17)), o = smoothstep(.66, .95, f).mul(smoothstep(.012, .14, v.y));
    const b = mix(vec3(.72, .80, .86), vec3(1.12, 1.08, 1.02), smoothstep(.5, .72, n2(p.add(soleil.xz.mul(.004))).mul(.6).add(f.mul(.4)))); c.assign(mix(c, b, o.mul(.8))); c.addAssign(vec3(1, .9, .7).mul(smoothstep(.9993, .9997, dot(v, soleil))).mul(3)); return vec4(c, 1);
  })();
  const dome = new N.Mesh(new N.SphereGeometry(5000, 48, 28), dm); dome.renderOrder = -10; dome.frustumCulled = false; dome.layers.set(1); scene.add(dome);
  return { maj(s, t) {
    T.value = t; dome.position.set(s.x, 0, s.z);
    for (const [o, r, inst, dyn] of paires) {
      let v = true; for (let q = o; q; q = q.parent) if (!q.visible) { v = false; break; } r.visible = v; if (!v) continue; r.matrix.fromArray(o.matrixWorld.elements); r.matrixWorldNeedsUpdate = true;
      if (inst) { r.instanceMatrix.array.set(o.instanceMatrix.array); r.instanceMatrix.needsUpdate = true; r.material.opacity = o.material.opacity; }
      if (dyn) { for (const k of ['position', 'a']) { r.geometry.attributes[k].array.set(o.geometry.attributes[k].array); r.geometry.attributes[k].needsUpdate = true; } const k = o.geometry.drawRange.count; r.visible = k > 0 && k < Infinity; if (r.visible) r.geometry.setDrawRange(0, k); }
    }
  } };
}

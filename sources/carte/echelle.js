// Échelle dessinée des îles en Grande traversée. Trois voies (docs/echelles.md), au choix dans le menu, plus l'ancienne. C par défaut depuis la 0.18.
// Les calculs (vent, houle, collisions, étoiles) restent dans le repère de la carte, 1 unité = 10 m réels. Ici, seulement le dessin et l'allure du voyage.
// dessin = pirogue + (x, z) + e * (carte - G). e = 1 : îles au 1/10 ; e = 10 : vraie taille. Autour de la pirogue, changer e ne se voit presque pas.
const VOIES = [
  ['', 'Ancienne', 'îles au 1/10 partout, comme avant la 0.18'],
  ['A', 'A : l’île grandit', 'au 1/10 au loin, elle grossit à l’approche'],
  ['B', 'B : tout en vrai', 'vraie taille partout, trajet accéléré au large'],
  ['C', 'C : les deux', 'réduite au loin, vraie taille avant 2 km'],
];
function creerEchelle(scene, monde) {
  const UE = { ech: { value: 1 }, echG: { value: new THREE.Vector2() }, echS: { value: new THREE.Vector2() } }, LOG = Math.log(10); let l = 0, objets = null;
  const log = (d, a, b) => borne(Math.log(Math.max(d, 1e-6) / a) / Math.log(b / a), 0, 1);      // 0 en a, 1 en b, régulier en proportion
  const PRES = 20, LOIN = 450, BORD = 200;                             // voie A : entre 4,5 km et 200 m, la côte dessinée passe de 450 à 200 m pendant que l'île grandit
  const coteA = d => BORD * Math.pow(LOIN / BORD, log(d, PRES, LOIN));
  const taille = d => V.voie === 'B' ? 1 : V.voie === 'C' ? 1 - log(d, 200, 1000) : V.voie === 'A' ? 1 - log(d, 130, LOIN) : 0;
  const V = {
    voie: '', e: 1, x: 0, z: 0, d: { d: 9999, x: 0, z: 0 }, lent: false, saut: false, vrai: false,
    get nom() { return VOIES.find(v => v[0] === V.voie)[1]; }, get nouveau() { return !!V.voie && !V.lent; },
    choisir(v) { V.voie = VOIES.some(q => q[0] === v) ? v : ''; V.saut = true; },
    // Unités de carte parcourues pour 1 m sur l'eau. .1 : vitesse réelle. B et C : distance à la terre / 200 m, de 1 à 50 fois le réel. A : comme aujourd'hui au large.
    vitesse() { const d = V.d.d; return V.voie === 'A' ? d < LOIN ? .1 * Math.pow(10, log(d, PRES, LOIN)) : 1 + (REEL.VITE - 1) * doux(REEL.PRES, REEL.LOIN, d) : borne(d / 200, .1, REEL.VITE); },
    courbure: cote => { const d = Math.max(0, cote * 10 - 7000); return d * d / 1.46e7 / 10; },   // rondeur de la Terre, réfraction comprise : unités cachées sous l'horizon pour un œil à 3 m
    maj(G, dt) {
      if (V.saut && V.nouveau && V.d.d === 9999) return;               // pas encore mesuré
      const d = V.d.d, k = V.saut ? 1 : 1 - Math.exp(-dt * 2), but = V.nouveau ? taille(d) * LOG : 0; l += (but - l) * k; if (Math.abs(l - but) < 1e-4) l = but; V.e = l === LOG ? 10 : Math.exp(l);
      let x = 0, z = 0; if (V.nouveau && V.voie === 'A' && d < LOIN && d > PRES) { const q = Math.max(0, V.e - coteA(d) / d); x = -q * (V.d.x - G.x); z = -q * (V.d.z - G.z); }   // l'île grossit depuis son bord le plus proche, sans avaler la pirogue
      const h = V.saut ? 1 : 1 - Math.exp(-dt * 1.2); V.x += (x - V.x) * h; V.z += (z - V.z) * h; if (!x && !z && Math.hypot(V.x, V.z) < .01) V.x = V.z = 0; V.saut = false; UE.ech.value = V.e;
    },
    repos() { l = V.x = V.z = 0; V.e = UE.ech.value = 1; V.d = { d: 9999, x: 0, z: 0 }; },
    // Matériau posé à terre : brume selon la distance réelle ; grain du sol plus fin quand l'île est agrandie.
    adapter(m, grain) {
      m.onBeforeCompile = p => {
        p.uniforms.ech = UE.ech; p.vertexShader = 'uniform float ech;\n' + p.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth/=ech;\n#endif');
        if (grain) p.fragmentShader = 'uniform float ech;\n' + p.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\n{float k=smoothstep(2.,9.,ech);vec3 a=texture2D(map,vMapUv*7.3).rgb*texture2D(map,vMapUv.yx*41.).rgb*1.3;diffuseColor.rgb*=mix(vec3(1.),a,k);}\n#endif');
      }; m.customProgramCacheKey = () => grain ? 'ech-grain' : 'ech'; return m;
    },
    // Après ciel.maj : nuages, pluie, foudre, ombres sur l'eau et portée de la caméra à la même échelle que les îles.
    habiller(s, G, ciel, nuit, cam) {
      if (!objets) {
        const T = ciel.racine.children, u = o => o.material.uniforms || {}; objets = { nuages: T.find(o => o.geometry.attributes.a && u(o).dec), rideaux: T.filter(o => u(o).pen), eclair: T.find(o => o.material.isMeshBasicMaterial), trombe: T.find(o => u(o).i && u(o).ombre), mirages: T.filter(o => u(o).f && !u(o).pen), etoiles: scene.children.find(o => o.isGroup && o.children.some(c => c.isPoints)) };
        const m = objets.nuages?.material, a = 'P.xz+=dec;wy=P.y+position.y*a.w*b.x;vec4 m=viewMatrix*vec4(P,1.);m.xy+=position.xy*vec2(a.w,a.w*b.x);dist=length(m.xyz);';
        if (!m?.vertexShader.includes(a) || !objets.trombe || !objets.eclair || !objets.etoiles) console.error('echelle.js : ciel.js ou nuit.js a changé, les nuages ne suivent plus l’échelle des îles');
        else { m.uniforms = Object.assign(m.uniforms, UE); m.vertexShader = m.vertexShader.replace('uniform vec2 dec;', 'uniform vec2 dec,echG,echS;uniform float ech;').replace(a, 'wy=P.y+position.y*a.w*b.x;P.xz-=echG;P*=ech;P.xz+=echS;vec4 m=viewMatrix*vec4(P,1.);m.xy+=position.xy*vec2(a.w,a.w*b.x)*ech;dist=length(m.xyz)/ech;'); m.needsUpdate = true; }
      }
      const e = V.e, X = s.x + V.x, Z = s.z + V.z, o = objets; UE.echG.value.set(G.x, G.z); UE.echS.value.set(X, Z); if (!ciel.W.dec.value.lengthSq()) { UE.echG.value.set(0, 0); UE.echS.value.set(0, 0); }   // lagon : rien ne bouge
      const pres = e > 1.001 ? .8 : .3, loin = e > 1.001 ? 9000 * e : 9000; if (Math.abs(cam.far - loin) > loin * .001 || cam.near !== pres) { cam.near = pres; cam.far = loin; cam.updateProjectionMatrix(); o.etoiles?.scale.setScalar(loin / 9000); }
      if (o.trombe) o.trombe.scale.setScalar(e); if (o.eclair) o.eclair.scale.setScalar(e); if (e === 1 && !V.x && !V.z) return;
      const place = q => { q.position.x = X + (q.position.x - s.x) * e; q.position.z = Z + (q.position.z - s.z) * e; };
      for (const q of o.rideaux) if (q.visible) { place(q); q.scale.multiplyScalar(e); u2(q).pen.value.multiplyScalar(e); } for (const q of o.mirages) if (q.visible) { place(q); q.position.y *= e; q.scale.multiplyScalar(e); }
      if (o.trombe?.visible) place(o.trombe); if (o.eclair) o.eclair.position.set(X - G.x * e, 0, Z - G.z * e);
      const A = monde.U.airP.value; A.set(X + (A.x - s.x) * e, Z + (A.y - s.z) * e, A.z / e, A.w); for (const f of monde.U.front.value) if (f.w) { f.x = X + (f.x - s.x) * e; f.y = Z + (f.y - s.z) * e; f.z *= e; }
    },
    menu: () => `<h3>Taille des îles</h3><div class="rang pil">${VOIES.map(v => `<button data-echelle="${v[0]}" aria-pressed="${v[0] === V.voie}">${v[1]}</button>`).join('')}</div><p>${VOIES.find(v => v[0] === V.voie)[2].replace(/^./, c => c.toUpperCase())}.</p>
      <p>Pour comparer vite, place-toi près de l’île la plus proche :</p><div class="rang pil">${[[30, '30 km'], [10, '10 km'], [3, '3 km'], [.7, '700 m']].map(q => `<button data-approche="${q[0]}">${q[1]}</button>`).join('')}</div>`,
  }, u2 = q => q.material.uniforms;
  return V;
}

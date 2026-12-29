
// La mer : somme d'ondes, calculée à l'identique ici (pirogue, bouées) et sur la carte graphique (image).
// ondes 0 à 4 : mer du vent ; 5 : houle, modifiée par les îles ; 6 : seconde houle, seulement masquée par elles.
// Chaque phase est suivie au droit de la pirogue (ref) : une onde peut changer de force ou de cap sans saut.
const NI_HOULE = 3;                                                  // îles proches prises en compte
const VAGUES = [[.05, .09, .33, 1.7], [.032, -.24, .47, 2.1], [.02, .52, .83, 2.9], [.011, -1.15, 1.35, 4], [0, .03, .17, 1.31]];   // amplitude, kx, kz, pulsation, pour un vent du nord
const MER = {
  ref: { x: 0, z: 0 }, o: Array.from({ length: 7 }, () => ({ kx: 0, kz: 0, w: 0, a: 0, ph: 0 })), iles: [], air: null, niveau: 0,
  lagon() { VAGUES.forEach((v, i) => Object.assign(this.o[i], { a: v[0], kx: v[1], kz: v[2], w: v[3] })); this.o[5].a = this.o[6].a = 0; this.iles = []; this.air = null; },
  pas(dt, x, z) { const r = this.ref; for (const o of this.o) o.ph = (o.ph + o.kx * (x - r.x) + o.kz * (z - r.z) - o.w * dt) % (2 * Math.PI); r.x = x; r.z = z; },
};
MER.lagon();
const doux = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Une houle et les îles : elle tourne vers la côte (réfraction), s'efface derrière (ombre), revient par les deux bords (diffraction, croisement), rebondit devant une côte raide.
function houleEn(o, x, z, entiere) {
  if (o.a < 1e-3) return 0;
  const K = Math.hypot(o.kx, o.kz), dx = o.kx / K, dz = o.kz / K, ref = MER.ref; let ph = o.kx * (x - ref.x) + o.kz * (z - ref.z) + o.ph, A = 1, h = 0;
  for (const I of MER.iles) {
    const cx = x - I.x, cz = z - I.z, r = I.r, a = cx * dx + cz * dz, b = -cx * dz + cz * dx, ab = Math.abs(b), d = Math.hypot(cx, cz) + .01, ext = Math.max(d - r, 0);
    if (d > r * 12) continue;
    A *= 1 - .93 * doux(0, r * .5, a) * (1 - doux(r * .7, r * (1.15 + .1 * Math.max(a, 0) / r), ab)) * Math.exp(-Math.max(a, 0) / (r * 7)); A *= doux(r * .75, r * 1.02, d);
    if (!entiere) continue;
    ph += .8 * K * r * .35 * Math.exp(-ext / (r * .35)); A *= 1 + .3 * Math.exp(-ext / (r * .15));
    const m = doux(-r * .1, r * .6, a) * (1 - doux(r * .9, r * 1.7, ab)) * Math.exp(-Math.max(a, 0) / (r * 9)) * doux(r * .85, r * 1.05, d) * .68;
    if (m > .005) for (const e of [-1, 1]) { const fx = I.x - dz * r * e, fz = I.z + dx * r * e, q = Math.hypot(x - fx, z - fz) + .01; h += o.a * m * Math.sqrt(r / (r + q)) * Math.sin(o.kx * (fx - ref.x) + o.kz * (fz - ref.z) + o.ph + K * q); }
    const n = I.w * .4 * doux(0, r * .6, -a) * Math.exp(-ext / (r * .9)); if (n > .005) h += o.a * n * Math.sin(o.kx * (I.x - dx * r - ref.x) + o.kz * (I.z - dz * r - ref.z) + o.ph + K * (d - r));
  }
  return h + A * o.a * Math.sin(ph);
}
const houleSeule = (x, z) => houleEn(MER.o[5], x, z, true) + houleEn(MER.o[6], x, z, false);
function hauteurEau(x, z) {
  let h = 0; const r = MER.ref, k = MER.air ? MER.air(x, z) : 1;
  for (let i = 0; i < 5; i++) { const o = MER.o[i]; h += o.a * Math.sin(o.kx * (x - r.x) + o.kz * (z - r.z) + o.ph); }
  return h * k + houleSeule(x, z);
}
const UMER = { onde: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) }, ondeRef: { value: new THREE.Vector2() }, houIle: { value: Array.from({ length: NI_HOULE }, () => new THREE.Vector4()) }, airT: { value: null }, airP: { value: new THREE.Vector4() }, large: { value: 0 }, niveau: { value: 0 } };
MER.envoyer = () => {
  MER.o.forEach((o, i) => UMER.onde.value[i].set(o.kx, o.kz, o.ph, o.a)); UMER.ondeRef.value.set(MER.ref.x, MER.ref.z);
  UMER.houIle.value.forEach((v, i) => { const I = MER.iles[i]; I ? v.set(I.x, I.z, I.r, I.w) : v.set(0, 0, 0, 0); }); UMER.niveau.value = MER.niveau;
};
// air : r = vent local / 25 m/s, g = ombre et pluie, b = hauteur du clapot / 2, a = écume ajoutée
const GLSL_VAGUES = `
uniform vec4 onde[7];uniform vec2 ondeRef;uniform vec4 houIle[${NI_HOULE}];uniform sampler2D airT;uniform vec4 airP;uniform float large,niveau;
vec4 airEn(vec2 p){if(large<.5)return vec4(.24,0.,.5,0.);return texture2D(airT,(p-airP.xy)*airP.z);}
void houle(vec4 o,vec2 p,float tout,inout float h,inout vec2 g){
  if(o.w<.001)return;float K=length(o.xy);vec2 d=o.xy/K,dph=o.xy;float ph=dot(o.xy,p-ondeRef)+o.z,A=1.;
  for(int i=0;i<${NI_HOULE};i++){float r=houIle[i].z;if(r<1.)continue;vec2 c=p-houIle[i].xy;float D=length(c)+.01;if(D>r*12.)continue;
    float a=dot(c,d),b=dot(c,vec2(-d.y,d.x)),ab=abs(b),ap=max(a,0.),ext=max(D-r,0.);
    A*=1.-.93*smoothstep(0.,r*.5,a)*(1.-smoothstep(r*.7,r*(1.15+.1*ap/r),ab))*exp(-ap/(r*7.));A*=smoothstep(r*.75,r*1.02,D);
    if(tout<.5)continue;
    float e=exp(-ext/(r*.35));ph+=.8*K*r*.35*e;dph-=.8*K*e*c/D;A*=1.+.3*exp(-ext/(r*.15));
    float m=smoothstep(-r*.1,r*.6,a)*(1.-smoothstep(r*.9,r*1.7,ab))*exp(-ap/(r*9.))*smoothstep(r*.85,r*1.05,D)*.68;
    if(m>.005)for(int j=0;j<2;j++){vec2 f=houIle[i].xy+vec2(-d.y,d.x)*r*(j==0?-1.:1.),q=p-f;float Q=length(q)+.01,s=dot(o.xy,f-ondeRef)+o.z+K*Q,am=o.w*m*sqrt(r/(r+Q));h+=am*sin(s);g+=am*cos(s)*K*q/Q;}
    float n=houIle[i].w*.4*smoothstep(0.,r*.6,-a)*exp(-ext/(r*.9));if(n>.005){float s=dot(o.xy,houIle[i].xy-d*r-ondeRef)+o.z+K*(D-r);h+=o.w*n*sin(s);g+=o.w*n*cos(s)*K*c/D;}
  }
  h+=A*o.w*sin(ph);g+=A*o.w*cos(ph)*dph;
}
float vagueF(vec2 p,out vec2 g,float fin,float loin){float h=0.;g=vec2(0.);
  if(fin>.001){float k=airEn(p).b*2.*fin;for(int i=0;i<5;i++){float a=dot(onde[i].xy,p-ondeRef)+onde[i].z;h+=onde[i].w*k*sin(a);g+=onde[i].w*k*cos(a)*onde[i].xy;}}
  if(loin>.001&&large>.5){float H=0.;vec2 G=vec2(0.);houle(onde[5],p,1.,H,G);houle(onde[6],p,0.,H,G);h+=H*loin;g+=G*loin;}
  return h;}
float vague(vec2 p,float t,out vec2 g){return vagueF(p,g,1.,1.);}`;

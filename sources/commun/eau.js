// L'eau du jeu, choisie par l'utilisateur après essai (branche essai/eau-webgpu, dossier essais/eau).
// Grandes vagues : MER (vagues.js), les mêmes que pour la pirogue. Petites vagues : deux carreaux répétables, recalculés à chaque image selon le vent.
// Dessous : fond, corail, filets de lumière, couleur prise par l'eau traversée. Profondeur : vrais lagons (lag0, lag1) sur la carte réelle, fond inventé dans le lagon des leçons, abîme au large.
function creerEau(U, leger, obstacles) {
  const NB = leger ? 32 : 44, r = alea(77), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(), oeil = new THREE.Camera(); quad.frustumCulled = false; sc.add(quad);
  function carreau(L, k0, k1, etale) {
    const n = 256, rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
    const S = [], onde = [], force = new Float32Array(NB);
    for (let i = 0; i < NB; i++) { const k = k0 * Math.pow(k1 / k0, (i * .618034 + .37) % 1), a = (i + r()) / NB * 2 * Math.PI, x = Math.round(Math.cos(a) * k), z = Math.round(Math.sin(a) * k) || 1, l = Math.hypot(x, z), q = l * 2 * Math.PI / L; S.push({ x: x / l, z: z / l, w: Math.sqrt(9.81 * q + 7.4e-5 * q * q * q), p: r() * 6.2832 }); onde.push(new THREE.Vector4(x * 2 * Math.PI, z * 2 * Math.PI, 0, 0)); }   // toutes les directions ; le vent choisit lesquelles se lèvent
    const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { o: { value: onde }, f: { value: force } }, vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform vec4 o[${NB}];uniform float f[${NB}];varying vec2 p;void main(){vec3 r=vec3(0.);for(int i=0;i<${NB};i++){if(f[i]<.004)continue;float a=dot(o[i].xy,p)-o[i].z;r+=f[i]*vec3(normalize(o[i].xy)*(cos(a)+.22*cos(a*2.)),sin(a));}gl_FragColor=vec4(r,dot(r.xy,r.xy));}` });   // a : pente au carré ; réduite avec l'image, elle dit combien de vagues on ne voit plus
    return { rt, maj(rendu, t, dx, dz) { let s = 0; S.forEach((q, i) => { const a = Math.acos(borne(q.x * dx + q.z * dz, -1, 1)); force[i] = Math.exp(-a * a / (2 * etale * etale)); s += force[i] * force[i]; onde[i].z = (q.w * t + q.p) % (2 * Math.PI); }); s = Math.sqrt(2 / s); for (let i = 0; i < NB; i++) force[i] *= s; quad.material = mat; rendu.setRenderTarget(rt); rendu.render(sc, oeil); } };
  }
  const c1 = carreau(17, 5, 22, .6), c2 = carreau(3.9, 5, 26, .85);
  Object.assign(U, { car1: { value: c1.rt.texture }, car2: { value: c2.rt.texture }, fondL: { value: 1 }, finA: { value: null }, finC: { value: null }, finP: { value: new THREE.Vector4() }, ileL: { value: Array.from({ length: 9 }, (_, i) => { const o = obstacles[i]; return o ? new THREE.Vector4(o[0], o[1], o[2], 0) : new THREE.Vector4(); }) } });

  // disque à mailles de plus en plus larges, centré sur le bateau
  const R = leger ? 90 : 150, N = leger ? 128 : 224, pos = [], idx = [];
  for (let i = 0; i <= R; i++) { const r = i === 0 ? 0 : .32 * i + 10500 * Math.pow(i / R, 5.6); for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx);
  const eau = new THREE.Mesh(ge, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: U,
    vertexShader: GLSL_VAGUES + `uniform vec2 centre;uniform mat4 reflM;varying vec3 w;varying vec4 r;
    void main(){vec3 p=position;p.xz+=centre;vec2 g;float d=length(position.xz);p.y=vagueF(p.xz,g,1.-smoothstep(mix(120.,90.,large),mix(320.,240.,large),d),1.-smoothstep(300.,1100.,d));w=p;r=reflM*vec4(p.x,niveau,p.z,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: GLSL_CIEL + GLSL_VAGUES + `uniform sampler2D tex,refl,car1,car2,lag0,lag1,finA,finC;uniform vec4 finP;uniform float t,vm,reel,fondL;uniform vec4 bateau,lagP0,lagP1,front[3],ileL[9];uniform vec2 avant;varying vec3 w;varying vec4 r;
    float b(vec2 p){return texture2D(tex,p).b;}
    vec3 lagon(sampler2D l,vec4 p,vec2 x){vec2 q=(x-p.xy)*p.zw;return p.z>0.&&q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.?texture2D(l,q).rgb:vec3(0.);}   // r : clarté (profondeur), g : récif, b : houle qui casse
    vec4 pentes(vec2 p,float vent){                                  // pente x, z, variance perdue, hauteur
      float m=.00512*vent+.003*smoothstep(0.,3.,vent);vec4 A=texture2D(car1,p/17.),B=texture2D(car2,p/3.9),C=texture2D(car1,mat2(.8,-.6,.6,.8)*p/47.);
      float ri=mix(.55,1.45,smoothstep(.36,.64,b(p*.0042-avant*t*.0005)*.6+b(p.yx*.0113)*.4));vec3 e=sqrt(m*vec3(.42,.40,.18))*ri;   // l'air n'est pas égal partout
      vec3 v=max(vec3(A.a-dot(A.xy,A.xy),B.a-dot(B.xy,B.xy),C.a-dot(C.xy,C.xy)),0.);
      return vec4(A.xy*e.x+B.xy*e.y+mat2(.8,.6,-.6,.8)*C.xy*e.z,dot(v,e*e),A.z*.6+C.z*.4);}
    float profondeur(vec2 p){float d=mix(13.,1.7,smoothstep(.40,.64,b(p*.0021+.31)*.62+b(p.yx*.0067)*.38));for(int i=0;i<9;i++){float q=length(p-ileL[i].xy)-ileL[i].z;d=min(d,max(q*.07,.05)+smoothstep(60.,260.,q)*14.);}return d;}
    float filets(vec2 p){vec2 k=(texture2D(tex,p*.051+t*.011).rg-.5)*.9;float x=b(p*.093+k*.16+vec2(.017,.011)*t),y=b(p.yx*.117-k.yx*.13+vec2(-.013,.019)*t);return pow(1.-min(abs(x-y)*5.2,1.),5.)*1.9;}
    void main(){
      vec2 p=w.xz;vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 g;float hv=vagueF(p,g,exp(-D*.006),1.);vec4 air=airEn(p);float vent=mix(vm,air.r*25.,large),ris=smoothstep(1.06,1.5,vent/max(vm,.5))*large;
      vec4 q=pentes(p,vent);vec2 n=g+q.xy;vec3 N=normalize(vec3(-n.x,1.,-n.y));float nv=max(dot(N,V),.02),ru=q.z+.0006+(1.-exp(-D*.006))*dot(g,g)*.5;
      float F=min(pow(1.-nv,5.*exp(-1.6*sqrt(ru)))*.98/(1.+18.*ru)+.02,.9);
      // reflet
      vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y)+sqrt(ru)*.35;Rf=normalize(Rf);vec3 s=ciel(Rf);vec4 m=texture2DProj(refl,r+vec4(n*vec2(.10,.16)*clamp(14./D,.25,1.)*r.w,0.,0.));s=mix(s,m.rgb,m.a);
      s=mix(s,vec3(dot(s,vec3(.33)))*.62,air.g*.8*large)*(1.-.22*ris);
      // sous la surface
      vec3 Rr=-V-N*.33;Rr.y=min(Rr.y,-.35);Rr=normalize(Rr);vec2 p1=p+Rr.xz*4.;vec3 lg=vec3(0.),vraie=vec3(0.);float prof=60.,fi=0.;
      if(reel>.5){vec2 x=p1+(texture2D(tex,p*.021).rg-.5)*7.;lg=max(lagon(lag0,lagP0,x),lagon(lag1,lagP1,x));
        if(finP.z>0.){vec2 f=(p1+(x-p1)*.35-finP.xy)*finP.z,m=min(f,1.-f);if(m.x>0.&&m.y>0.){vec4 a=texture2D(finA,f);fi=smoothstep(0.,.06,min(m.x,m.y))*a.a;lg=mix(lg,a.rgb,fi);vraie=texture2D(finC,f).rgb;vraie*=vraie;}}   // côte fine : carte à 10 m et couleur vue par satellite
        float c=clamp(lg.x+(b(p*.0113+.2)-.5)*.08*smoothstep(.1,.4,lg.x),0.,1.);prof=c<.3?mix(45.,11.,c/.3):c<.62?mix(11.,4.,(c-.3)/.32):mix(4.,.5,(c-.62)/.38);}
      else if(fondL>.5)prof=profondeur(p1);
      float route=prof/-Rr.y;vec3 T=exp(-vec3(.40,.070,.046)*(route+prof)),S=mix(vec3(.004,.165,.205),vec3(.002,.066,.125),smoothstep(16.,42.,prof)),so=S;
      if(prof<44.){vec2 f=p+Rr.xz*route;float gr=b(f*.19)*.5+b(f.yx*.071)*.5,co=reel>.5?smoothstep(.36,.62,lg.y)*.9:smoothstep(.55,.66,b(f*.0173+.7)*.55+b(f.yx*.049)*.45)*smoothstep(1.2,2.6,prof);
        vec3 sable=vec3(.80,.71,.53)*(.95+(b(vec2(f.x*.09,f.y*.42))-.5)*.22+(gr-.5)*.3),recif=mix(vec3(.055,.075,.045),vec3(.27,.22,.12),smoothstep(.36,.66,gr));
        float lu=.72;if(D<260.)lu+=filets(f)*exp(-prof*.11-D*.018)*(1.-air.g*large);float om=1.-.5*smoothstep(.2,1.,1.-length((f-bateau.xy+soleil.xz/max(soleil.y,.3)*prof)/3.4));
        so=mix(sable,recif,co)*lu*om*T+S*(1.-T);if(fi>0.)so=mix(so,vraie*1.15*lu/.72*om*(.93+(gr-.5)*mix(.35,.9,co)),fi*smoothstep(.03,.2,lg.x)*.88);}
      so*=(1.-large*(.34*smoothstep(4.,14.,vent)*smoothstep(10.,40.,prof)+.5*air.g))*(1.-.38*ris);
      float cr=clamp(dot(g,vec2(.4,1.))*1.5+q.w*.05+.12,0.,1.);so+=mix(vec3(.02,.25,.22),vec3(.01,.20,.20),smoothstep(16.,42.,prof))*cr*(pow(max(dot(V,vec3(-soleil.x,.12,-soleil.z)),0.),3.)*.9+.16)*(1.-F)*(1.-.7*air.g*large);   // lumière à travers les crêtes
      vec2 e=p-bateau.xy;float ca=cos(bateau.z),sa=sin(bateau.z);vec2 l=vec2(e.x*ca-e.y*sa,e.x*sa+e.y*ca);so*=1.-.55*exp(-pow(l.x/.75,2.)-pow(l.y/4.6,4.))-.35*bateau.w*exp(-pow((l.x-2.25)/.4,2.)-pow(l.y/2.3,4.));   // ombre des coques
      vec3 col=mix(so*eauJ,s,F);
      // astre : éclats nets de près, traînée large au loin
      float nh=max(dot(N,normalize(V+soleil)),0.),a2=clamp(ru*2.+.0007,.0007,.2),d0=nh*nh*(a2-1.)+1.;col+=disque*min(a2/(d0*d0*3.1416)*(F+.02)*max(soleil.y,.05)*1.5,14.)*(1.-air.g*large);
      // houle qui casse sur le récif, eau sur la plage
      float ec=smoothstep(.3,.8,lg.z)*reel;if(ec>.02){float h1=b(p*.031+vec2(.013,-.02)*t),h2=b(mat2(.80,.60,-.60,.80)*p*.137+vec2(-.05,.03)*t),h3=b(mat2(.36,.93,-.93,.36)*p*.53+vec2(.05,.09)*t);
        col=mix(col,vec3(.80,.88,.89)*(.10+.9*jour),ec*smoothstep(.46,.78,h1*.34+h2*.36+h3*.30+.08+.08*sin(t*.8+h1*16.))*.88);}
      float ri=fondL*(1.-reel)*smoothstep(.75,.1,prof+sin(t*.7+b(p*.02)*14.)*.22)*smoothstep(.35,.6,b(p*.21+t*.01))*.8;
      // écume du vent
      float e1=b(p*.037-avant*t*.006)*.5+b(p.yx*.113+t*.004)*.32+b(p*.41)*.18,k=smoothstep(4.,15.,vent)*mix(1.,.45,smoothstep(20.,4.,prof)*reel),se=mix(.80,.53,k)-air.a*.16*large,lo=smoothstep(90.,600.,D);
      float zone=smoothstep(se,se+.2,e1+clamp(hv*.9,-.2,.35)*.24+q.w*.018);vec2 fl=p+n*2.2;
      float mo=0.;if(zone>.001&&vent+air.a*9.*large>4.2){float bu=smoothstep(.24,-.03,min(abs(b(fl*.13+t*.004)-.5),abs(b(fl.yx*.31-t*.006)-.5)*1.2)-(zone-.5)*.13)*smoothstep(.28,.62,b(fl*1.07)+zone*.22);mo=zone*mix(bu,.5,lo)*smoothstep(4.2,6.5,vent+air.a*9.*large)*.9;}
      if(large>.5){vec2 q1=vec2(dot(p,avant),dot(p,vec2(-avant.y,avant.x)));float st=b(vec2(q1.x*.006,q1.y*.09)+.2)*.6+b(vec2(q1.x*.017,q1.y*.23))*.4;mo=max(mo,.55*smoothstep(12.,17.,vent)*smoothstep(.55,.7,st));
        for(int i=0;i<3;i++){if(front[i].w<.02)continue;vec2 q=p-front[i].xy;float dq=length(q),av=dot(q/dq,avant),b1=(dq-front[i].z)/16.+(e1-.5)*4.;mo=max(mo,front[i].w*smoothstep(-.05,.45,av)*exp(-b1*b1)*smoothstep(.36,.55,e1+.1));}}
      col=mix(col,vec3(.86,.93,.94)*(.68+.35*max(dot(N,soleil),0.))*(.12+.88*jour)*(1.-.35*air.g*large),clamp(max(mo,ri),0.,.85));
      float fog=1.-exp(-pow(D*brume,1.5));col=mix(col,ciel(normalize(vec3(-V.x,.015,-V.z))),fog);
      gl_FragColor=vec4(max(col,0.),1.);${FIN}}`
  }));
  eau.frustumCulled = false; eau.renderOrder = 2;
  return { eau, detail(rendu) { let { x, y } = U.avant.value; const l = Math.hypot(x, y); if (l < .1) { x = 0; y = 1; } else { x /= l; y /= l; } c1.maj(rendu, U.t.value, x, y); c2.maj(rendu, U.t.value, x, y); } };   // à appeler avant de dessiner la scène
}

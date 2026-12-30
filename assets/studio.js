import * as THREE from 'three';
const halton = (i, b) => { let f = 1, r = 0; i++; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const SC = THREE.ShaderChunk; if (!SC.logdepthbuf_pars_fragment.includes('gInfo')) { SC.logdepthbuf_pars_fragment += '\nlayout(location = 1) out highp vec4 gInfo;\n'; SC.logdepthbuf_fragment = 'gInfo = vec4(0.);\n' + SC.logdepthbuf_fragment; }
const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const FSV = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const SUN = V3(-0.42, -0.5, 0.8).normalize();
const DOTS = `float dots(vec2 p,float v){ p=mat2(.866,.5,-.5,.866)*p*6.2831853/dotPx; return step(1.-v,.5+.25*(cos(p.x)+cos(p.y))); }`;
const SHARED = { dotPx: { value: 10 }, zspan: { value: new THREE.Vector2(0, 1) }, rimC: { value: new THREE.Color('#ffffff') } };

export class Studio {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.n = 0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
    const l = this.key = new THREE.DirectionalLight('#ffffff', Math.PI); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); l.shadow.radius = 1; l.shadow.bias = -0.0004; scene.add(l, l.target);
    this.sky = { cA: { value: new THREE.Color('#ffffff') }, cB: { value: new THREE.Color('#99aadd') }, cen: { value: new THREE.Vector2(0.5, 0.5) }, res: { value: new THREE.Vector2(1, 1) }, dotPx: SHARED.dotPx, ray: { value: 1 }, cR: { value: new THREE.Color('#334') } };
    const back = new THREE.Mesh(TRI, new THREE.ShaderMaterial({ uniforms: this.sky, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: `uniform vec3 cA,cB,cR; uniform vec2 cen,res; uniform float dotPx,ray;
#include <logdepthbuf_pars_fragment>
${DOTS}
float hs(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ gInfo=vec4(0.); vec2 q=(gl_FragCoord.xy/res-cen); q.x*=res.x/res.y; float r=length(q), a=atan(q.y,q.x)/6.2831853+.5;
float g=smoothstep(.12,1.02,r); vec3 c=mix(cA,cB,g);
float s=a*34., id=floor(s), f=fract(s); float w=.18+.34*hs(id), at=.48+.30*hs(id+7.), on=step(abs(f-.5),w*smoothstep(at,at+.9,r)*ray); c=mix(c,cR,on*.42);
c=mix(c,cR,dots(gl_FragCoord.xy,smoothstep(.8,1.35,r)*.5)*.5); gl_FragColor=vec4(c,1.); }` })); back.frustumCulled = false; back.renderOrder = -100; scene.add(back);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: '#020104', opacity: 0.55 })); this.floor.receiveShadow = true; this.floor.renderOrder = -10; this.floor.material.depthWrite = false; scene.add(this.floor);
    this.cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const T = () => ({ value: null });
    this.mix = new THREE.ShaderMaterial({ uniforms: { a: T(), b: T(), info: T(), dep: T(), w: { value: 1 }, px: { value: new THREE.Vector2() }, R: { value: 2 }, rot: { value: 0 }, nf: { value: new THREE.Vector2(0.05, 200) }, size: { value: 5 }, cut: { value: 0 } }, vertexShader: FSV, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `varying vec2 vUv; uniform sampler2D a,b,info,dep; uniform float w,R,rot,size,cut; uniform vec2 px,nf;
const vec2 L=vec2(-.707,.707);
float inv(vec2 p){ float d=texture2D(dep,p).x; return (nf.y-d*(nf.y-nf.x))/(nf.x*nf.y); }
float ink(){ vec4 c=texture2D(info,vUv); float d0=texture2D(dep,vUv).x, idc=floor(c.z+.01);
 for(int i=0;i<8;i++){ float an=rot+float(i)*.7853982; vec2 d=vec2(cos(an),sin(an)); float k=dot(d,L); vec2 u0=vUv+d*R*.85*px; vec4 s=texture2D(info,u0);
  if(s.z<0. && abs(s.z-c.z)>.5 && (c.z>=0. || texture2D(dep,u0).x<d0)) return 1.;
  if(c.z<0.) continue;
  vec2 u1=vUv+d*R*(1.+.62*k)*px; s=texture2D(info,u1); if(s.z>=0. && abs(floor(s.z+.01)-idc)>.5 && texture2D(dep,u1).x<d0) return 1.;
  vec2 u2=vUv+d*R*(1.-.62*k)*.8*px; s=texture2D(info,u2); if(s.z>=0. && abs(floor(s.z+.01)-idc)>.5 && texture2D(dep,u2).x>=d0) return 1.; }
 if(idc>1.){ float fr=fract(c.z+.01), cr=step(.2,fr), lim=fr>.4?.86:.78, w0=inv(vUv); for(int i=0;i<4;i++){ float an=rot+float(i)*.7853982; vec2 o=vec2(cos(an),sin(an))*R*(fr>.4?.42:.6)*px; vec4 p=texture2D(info,vUv+o), q=texture2D(info,vUv-o); if(floor(p.z+.01)!=idc||floor(q.z+.01)!=idc) continue;
   if(cr>.5 && dot(p.xy,q.xy)+sqrt(max(0.,1.-dot(p.xy,p.xy)))*sqrt(max(0.,1.-dot(q.xy,q.xy)))<lim) return 1.;
   if(abs(inv(vUv+o)+inv(vUv-o)-2.*w0)>size*.022*w0*w0) return 1.; } }
 return 0.; }
void main(){ float k=ink(); vec4 c=vec4(mix(texture2D(b,vUv).rgb,vec3(.0028,.0022,.006),k),1.); if(cut>.5&&k<.5&&abs(texture2D(info,vUv).z)<1.) c=vec4(0.); gl_FragColor=w>=1.?c:mix(texture2D(a,vUv),c,w); }` });
    this.out = new THREE.ShaderMaterial({ uniforms: { a: T() }, vertexShader: FSV, fragmentShader: 'varying vec2 vUv; uniform sampler2D a; void main(){ vec4 t=texture2D(a,vUv); gl_FragColor=vec4(t.rgb/max(t.a,.001),1.);\n#include <colorspace_fragment>\nif(t.a<.999){ gl_FragColor=vec4(gl_FragColor.rgb*t.a,t.a); return; } float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)+fract(sin(dot(gl_FragCoord.xy,vec2(39.346,11.135)))*24634.6345)-1.; gl_FragColor.rgb+=n/255.; }', depthTest: false, depthWrite: false, toneMapped: false });
    this.fs = new THREE.Scene(); this.quad = new THREE.Mesh(TRI, this.mix); this.quad.frustumCulled = false; this.fs.add(this.quad); this.colours(['#5c3416', '#0e0913']);
  }
  colours([a, b, ray = 1]) { this.sky.cA.value.set(a); this.sky.cB.value.set(b); this.sky.cR.value.set(b).lerp(this.sky.cA.value, 0.55); this.sky.ray.value = ray; this.n = 0; }
  place(f, floor = true) {
    const c = this.c = V3((f.x[0] + f.x[1]) / 2, (f.y[0] + f.y[1]) / 2, (f.z[0] + f.z[1]) / 2), R = this.R = Math.hypot(f.x[1] - f.x[0], f.y[1] - f.y[0], f.z[1] - f.z[0]) / 2; const fz = this.fz = f.z[0] - (f.gap ?? 0.03) * R;
    this.floor.visible = this.hasFloor = floor; this.floor.position.set(c.x, c.y, fz); this.floor.scale.setScalar(R * 12); SHARED.zspan.value.set(f.z[0], f.z[1]); this.mix.uniforms.size.value = R;
    const l = this.key, s = l.shadow.camera, q = R * 1.32; l.target.position.copy(c); l.position.copy(c).addScaledVector(SUN, R * 3.4); s.left = s.bottom = -q; s.right = s.top = q; s.near = 0.1; s.far = R * 7; s.updateProjectionMatrix(); l.shadow.normalBias = R * 0.004; this.n = 0;
  }
  resize(w, h, dpr) {
    const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); if (W === this.W && H === this.H) return; this.W = W; this.H = H; [this.rt, this.a, this.b].forEach((t) => t?.dispose()); const T = THREE.HalfFloatType, N = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: T, count: 2, minFilter: N, magFilter: N, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); this.a = new THREE.WebGLRenderTarget(W, H, { type: T, depthBuffer: false }); this.b = this.a.clone(); this.n = 0;
    const small = Math.min(w, h) < 420 ? 0.8 : 1; SHARED.dotPx.value = 5.4 * dpr * small; this.sky.res.value.set(W, H); this.mix.uniforms.px.value.set(1 / W, 1 / H); this.mix.uniforms.R.value = 1.75 * dpr * small;
  }
  reset() { this.n = 0; }
  sample(cam, k = 1) {
    const r = this.r, u = this.mix.uniforms; cam.updateMatrixWorld(); const v = this.c.clone().project(cam); this.sky.cen.value.set(THREE.MathUtils.clamp(v.x * 0.5 + 0.5, 0.2, 0.8), THREE.MathUtils.clamp(v.y * 0.5 + 0.5, 0.3, 0.7)); u.nf.value.set(cam.near, cam.far);
    for (let j = 0; j < k; j++) { const i = this.n; r.shadowMap.autoUpdate = j === 0; cam.setViewOffset(this.W, this.H, halton(i, 2) - 0.5, halton(i, 3) - 0.5, this.W, this.H); cam.updateMatrixWorld();
      r.setRenderTarget(this.rt); r.render(this.scene, cam); this.quad.material = this.mix; u.a.value = this.a.texture; u.b.value = this.rt.textures[0]; u.info.value = this.rt.textures[1]; u.dep.value = this.rt.depthTexture; u.w.value = 1 / (i + 1); u.rot.value = 0.7853982 * halton(i, 5); r.setRenderTarget(this.b); r.render(this.fs, this.cam2); [this.a, this.b] = [this.b, this.a]; this.n++; }
    cam.clearViewOffset(); r.shadowMap.autoUpdate = true; this.quad.material = this.out; this.out.uniforms.a.value = this.a.texture; r.setRenderTarget(null); r.render(this.fs, this.cam2);
  }
}

const TC = new THREE.Color(), grey = (c) => { if (c === 'plaster') return 1; const h = '#' + TC.set(c).getHexString(); if (h === '#f1edff') return -1; const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), a = Math.max(...v), b = Math.min(...v); return a - b < 0.12 ? (a + b) / 2 : -1; };
const slate = (s, l) => '#' + TC.setHSL(0.697, s, l, THREE.SRGBColorSpace).getHexString();
export const tint = (c) => { const l = grey(c); return l < 0 ? c : l < 0.2 ? '#f1edff' : slate(0.23, 0.2 + 0.27 * l); };
export const lineTint = (c) => { const l = grey(c); return l < 0 ? c : l < 0.2 ? '#f1edff' : slate(0.3, 0.48 + 0.34 * l); };

let ids = 0;
const PARS = `uniform float uHi,uLine,uGloss,uCrease,uOut,uFig,dotPx; uniform vec2 zspan; uniform vec3 rimC; varying float vOid; varying vec3 vWp;\n${DOTS}`;
const SHADE = `vec3 base=diffuseColor.rgb, Ld=directionalLights[0].direction; float ndl=dot(normal,Ld), sh=(receiveShadow&&ndl>.02)?step(.5,reflectedLight.directDiffuse.x/ndl):1.;
float lum=dot(base,vec3(.3,.59,.11)); vec3 lo=mix(base*vec3(.27,.20,.42),vec3(.36,.37,.66)*lum,smoothstep(.55,.95,lum)), hi=lum<.02?base+vec3(.05,.08,.24):(uFig>.5?mix(base,vec3(1.),.42):base*1.3+vec3(.012)), nw=inverseTransformDirection(normal,viewMatrix), col=base;
if(uLine>.5){ col=mix(base,lo,step(ndl,-.12)); col=mix(col,hi,step(.8,ndl)); }
else if(uFig>.5){ float k=ndl>.16?mix(-.4,ndl,sh):ndl; col=mix(base,lo,dots(gl_FragCoord.xy,smoothstep(.30,.08,k))); col=mix(col,mix(base,hi,.55),step(.9,k)); vec3 V=normalize(vViewPosition); float rim=step(.58,1.-dot(normal,V))*step(.30,dot(nw,vec3(.75,.25,.35))); col=mix(col,mix(base,rimC,.7),rim); }
else { float k=mix(-.4,ndl,sh); col=mix(base,lo,uGloss>.5?step(k,.12):step(k,.30)*.5+step(k,-.02)*.5); col=mix(col,hi,uGloss>.5?step(.86,k):step(.7,k)*step(.9,nw.z)*uCrease*uHi);
 if(uGloss>.5) col=mix(col,vec3(1.),step(.975,dot(normal,normalize(Ld+normalize(vViewPosition))))*sh); }
gl_FragColor=vec4(col,diffuseColor.a); gInfo=vec4(normal.xy,uLine>.5?-(2.+vOid):2.+vOid+uCrease*.25,uOut);`;
export function solid(c, { opacity = 1, side = THREE.FrontSide, kind = 'solid', ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ color: kind === 'figure' ? c : tint(c), side, transparent: opacity < 1, opacity, depthWrite: o.depthWrite ?? opacity > 0.6 }); ids = (ids + 41) % 240; const u = m.userData.u = { oid: { value: ids }, uLine: { value: kind === 'line' ? 1 : 0 }, uGloss: { value: kind === 'round' ? 1 : 0 }, uCrease: { value: kind === 'solid' ? 1 : kind === 'figure' ? 2 : 0 }, uFig: { value: kind === 'figure' ? 1 : 0 }, uOut: { value: opacity > 0.6 ? 1 : 0 }, uHi: { value: 1 } };
  m.onBeforeRender = () => { u.uOut.value = m.opacity > 0.6 ? 1 : 0; }; m.userData.key = '';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, SHARED); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float oid; varying float vOid; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOid=oid;\n#ifdef USE_INSTANCING\nvOid=mod(oid+float(gl_InstanceID)*37.,241.);\n#endif').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWp=(modelMatrix*wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n' + PARS).replace('#include <lights_fragment_begin>', 'material.diffuseColor=vec3(1.);\n#include <lights_fragment_begin>').replace('#include <opaque_fragment>', SHADE); m.userData.extra?.(s); };
  m.customProgramCacheKey = () => 'comic' + m.userData.key; return m;
}
export const paint = (m, c) => { m.color.set(m.userData.u?.uLine.value ? lineTint(c) : tint(c)); };

export function blockGeometry(zoff = 0) { const S = 5, g = new THREE.BoxGeometry(1, 1, 1, S, S, S), p = g.attributes.position, n = new Float32Array(p.count * 3), q = V3(), half = 0.5 / S; for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const s = V3(Math.sign(q.x), Math.sign(q.y), Math.sign(q.z)); q.set(q.x - s.x * half, q.y - s.y * half, q.z - s.z * half).normalize(); n.set([q.x, q.y, q.z], 3 * i); p.setXYZ(i, s.x * 0.5, s.y * 0.5, s.z * 0.5 + zoff); } g.setAttribute('aN', new THREE.BufferAttribute(n, 3)); return g; }
export function bevelled(m, bevel, zoff = 0) { m.userData.key += 'bevel'; m.userData.extra = (s) => { s.uniforms.bevel = { value: bevel * 0.22 }; s.uniforms.zoff = { value: zoff }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aN; uniform float bevel; uniform float zoff;').replace('#include <beginnormal_vertex>', '#ifdef USE_INSTANCING\nmat4 BM=instanceMatrix;\n#else\nmat4 BM=modelMatrix;\n#endif\nvec3 sc=max(vec3(length(BM[0].xyz),length(BM[1].xyz),length(BM[2].xyz)),vec3(1e-5)); float bv=min(bevel,.45*min(sc.x,min(sc.y,sc.z))); vec3 objectNormal=aN*sc;').replace('#include <begin_vertex>', 'vec3 cp=position-vec3(0.,0.,zoff); vec3 transformed=cp*(1.-2.*bv/sc)+aN*bv/sc+vec3(0.,0.,zoff);'); }; return m; }

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { Studio, solid, paint, tint, lineTint, blockGeometry, bevelled } from './studio.js';
import { tex } from './tex.js'; import { heroGroup } from './heroes.js';

export const C = { ink: '#f1edff', soft: '#cfc6f0', dim: '#9b92c4', rule: '#6b629a', plaster: 'plaster', gold: '#f5323a', blue: '#3f8dff', rose: '#22c07c', goldLight: '#ff9285', blueLight: '#9accff', roseLight: '#8ff0c2', yellow: '#eeb52a' };
export const SKIES = { home: ['#3a2454', '#08060f'], t1: ['#40300f', '#09070c'], t2: ['#12365a', '#05080f'], t3: ['#4a1a3c', '#0a0611'], t4: ['#48210f', '#0b060a'], t5: ['#1a4019', '#050b08'], t6: ['#2f2168', '#070511'], t7: ['#41350a', '#0a0808'], t8: ['#0c3f3b', '#040b0a'] };
const RAMPS = {
  plaster: ['#453f6d', '#4e4778', '#575084', '#605990', '#6a629c'],
  mono: ['#453f6d', '#4e4778', '#575084', '#605990', '#6a629c'],
  heat: ['#2f2a5c', '#4d2f78', '#80358a', '#c2606c', '#f5a34c'],
  cool: ['#3a3468', '#3b479a', '#2f69d8', '#4aa0ff', '#a5dcff'],
  signed: ['#7cc4ff', '#2f74e6', '#453e72', '#b8566e', '#f5a34c'],
};
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const V = (a) => new THREE.Vector3(a[0], a[1], a[2] ?? 0);

const SURF_PARS = `
uniform vec3 ramp[5]; uniform vec2 zr; uniform float contour; uniform vec2 grid; uniform vec4 clipXY; uniform float lineInk; varying vec3 vP;
vec3 rampAt(float t){ t=clamp(t,0.,1.)*4.; int i=int(min(floor(t),3.)); float f=t-float(i); vec3 a=ramp[0],b=ramp[1]; if(i==1){a=ramp[1];b=ramp[2];} if(i==2){a=ramp[2];b=ramp[3];} if(i==3){a=ramp[3];b=ramp[4];} return mix(a,b,f); }
float ln(float v,float w){ float r=fwidth(v); float d=max(r,1e-5); float g=abs(fract(v-.5)-.5)/d; return (1.-smoothstep(w-.5,w+.5,g))*smoothstep(.0003,.003,r)*(1.-smoothstep(.3,.55,r)); }`;
const SURF_COL = `
if(vP.x<clipXY.x||vP.x>clipXY.y||vP.y<clipXY.z||vP.y>clipXY.w) discard;
float stp=contour>0.?contour:(zr.y-zr.x)/9.; vec3 base0=rampAt(((floor(vP.z/stp+1e-4)+.5)*stp-zr.x)/max(zr.y-zr.x,1e-6)); float Lk=0.; if(contour>0.) Lk=max(Lk,ln(vP.z/contour,1.7)*.92);
if(grid.x>0.) Lk=max(Lk,ln(vP.x/grid.x,1.)*.42); if(grid.y>0.) Lk=max(Lk,ln(vP.y/grid.y,1.)*.42);
diffuseColor.rgb=mix(base0,vec3(.006,.004,.013),Lk*lineInk);`;

class Kit {
  constructor(stage) { this.stage = stage; this.root = new THREE.Group(); this.labels = []; this.handles = []; this.trash = []; this.px = stage.px; stage.scene.add(this.root); }
  add(o, shadow = true) { if (shadow) { o.castShadow = true; o.receiveShadow = true; } this.root.add(o); return o; }

  surface({ x = [0, 1], y = [0, 1], nx = 72, ny = 72, f = () => 0, zr = [0, 1], ramp = 'plaster', contour = 0, grid = [0, 0], opacity = 1, lineInk = 1, base, solidSheet = false }) {
    const g = new THREE.BufferGeometry(), N = (nx + 1) * (ny + 1); const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), idx = new Uint32Array(nx * ny * 6);
    let k = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = c; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const u = { ramp: { value: RAMPS[ramp].map((c) => new THREE.Color(c)) }, zr: { value: new THREE.Vector2(...zr) }, contour: { value: contour }, grid: { value: new THREE.Vector2(...grid) }, clipXY: { value: new THREE.Vector4(-1e9, 1e9, -1e9, 1e9) }, lineInk: { value: lineInk } };
    const m = solid('plaster', { opacity, side: THREE.DoubleSide }); m.shadowSide = THREE.DoubleSide; m.userData.key = 'surf'; if (ramp !== 'plaster') m.userData.u.uHi.value = 0; /* a highlight on a heat map would read as another temperature */ m.userData.extra = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SURF_PARS).replace('#include <color_fragment>', SURF_COL); };
    const mesh = this.add(new THREE.Mesh(g, m)); mesh.frustumCulled = false; if (opacity < 0.7) mesh.castShadow = false;
    const wantSkirt = base !== null && opacity >= 1; let sk = null, sp = null, sn = null; const ring = []; if (wantSkirt) { for (let i = 0; i <= nx; i++) ring.push([i, 0, 0, -1]); for (let j = 0; j <= ny; j++) ring.push([nx, j, 1, 0]); for (let i = nx; i >= 0; i--) ring.push([i, ny, 0, 1]); for (let j = ny; j >= 0; j--) ring.push([0, j, -1, 0]); const R = ring.length; sp = new Float32Array(R * 6); sn = new Float32Array(R * 6); const si = []; for (let i = 0; i < R - 1; i++) { si.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('normal', new THREE.BufferAttribute(sn, 3)); sg.setIndex(si); ring.forEach((r, i) => { sn.set([r[2], r[3], 0, r[2], r[3], 0], 6 * i); }); sk = this.add(new THREE.Mesh(sg, solid('plaster', { side: THREE.DoubleSide }))); sk.frustumCulled = false; }
    const dx = (x[1] - x[0]) / nx, dy = (y[1] - y[0]) / ny;
    const api = { mesh, u,
      set(fn) {
        let p = 0, lo = 1e9, sheet = false; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const X = x[0] + i * dx, Y = y[0] + j * dy, r = fn(X, Y); if (typeof r === 'number') { pos[p] = X; pos[p + 1] = Y; pos[p + 2] = Number.isFinite(r) ? r : 0; } else { pos[p] = r[0]; pos[p + 1] = r[1]; pos[p + 2] = r[2]; sheet = true; } if (pos[p + 2] < lo) lo = pos[p + 2]; p += 3; }
        const at = (i, j) => 3 * (clamp(j, 0, ny) * (nx + 1) + clamp(i, 0, nx));
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1);
          const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[d] - pos[c], vy = pos[d + 1] - pos[c + 1], vz = pos[d + 2] - pos[c + 2];
          let n0 = uy * vz - uz * vy, n1 = uz * vx - ux * vz, n2 = ux * vy - uy * vx; const l = Math.hypot(n0, n1, n2) || 1; const q = at(i, j); nor[q] = n0 / l; nor[q + 1] = n1 / l; nor[q + 2] = n2 / l; }
        g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
        if (sk) { sk.visible = (!sheet || solidSheet) && mesh.visible; const b = Math.min(base ?? 1e9, lo - (zr[1] - zr[0]) * 0.055); ring.forEach((r, i) => { const q = at(r[0], r[1]), o = 6 * i; sp[o] = sp[o + 3] = pos[q]; sp[o + 1] = sp[o + 4] = pos[q + 1]; sp[o + 2] = pos[q + 2]; sp[o + 5] = b; }); sk.geometry.attributes.position.needsUpdate = true; }
        return api; },
      opacity(v) { m.opacity = v; m.transparent = v < 1; m.depthWrite = v > 0.6; mesh.visible = v > 0.01; if (sk) sk.visible = v >= 1; return api; },
      clip(x0, x1, y0, y1) { u.clipXY.value.set(x0 ?? -1e9, x1 ?? 1e9, y0 ?? -1e9, y1 ?? 1e9); if (sk) sk.visible = false; return api; },
      show(v) { mesh.visible = !!v; if (sk) sk.visible = !!v; return api; } };
    return api.set(f);
  }

  line(points, { color = C.ink, width = 2, dash = 0, opacity = 1, over = false } = {}) { return width >= 2.2 && !dash ? this.rod(points, { color, r: width * this.px * 0.62, opacity, kind: 'line' }) : this.hair(points, { color, width, dash, opacity, over }); }
  hair(points, { color, width, dash, opacity, over }) {
    const mat = new LineMaterial({ color: new THREE.Color(lineTint(color)), linewidth: width * 1.25, dashed: dash > 0, dashSize: dash, gapSize: dash * 0.8, transparent: true, depthWrite: false, opacity, worldUnits: false }); mat.resolution.copy(this.stage.res); if (over) mat.depthTest = false;
    const kit = this; let geo = null, ln = null, count = 0;
    const api = { get mesh() { return ln; }, mat,
      set(pts) {
        if (!pts || pts.length < 2) { if (ln) ln.visible = false; return api; } const n = pts.length;
        if (!ln || n !== count) { if (ln) { kit.root.remove(ln); geo.dispose(); } geo = new LineGeometry(); const flat = new Float32Array(n * 3); for (let i = 0; i < n; i++) { flat[3 * i] = pts[i][0]; flat[3 * i + 1] = pts[i][1]; flat[3 * i + 2] = pts[i][2] ?? 0; } geo.setPositions(flat); ln = new Line2(geo, mat); ln.frustumCulled = false; if (over) ln.renderOrder = 5; kit.root.add(ln); count = n; }
        else { const buf = geo.attributes.instanceStart.data, a = buf.array; for (let i = 0; i < n - 1; i++) { const p = pts[i], q = pts[i + 1], o = 6 * i; a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2] ?? 0; a[o + 3] = q[0]; a[o + 4] = q[1]; a[o + 5] = q[2] ?? 0; } buf.needsUpdate = true; }
        if (dash > 0) ln.computeLineDistances(); ln.visible = true; return api; },
      show(v) { if (ln) ln.visible = !!v; return api; }, color(c) { mat.color.set(lineTint(c)); return api; }, opacity(v) { mat.opacity = v; if (ln) ln.visible = v > 0.01; return api; } };
    this.trash.push(() => { geo && geo.dispose(); mat.dispose(); }); return points ? api.set(points) : api;
  }
  rod(points, { color = C.gold, r = 0.04, opacity = 1, sides = 12, kind = 'round' } = {}) {
    const mat = solid(kind === 'line' ? lineTint(color) : color, { opacity, kind }), CAP = 4, kit = this; let mesh = null, cap = 0, pos, nor; const cs = Array.from({ length: sides }, (_, i) => [Math.cos(2 * Math.PI * i / sides), Math.sin(2 * Math.PI * i / sides)]);
    const alloc = (rings) => { if (mesh) { kit.root.remove(mesh); mesh.geometry.dispose(); } cap = rings; pos = new Float32Array(rings * sides * 3); nor = new Float32Array(rings * sides * 3); const idx = new Uint32Array((rings - 1) * sides * 6); let k = 0; for (let i = 0; i < rings - 1; i++) for (let s = 0; s < sides; s++) { const a = i * sides + s, b = i * sides + (s + 1) % sides, c = a + sides, d = b + sides; idx[k++] = a; idx[k++] = b; idx[k++] = c; idx[k++] = b; idx[k++] = d; idx[k++] = c; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); mesh = kit.add(new THREE.Mesh(g, mat)); mesh.frustumCulled = false; };
    const api = { get mesh() { return mesh; }, mat, r,
      set(pts) {
        if (!pts || pts.length < 2) { if (mesh) mesh.visible = false; return api; } const n = pts.length, rings = n + 2 * CAP; if (!mesh || rings > cap || rings < cap * 0.4) alloc(rings);
        let tx = 1, ty = 0, tz = 0, found = false; for (let i = 1; i < n && !found; i++) { const a = pts[i][0] - pts[0][0], b = pts[i][1] - pts[0][1], c = (pts[i][2] ?? 0) - (pts[0][2] ?? 0), l = Math.hypot(a, b, c); if (l > 1e-7) { tx = a / l; ty = b / l; tz = c / l; found = true; } } if (!found) { mesh.visible = false; return api; }
        let ux = -tz * tx, uy = -tz * ty, uz = 1 - tz * tz, ul = Math.hypot(ux, uy, uz); if (ul < 0.05) { ux = 1 - tx * tx; uy = -tx * ty; uz = -tx * tz; ul = Math.hypot(ux, uy, uz); } ux /= ul; uy /= ul; uz /= ul;
        let o = 0; const ring = (px, py, pz, rad, sl) => { const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux; const cl = Math.sqrt(Math.max(0, 1 - sl * sl)); for (let s = 0; s < sides; s++) { const c = cs[s][0], d = cs[s][1], nx = c * ux + d * vx, ny = c * uy + d * vy, nz = c * uz + d * vz; pos[o] = px + nx * rad; pos[o + 1] = py + ny * rad; pos[o + 2] = pz + nz * rad; nor[o] = nx * cl + tx * sl; nor[o + 1] = ny * cl + ty * sl; nor[o + 2] = nz * cl + tz * sl; o += 3; } };
        for (let c = 0; c < CAP; c++) { const a = (1 - c / CAP) * Math.PI / 2, b = Math.sin(a) * r; ring(pts[0][0] - tx * b, pts[0][1] - ty * b, (pts[0][2] ?? 0) - tz * b, Math.cos(a) * r, -Math.sin(a)); }
        for (let i = 0; i < n; i++) { const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(n - 1, i + 1)]; let a = q1[0] - q0[0], b = q1[1] - q0[1], c = (q1[2] ?? 0) - (q0[2] ?? 0), l = Math.hypot(a, b, c); let k = 1; if (l > 1e-7) { a /= l; b /= l; c /= l; const e = p[0] - q0[0], f = p[1] - q0[1], g = (p[2] ?? 0) - (q0[2] ?? 0), m = Math.hypot(e, f, g); if (m > 1e-7) k = Math.min(1.7, 1 / Math.max(0.4, (e * a + f * b + g * c) / m)); tx = a; ty = b; tz = c; const d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; const ql = Math.hypot(ux, uy, uz); if (ql > 1e-6) { ux /= ql; uy /= ql; uz /= ql; } else { ux = Math.abs(tz) < 0.9 ? -tz * tx : 1; uy = Math.abs(tz) < 0.9 ? -tz * ty : 0; uz = Math.abs(tz) < 0.9 ? 1 - tz * tz : 0; const w = Math.hypot(ux, uy, uz) || 1; ux /= w; uy /= w; uz /= w; } } ring(p[0], p[1], p[2] ?? 0, r * k, 0); }
        const e = pts[n - 1]; for (let c = 1; c <= CAP; c++) { const a = c / CAP * Math.PI / 2, b = Math.sin(a) * r; ring(e[0] + tx * b, e[1] + ty * b, (e[2] ?? 0) + tz * b, Math.cos(a) * r, Math.sin(a)); }
        mesh.geometry.setDrawRange(0, (rings - 1) * sides * 6); mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.normal.needsUpdate = true; mesh.visible = true; return api; },
      show(v) { if (mesh) mesh.visible = !!v; return api; }, color(c) { paint(mat, c); return api; }, opacity(v) { mat.opacity = v; mat.transparent = v < 1; if (mesh) { mesh.visible = v > 0.01; mesh.castShadow = v > 0.5; } return api; } };
    return points ? api.set(points) : api;
  }
  curve(f, [a, b], n = 160, o = {}) { const mk = (g) => Array.from({ length: n + 1 }, (_, i) => g(a + (b - a) * i / n)); const l = this.line(mk(f), o); return { ...l, get mesh() { return l.mesh; }, set: (g) => l.set(mk(g)) }; }

  slab({ x = [0, 1], n = 80, f = () => 1, y0 = 0, y1 = 1, base = 0, color = C.gold, opacity = 1 }) {
    const g = new THREE.BufferGeometry(), nv = (n + 1) * 8 + 8, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = [];
    for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) { const a = s * 2 * (n + 1) + 2 * i; if (s === 0 || s === 2) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const e = 8 * (n + 1); idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e + 4, e + 5, e + 6, e + 4, e + 6, e + 7);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    const mat = solid(color, { opacity, side: THREE.DoubleSide }); mat.shadowSide = THREE.DoubleSide; const mesh = this.add(new THREE.Mesh(g, mat)); mesh.frustumCulled = false; if (opacity < 0.6) mesh.castShadow = false; let xr = x.slice(); const W = (v, X, Y, Z, a, b, c) => { const o = 3 * v; pos[o] = X; pos[o + 1] = Y; pos[o + 2] = Z; nor[o] = a; nor[o + 1] = b; nor[o + 2] = c; };
    const api = { mesh, mat, range(a, b) { xr = [a, b]; return api; },
      set(fn, ya = y0, yb = y1) { const Zs = new Float64Array(n + 1), h = (xr[1] - xr[0]) / n || 1e-6; for (let i = 0; i <= n; i++) { const q = fn(xr[0] + i * h); Zs[i] = Number.isFinite(q) ? q : base; } const S = 2 * (n + 1); for (let i = 0; i <= n; i++) { const X = xr[0] + i * h, Z = Zs[i], hi = Math.max(Z, base), lo = Math.min(Z, base), dz = (Zs[Math.min(n, i + 1)] - Zs[Math.max(0, i - 1)]) / (h * (i === 0 || i === n ? 1 : 2)), l = Math.hypot(dz, 1), a = -dz / l, c = 1 / l, v = 2 * i; W(v, X, ya, Z, a, 0, c); W(v + 1, X, yb, Z, a, 0, c); W(S + v, X, ya, hi, 0, -1, 0); W(S + v + 1, X, ya, lo, 0, -1, 0); W(2 * S + v, X, yb, lo, 0, 1, 0); W(2 * S + v + 1, X, yb, hi, 0, 1, 0); W(3 * S + v, X, yb, base, 0, 0, -1); W(3 * S + v + 1, X, ya, base, 0, 0, -1); }
        const ends = [[xr[0], Zs[0], -1], [xr[1], Zs[n], 1]]; ends.forEach(([X, Z, s], q) => { const v = 4 * S + 4 * q, hi = Math.max(Z, base), lo = Math.min(Z, base); const P = s < 0 ? [[yb, lo], [ya, lo], [ya, hi], [yb, hi]] : [[ya, lo], [yb, lo], [yb, hi], [ya, hi]]; P.forEach(([Y, zz], j) => W(v + j, X, Y, zz, s, 0, 0)); }); g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; return api; },
      show(v) { mesh.visible = !!v; return api; }, color(c) { paint(mat, c); return api; }, opacity(v) { mat.opacity = v; mat.transparent = v < 1; mat.depthWrite = v > 0.6; mesh.visible = v > 0.01; return api; } };
    return api.set(f);
  }

  bars(n, { color = C.gold, opacity = 1, bevel = 0.03 } = {}) {
    const mat = bevelled(solid(color, { opacity }), bevel, 0.5); mat.color.set('#ffffff'); const mesh = this.add(new THREE.InstancedMesh(blockGeometry(0.5), mat, n)); mesh.frustumCulled = false; if (opacity < 0.6) mesh.castShadow = false;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(); for (let i = 0; i < n; i++) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); mesh.setColorAt(i, col.set(tint(color))); }
    const api = { mesh, mat, n,
      set(i, { x = 0, y = 0, z = 0, w = 1, d = 1, h = 1, color: c }) { let H = h, Z = z; if (h < 0) { Z = z + h; H = -h; } M.compose(P.set(x, y, Z), Q, S.set(Math.max(w, 1e-5), Math.max(d, 1e-5), Math.max(H, 1e-4))); mesh.setMatrixAt(i, M); mesh.instanceMatrix.needsUpdate = true; if (c) { mesh.setColorAt(i, col.set(tint(c))); mesh.instanceColor.needsUpdate = true; } return api; },
      hide(i) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); mesh.instanceMatrix.needsUpdate = true; return api; }, show(v) { mesh.visible = !!v; return api; } };
    return api;
  }
  balls(n, { color = C.ink, r = 0.05, opacity = 1 } = {}) {
    const mat = solid(color, { opacity, kind: 'round' }); mat.color.set('#ffffff'); const mesh = this.add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 20), mat, n)); mesh.frustumCulled = false;
    const M = new THREE.Matrix4(), col = new THREE.Color(); for (let i = 0; i < n; i++) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); mesh.setColorAt(i, col.set(tint(color))); }
    const api = { mesh, set(i, p, rad = r, c) { M.makeScale(rad, rad, rad); M.setPosition(p[0], p[1], p[2] ?? 0); mesh.setMatrixAt(i, M); mesh.instanceMatrix.needsUpdate = true; if (c) { mesh.setColorAt(i, col.set(tint(c))); mesh.instanceColor.needsUpdate = true; } return api; }, hide(i) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); mesh.instanceMatrix.needsUpdate = true; return api; }, show(v) { mesh.visible = !!v; return api; } };
    return api;
  }
  ball(p, r = 0.06, color = C.gold) { const m = this.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), solid(color, { kind: 'round' }))); m.scale.setScalar(r); m.position.copy(V(p)); return { mesh: m, set(q, rad) { m.position.copy(V(q)); if (rad) m.scale.setScalar(rad); return this; }, show(v) { m.visible = !!v; return this; }, color(c) { paint(m.material, c); return this; } }; }
  box({ at = [0, 0, 0], size = [1, 1, 1], color = C.plaster, opacity = 1, bevel = 0.04 }) { const m = this.add(new THREE.Mesh(blockGeometry(0), bevelled(solid(color, { opacity }), bevel, 0))); m.frustumCulled = false; const E = opacity < 0.6 ? new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: C.ink, transparent: true, depthWrite: false })) : null; if (E) m.add(E); const api = { mesh: m, set(a, s) { m.position.copy(V(a)); if (s) m.scale.set(...s.map((q) => Math.max(q, 1e-5))); return api; }, show(v) { m.visible = !!v; return api; }, color(c) { paint(m.material, c); return api; }, opacity(v) { m.material.opacity = v; m.material.transparent = v < 1; m.visible = v > 0.01; return api; } }; return api.set(at, size); }

  sheet(corners, { color = C.blue, opacity = 0.25 } = {}) {
    const g = new THREE.BufferGeometry(); let n = corners.length; const cap = Math.max(n, 12), pos = new Float32Array(cap * 3), nor = new Float32Array(cap * 3), idx = []; for (let i = 1; i < cap - 1; i++) idx.push(0, i, i + 1); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = this.add(new THREE.Mesh(g, solid(color, { opacity, side: THREE.DoubleSide, kind: 'line', depthWrite: false })), false); m.frustumCulled = false; const A = new THREE.Vector3(), B = new THREE.Vector3(), rim = this.hair(null, { color: C.ink, width: 1.9, dash: 0, opacity: 1 });
    const api = { mesh: m, set(c) { n = c.length; if (n < 3) { m.visible = false; rim.show(false); return api; } m.visible = true; rim.set([...c, c[0]]); for (let i = 0; i < cap; i++) { const p = c[Math.min(i, n - 1)]; pos[3 * i] = p[0]; pos[3 * i + 1] = p[1]; pos[3 * i + 2] = p[2] ?? 0; } A.copy(V(c[1])).sub(V(c[0])); B.copy(V(c[2])).sub(V(c[0])); A.cross(B).normalize(); for (let i = 0; i < cap; i++) nor.set([A.x, A.y, A.z], 3 * i); g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; return api; }, opacity(v) { m.material.opacity = v; m.visible = v > 0.01; rim.opacity(Math.min(1, v * 8)); return api; }, color(c) { m.material.color.set(tint(c)); return api; }, show(v) { m.visible = !!v; rim.show(v); return api; } };
    return api.set(corners);
  }

  arrows(n, { color = C.ink, r = 0.018, head = 0.13, opacity = 1 } = {}) {
    const aid = (Kit.arrowId = ((Kit.arrowId || 0) + 53) % 240), mk = (geo) => { const mt = solid(color, { opacity, kind: 'line' }); mt.userData.u.oid.value = aid; mt.color.set('#ffffff'); const m = this.add(new THREE.InstancedMesh(geo, mt, n)); m.frustumCulled = false; return m; };
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 20); cyl.translate(0, 0.5, 0); const cone = new THREE.ConeGeometry(1, 1, 32); cone.translate(0, 0.5, 0);
    const A = mk(cyl), B = mk(cone), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
    const zero = (i) => { M.makeScale(0, 0, 0); A.setMatrixAt(i, M); B.setMatrixAt(i, M); }; for (let i = 0; i < n; i++) { zero(i); A.setColorAt(i, col.set(lineTint(color))); B.setColorAt(i, col); }
    const api = { meshes: [A, B], set(i, from, vec, c) { const L = Math.hypot(vec[0], vec[1], vec[2] ?? 0); if (L < 1e-4) zero(i); else { D.set(vec[0] / L, vec[1] / L, (vec[2] ?? 0) / L); Q.setFromUnitVectors(up, D); const h = Math.min(head, L * 0.45); M.compose(P.copy(V(from)), Q, S.set(r, L - h * 0.95, r)); A.setMatrixAt(i, M); P.addScaledVector(D, L - h); M.compose(P, Q, S.set(h * 0.36, h, h * 0.36)); B.setMatrixAt(i, M); } A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; if (c) { A.setColorAt(i, col.set(lineTint(c))); B.setColorAt(i, col); A.instanceColor.needsUpdate = B.instanceColor.needsUpdate = true; } return api; }, hide(i) { zero(i); A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; return api; }, show(v) { A.visible = B.visible = !!v; return api; } };
    return api;
  }
  arrow(from, vec, o = {}) { const a = this.arrows(1, { r: 0.03, head: 0.22, ...o }); a.set(0, from, vec); return { set(f, v, c) { a.set(0, f, v, c); return this; }, show(v) { a.show(v); return this; } }; }

  label(html, at, { anchor = 'c', tone = 'soft', size = 0, dy = 0 } = {}) {
    const el = document.createElement('div'); el.className = `lb lb-${anchor} t-${tone}`; if (size) el.style.fontSize = size + 'px'; el.innerHTML = tex(html); this.stage.layer.append(el);
    const L = { el, p: V(at), dy, on: true, html, set(q, h) { if (q) L.p.copy(V(q)); if (h !== undefined && h !== L.html) { L.html = h; el.innerHTML = tex(h); } return L; }, show(v) { L.on = !!v; return L; }, tone(t) { el.className = `lb lb-${anchor} t-${t}`; return L; } };
    this.labels.push(L); return L;
  }
  axes({ x, y, z, at = [0, 0, 0], color = C.ink, tone = 'ink' }) {
    const mk = (ax, d) => { if (!d) return; const [a, b, name, o = {}] = d; const P = (t, off = [0, 0, 0]) => { const p = at.slice(); p[ax] = t; return [p[0] + off[0], p[1] + off[1], p[2] + off[2]]; }; this.line([P(a), P(b)], { color, width: 1.8 }); const span = Math.abs(b - a), out = o.off ?? (ax === 0 ? [0, -0.07 * span, 0] : ax === 1 ? [-0.07 * span, 0, 0] : [-0.05 * span, 0, 0]);
      if (name) this.label(name, P(b, ax === 2 ? [0, 0, 0.07 * span] : ax === 0 ? [0.05 * span, 0, 0] : [0, 0.06 * span, 0]), { anchor: ax === 0 ? 'l' : 'c', tone });
      (o.ticks || []).forEach((t) => { const v = Array.isArray(t) ? t[0] : t, s = Array.isArray(t) ? t[1] : (o.fmt ? o.fmt(t) : String(t)); this.line([P(v), P(v, out.map((q) => q * 0.35))], { color, width: 1.2 }); if (s !== '') this.label(s, P(v, out), { tone: 'soft', size: 14 }); }); };
    mk(0, x); mk(1, y); mk(2, z);
  }
  floor({ x = [-1, 1], y = [-1, 1], z = 0, dx = 0.5, dy = 0.5, color = C.ink }) { const p = []; for (let v = x[0]; v <= x[1] + 1e-9; v += dx) p.push(v, y[0], z, v, y[1], z); for (let v = y[0]; v <= y[1] + 1e-9; v += dy) p.push(x[0], v, z, x[1], v, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = this.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: lineTint(color), transparent: true, opacity: 0.32, depthWrite: false })), false); return { mesh: m, show(v) { m.visible = !!v; } }; }

  handle(at, { r = 0.1, color = C.gold, plane = 'xy', onMove }) { const b = this.ball(at, r, color); const h = { mesh: b.mesh, plane, onMove, r, set(p) { b.set(p); return h; }, show(v) { b.show(v); return h; } }; this.handles.push(h); return h; }
  hero(at, { who = 'sigma', pose = 'stand', size = 1, turn = 0, colours } = {}) {
    const g = new THREE.Group(), kit = this; g.position.copy(V(at)); g.scale.setScalar(size); g.rotation.z = turn * Math.PI / 180; this.root.add(g); const shown = {}; let now = null, dead = false; this.trash.push(() => { dead = true; });
    const api = { group: g, set(p, t) { g.position.copy(V(p)); if (t !== undefined) g.rotation.z = t * Math.PI / 180; return api; }, size(v) { g.scale.setScalar(v); return api; }, show(v) { g.visible = !!v; return api; },
      pose(p) { if (p === now) return api; now = p; if (!shown[p]) shown[p] = heroGroup(who, p, colours).then((m) => { if (dead) return m; m.visible = now === p; g.add(m); kit.stage.kick(300); return m; }).catch((e) => { console.warn(e.message); return new THREE.Group(); }); for (const k in shown) shown[k].then((m) => { m.visible = k === now; kit.stage.kick(300); }); return api; } };
    return api.pose(pose);
  }
  readout(html) { this.stage.setReadout(html); }

  dispose() { this.labels.forEach((l) => l.el.remove()); this.trash.forEach((f) => f()); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); if (o.isInstancedMesh) o.dispose(); }); this.stage.scene.remove(this.root); }
}

const FINE = 48; // samples in a finished still
function drawer(o) {
  try { return new THREE.WebGLRenderer(o); } catch {
    globalThis.__flat = true; const own = { domElement: document.createElement('canvas'), shadowMap: {}, capabilities: { getMaxAnisotropy: () => 1 }, info: { render: {}, memory: {} }, getPixelRatio: () => 1, getRenderTarget: () => null };
    return new Proxy(own, { get: (t, k) => (k in t ? t[k] : () => undefined), set: (t, k, v) => { t[k] = v; return true; } });
  }
}
export class Stage {
  constructor() {
    this.el = document.createElement('div'); this.el.className = 'stage-in';
    this.renderer = drawer({ antialias: false, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: /^#\/(gallery|art)/.test(location.hash) });
    this.dpr = clamp(devicePixelRatio || 1, 2, 3); this.renderer.setPixelRatio(this.dpr); this.renderer.setClearColor(0x000000, 1);
    this.layer = document.createElement('div'); this.layer.className = 'lb-layer'; this.layer.setAttribute('aria-hidden', 'true');
    this.read = document.createElement('div'); this.read.className = 'readout'; this.read.setAttribute('aria-live', 'off');
    this.renderer.domElement.setAttribute('role', 'img'); this.renderer.domElement.tabIndex = 0; this.el.append(this.renderer.domElement, this.layer, this.read); if (globalThis.__flat) { const p = document.createElement('p'); p.className = 'no3d'; p.textContent = 'This picture needs 3D, and this browser has it switched off. The words, questions and answers all still work. For the pictures, try another browser or turn on graphics acceleration in the settings.'; this.layer.style.display = 'none'; this.el.append(p); }
    this.scene = new THREE.Scene(); this.res = new THREE.Vector2(800, 600); this.studio = new Studio(this.renderer, this.scene);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 200); this.camera.up.set(0, 0, 1); this.camera.position.set(4, -6, 4);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement); Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 2, maxDistance: 60, rotateSpeed: 0.7, zoomSpeed: 0.6, maxPolarAngle: Math.PI * 0.497 }); this.controls.enableZoom = false;
    this.controls.addEventListener('start', () => { this.camGoal = null; this.touched = true; }); this.controls.addEventListener('change', () => this.kick(120));
    this.cur = {}; this.goal = {}; this.t = 0; this.last = 0; this.visible = true; this.spp = 3; this.good = 0; this.bad = 0; this.awake = 0; this.px = 0.01;
    new ResizeObserver(() => this.size()).observe(this.el); new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; if (this.visible) this.kick(); }).observe(this.el);
    document.addEventListener('visibilitychange', () => this.kick()); this.drag();
  }
  mount(host) { if (this.el.parentNode !== host) host.prepend(this.el); this.size(); this.kick(); }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; if (w !== this.w || h !== this.h) { this.renderer.setSize(w, h, false); this.studio.resize(w, h, this.dpr); } this.res.set(w, h); this.w = w; this.h = h; this.camera.aspect = w / h; this.camera.fov = this.def?.fov ?? 28; this.camera.updateProjectionMatrix(); this.scene.traverse((o) => { if (o.material?.isLineMaterial) o.material.resolution.copy(this.res); }); if (this.def && this.kit && !this.touched) this.aim(this.view, true); this.kick(); }
  framing(view) {
    const f = this.def.frame, dir = V(view.pos).sub(V(view.target || [0, 0, 0])).normalize(); const P = []; for (const x of f.x) for (const y of f.y) for (const z of f.z) P.push(new THREE.Vector3(x, y, z));
    const w = this.w || 800, h = this.h || 600, big = w > 620, pad = this.def.inset || {}; const own = this.pads || {}, wide = w / h > 1.15; const L = (own.l || pad.left) && wide ? (own.l || pad.left) * w : big ? 58 : 30, R = (wide && own.r ? own.r : 0) + (big ? 48 : 30), T = h > 430 ? 66 : 46, B = pad.bottom != null ? pad.bottom : h > 430 ? 96 : 60;
    const x0 = -1 + 2 * L / w, x1 = 1 - 2 * R / w, y0 = -1 + 2 * B / h, y1 = 1 - 2 * T / h; const cam = this.camera.clone(), t = new THREE.Vector3((f.x[0] + f.x[1]) / 2, (f.y[0] + f.y[1]) / 2, (f.z[0] + f.z[1]) / 2); const k = Math.tan(cam.fov * Math.PI / 360); let D = Math.hypot(f.x[1] - f.x[0], f.y[1] - f.y[0], f.z[1] - f.z[0]) * 1.6; const q = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3();
    for (let i = 0; i < 24; i++) { cam.position.copy(t).addScaledVector(dir, D); cam.lookAt(t); cam.updateMatrixWorld(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of P) { q.copy(p).project(cam); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); } const s = Math.max((b - a) / (x1 - x0), (d - c) / (y1 - y0)); rt.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); t.addScaledVector(rt, ((a + b) / 2 - (x0 + x1) / 2) * k * cam.aspect * D * 0.9).addScaledVector(up, ((c + d) / 2 - (y0 + y1) / 2) * k * D * 0.9); D *= 1 + (s - 1) * 0.8; }
    if (view.zoom) { D /= view.zoom; if (view.at) t.lerp(V(view.at), 1 - 1 / view.zoom); } return { p: t.clone().addScaledVector(dir, D), t };
  }
  aim(view, now) { this.view = view; const g = this.def.frame ? this.framing(view) : { p: V(view.pos), t: V(view.target || [0, 0, 0]) }; if (now || reduced()) { this.camera.position.copy(g.p); this.controls.target.copy(g.t); this.camera.lookAt(g.t); this.camGoal = null; this.controls.update(); } else this.camGoal = g; }
  defaults(def) { const o = {}; for (const [k, p] of Object.entries(def.params || {})) o[k] = p.value; return o; }
  load(def, set = {}, view) {
    if (this.def?.id === def.id && this.kit) { this.set(set); if (view) this.look(view); return; }
    this.kit?.dispose(); this.setReadout(''); this.def = def; const f = def.frame || { x: [-3, 3], y: [-3, 3], z: [-1, 2] }; this.studio.place(f, def.floor !== false); this.studio.colours(def.sky || SKIES[def.topic] || SKIES.home); this.px = this.studio.R * 2.5 / 760; this.kit = new Kit(this); this.goal = { ...this.defaults(def), ...set }; this.cur = { ...this.goal }; this.t = 0; this.touched = false;
    this.view = view || def.camera; this.size(); this.aim(this.view, true);
    this.live = def.build(this.kit, this) || {}; this.live.update?.(this.cur, 0, 0); this.renderer.domElement.setAttribute('aria-label', def.alt || def.title || def.id); this.step(0, 8); this.kick((def.settle ?? 1) * 1000);
  }
  set(o, { now = false } = {}) { for (const k in o) { if (!(k in this.goal)) continue; this.goal[k] = o[k]; if (now || reduced() || typeof o[k] !== 'number' || this.def.params[k]?.snap) this.cur[k] = o[k]; } this.kick(); this.onparams?.(this.goal); }
  look(view) { this.touched = false; this.aim(view || this.def.camera); this.kick(); }
  glide(dt) { let on = false; const k = 1 - Math.exp(-dt * 7); for (const n in this.goal) { const a = this.cur[n], b = this.goal[n]; if (typeof b === 'number' && a !== b) { on = true; this.cur[n] = Math.abs(b - a) < 1e-4 * (1 + Math.abs(b)) ? b : a + (b - a) * k; } } if (this.camGoal) { on = true; const q = 1 - Math.exp(-dt * 3.4); this.camera.position.lerp(this.camGoal.p, q); this.controls.target.lerp(this.camGoal.t, q); if (this.camera.position.distanceTo(this.camGoal.p) < 0.004) this.camGoal = null; } return on; }
  step(sec = 0, fine = 32) { if (!this.def || !this.kit) return; const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { const dt = sec ? 1 / 60 : 0; if (!this.paused) this.t += dt; this.glide(dt); this.controls.update(); this.live.update?.(this.cur, this.t, dt); } this.studio.reset(); this.studio.sample(this.camera, fine); this.place(); }
  setReadout(h) { if (h === this._r) return; this._r = h; this.read.innerHTML = h ? tex(h) : ''; }
  kick(ms = 700) { this.awake = Math.max(this.awake, performance.now() + ms); if (!this.raf && !this.inside && this.visible && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.frame(t)); } }
  frame(now) {
    this.raf = 0; if (!this.visible || document.hidden || !this.def) return; this.inside = true; const ms = now - this.last, dt = Math.min(ms / 1000, 0.05); this.last = now;
    let busy = this.glide(dt); if (this.controls.update()) busy = true; if ((this.def.moves && !this.paused) || now < this.awake) busy = true;
    if (busy) { if (!this.paused) this.t += dt; try { this.live.update?.(this.cur, this.t, this.paused ? 0 : dt); } catch (e) { console.error('scene ' + this.def.id, e); this.def = null; this.inside = false; return; }
      if (ms < 19) { if (++this.good > 20 && this.spp < 10) { this.spp++; this.good = 0; } this.bad = 0; } else if (ms > 25 && ms < 250) { this.good = 0; if (++this.bad > 3 && this.spp > 1) { this.spp--; this.bad = 0; } }
      this.studio.reset(); this.studio.sample(this.camera, this.spp); this.place(); }
    else if (this.studio.n < FINE) this.studio.sample(this.camera, Math.max(2, this.spp)); else { this.inside = false; return; }
    this.inside = false; this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  place() { const v = new THREE.Vector3(); this.camera.updateMatrixWorld(); for (const l of this.kit.labels) { if (!l.on) { if (l._d !== 0) { l.el.style.display = 'none'; l._d = 0; } continue; } v.copy(l.p).project(this.camera); const off = v.z > 1; if (off) { l.el.style.display = 'none'; l._d = 0; continue; } if (l._d !== 1) { l.el.style.display = ''; l._d = 1; } l.el.style.transform = `translate(${((v.x + 1) / 2 * this.w).toFixed(1)}px,${((1 - v.y) / 2 * this.h + l.dy).toFixed(1)}px)`; } }
  drag() {
    const el = this.renderer.domElement, ray = new THREE.Raycaster(), m = new THREE.Vector2(), pl = new THREE.Plane(), hit = new THREE.Vector3(); let act = null;
    const aim = (e) => { const b = el.getBoundingClientRect(); m.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(m, this.camera); };
    const pick = (e) => { aim(e); let best = null, bd = 1e9; for (const h of this.kit?.handles || []) { if (!h.mesh.visible) continue; const s = h.mesh.position.clone().project(this.camera), dx = (s.x - m.x) * this.w / 2, dy = (s.y - m.y) * this.h / 2, d = Math.hypot(dx, dy); if (d < 26 && d < bd) { best = h; bd = d; } } return best; };
    const N = { xy: [0, 0, 1], xz: [0, 1, 0], yz: [1, 0, 0] };
    el.addEventListener('pointerdown', (e) => { const h = pick(e); if (!h) return; act = h; this.controls.enabled = false; el.setPointerCapture(e.pointerId); pl.setFromNormalAndCoplanarPoint(V(N[h.plane]), h.mesh.position); e.stopImmediatePropagation(); }, true);
    el.addEventListener('pointermove', (e) => { if (!act) { this.def?.hover?.((aim(e), ray), this, e); el.style.cursor = this.kit?.handles.length && pick(e) ? 'grab' : ''; return; } aim(e); if (ray.ray.intersectPlane(pl, hit)) { const p = act.onMove?.([hit.x, hit.y, hit.z]); if (p) act.mesh.position.copy(V(p)); this.kick(); } }, true);
    const up = () => { if (act) { act = null; this.controls.enabled = true; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key]; if (!d) return; e.preventDefault(); this.touched = true; const o = this.camera.position.clone().sub(this.controls.target), s = new THREE.Spherical().setFromVector3(new THREE.Vector3(o.x, o.z, -o.y)); s.theta += d[0]; s.phi = clamp(s.phi + d[1], 0.1, 1.55); const q = new THREE.Vector3().setFromSpherical(s); this.camera.position.set(q.x, -q.z, q.y).add(this.controls.target); this.kick(); });
  }
}
export { THREE };

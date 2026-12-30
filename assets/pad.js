export const COL = { ink: '#f3f0ff', soft: '#8f87b3', dim: '#4c4470', blue: '#6fb4ff', red: '#ff6b5e', gold: '#ffe14a', green: '#5fe0a4', orange: '#ffa24a', bg: '#0b0815' };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rgba = (c, a) => { const h = COL[c] || c; return `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`; };

export class Pad {
  constructor(host, onmove, ondrop) {
    this.cv = document.createElement('canvas'); this.cv.tabIndex = 0; host.append(this.cv); this.host = host; this.g = this.cv.getContext('2d');
    this.E = {}; this.cache = {}; this.t = 0; this.fade = 1; this.vis = true; this.onmove = onmove; this.ondrop = ondrop;
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host);
    this.io = new IntersectionObserver((e) => { this.vis = e[0].isIntersecting; if (this.vis) this.kick(); }); this.io.observe(host);
    const cv = this.cv, at = (e) => { const b = cv.getBoundingClientRect(); return [this.ux(e.clientX - b.left), this.uy(e.clientY - b.top)]; };
    const near = (e) => { const b = cv.getBoundingClientRect(), H = this.sc?.handles?.(this.s) || []; let best = null, d = e.pointerType === 'touch' ? 52 : 40; H.forEach((q, i) => { const L = Math.hypot(e.clientX - b.left - this.X(q.x), e.clientY - b.top - this.Y(q.y)); if (L < d) { d = L; best = i; } }); return best; };
    cv.addEventListener('pointerdown', (e) => { const i = near(e); if (i === null || e.button) return; e.preventDefault(); cv.focus({ preventScroll: true }); const q = this.sc.handles(this.s)[i], [x, y] = at(e); this.drag = { i, dx: q.x - x, dy: q.y - y }; try { cv.setPointerCapture(e.pointerId); } catch {} this.s.touched = true; cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', (e) => { if (!this.drag) { cv.style.cursor = near(e) !== null ? 'grab' : ''; return; } const [x, y] = at(e); this.sc.handles(this.s)[this.drag.i]?.set(x + this.drag.dx, y + this.drag.dy); this.onmove?.(); this.kick(); });
    const up = (e) => { if (!this.drag) return; const i = this.drag.i; this.drag = null; cv.style.cursor = 'grab'; if (e.type === 'pointerup') this.sc.handles(this.s)[i]?.drop?.(); this.onmove?.(); this.ondrop?.(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => { const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], q = this.sc?.handles?.(this.s)?.[0]; if (!D || !q) return; e.preventDefault(); e.stopPropagation(); const k = this.sc.key || 0.1; this.s.touched = true; if (q.turn) q.turn((D[0] || -D[1]) * -0.06); else q.set(q.x + D[0] * k, q.y + D[1] * k); this.onmove?.(); clearTimeout(this.kt); this.kt = setTimeout(() => { q.drop?.(); this.ondrop?.(); }, 500); });
  }
  off() { this.dead = true; this.ro.disconnect(); this.io.disconnect(); cancelAnimationFrame(this.raf); }
  size() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h || (this.w === w && this.h === h)) return; const d = Math.min(2, devicePixelRatio || 1); Object.assign(this, { w, h, d, small: w < 520 }); this.cv.width = w * d; this.cv.height = h * d; this.cache = {}; this.parts = null; this.place(); this.frame(performance.now(), true); }
  place() { if (!this.sc || !this.w) return; const [a, b, c, e] = this.sc.view, m = this.sc.pad ?? 26; this.k = Math.min((this.w - 2 * m) / (b - a), (this.h - 2 * m) / (e - c)); this.ox = (this.w - this.k * (b - a)) / 2 - a * this.k; this.oy = (this.h + this.k * (e - c)) / 2 + c * this.k; this.x0 = this.ux(0); this.x1 = this.ux(this.w); this.y0 = this.uy(this.h); this.y1 = this.uy(0); }
  X(v) { return this.ox + v * this.k; } Y(v) { return this.oy - v * this.k; } ux(p) { return (p - this.ox) / this.k; } uy(p) { return (this.oy - p) / this.k; }
  load(sc, s) { const same = this.sc === sc; this.sc = sc; this.s = s; if (!same) { this.E = {}; this.parts = null; this.cache = {}; this.t = 0; this.fade = still() ? 1 : 0; this.place(); } this.cv.setAttribute('aria-label', sc.alt || 'A picture you can move'); this.kick(); }
  kick() { if (!this.raf && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.frame(n)); } }
  /** Run by hand, for tests and stills. */
  step(sec) { for (let i = 0; i < sec * 30; i++) this.frame(this.last + 1000 / 30, true); }
  frame(now, once) {
    if (!once) { this.raf = 0; if (this.dead) return; if (!this.vis || document.hidden) { setTimeout(() => this.vis && this.kick(), 400); return; } }
    if (!this.sc || !this.w) return; const dt = Math.min(0.05, Math.max(0, (now - (this.last || now)) / 1000)); this.last = now; this.dt = dt; if (!still()) this.t += dt; this.fade = Math.min(1, this.fade + dt / 0.22);
    const g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h); g.globalAlpha = this.fade; g.lineCap = g.lineJoin = 'round'; this.sc.draw(this, this.s, this.t, dt);
    if (!once) this.raf = requestAnimationFrame((n) => this.frame(n));
  }
  /** Glide towards a value. Rate 9 settles in about a third of a second. */
  ease(k, to, rate = 9) { const v = this.E[k]; if (v === undefined || still()) return this.E[k] = to; return this.E[k] = v + (to - v) * (1 - Math.exp(-rate * this.dt)); }
  from(k, start, to, rate) { if (this.E[k] === undefined) this.E[k] = still() ? to : start; return this.ease(k, to, rate); }

  st(c, w, a = 1) { this.g.strokeStyle = rgba(c, a); this.g.lineWidth = w; } fl(c, a = 1) { this.g.fillStyle = rgba(c, a); }
  path(L, shut) { const g = this.g; g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(this.X(x), this.Y(y)) : g.moveTo(this.X(x), this.Y(y))); if (shut) g.closePath(); }
  line(L, c = 'ink', w = 3, a = 1, dash) { this.path(L); this.st(c, w, a); if (dash) this.g.setLineDash(dash === true ? [8, 9] : dash); this.g.stroke(); this.g.setLineDash([]); }
  curve(f, a, b, c, w, al, dash, n = 100) { this.line(Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n)), c, w, al, dash); }
  poly(L, c = 'blue', a = 0.25, w = 2, ea = 1) { this.path(L, true); this.fl(c, a); this.g.fill(); if (w) { this.st(c, w, ea); this.g.stroke(); } }
  arrow(x0, y0, x1, y1, c = 'blue', w = 4, a = 1) { const g = this.g, X = this.X(x0), Y = this.Y(y0), U = this.X(x1), V = this.Y(y1), L = Math.hypot(U - X, V - Y); if (L < 3 || a < 0.01) return; const ux = (U - X) / L, uy = (V - Y) / L, H = Math.min(7 + 2.6 * w, L * 0.65), W = H * 0.46; this.st(c, w, a); g.beginPath(); g.moveTo(X, Y); g.lineTo(U - ux * H * 0.9, V - uy * H * 0.9); g.stroke(); this.fl(c, a); g.beginPath(); g.moveTo(U, V); g.lineTo(U - ux * H - uy * W, V - uy * H + ux * W); g.lineTo(U - ux * H + uy * W, V - uy * H - ux * W); g.fill(); }
  dot(x, y, c = 'gold', r = 6, a = 1) { this.fl(c, a); this.g.beginPath(); this.g.arc(this.X(x), this.Y(y), r, 0, 7); this.g.fill(); }
  ring(x, y, r, c = 'ink', w = 3, a = 1, fill = 0) { const g = this.g; g.beginPath(); g.arc(this.X(x), this.Y(y), Math.abs(r * this.k), 0, 7); if (fill) { this.fl(c, fill); g.fill(); } if (w) { this.st(c, w, a); g.stroke(); } }
  /** o: dx, dy in pixels, a: 'left' 'center' 'right', size, it: maths letter, al: alpha. Always kept inside the picture. */
  text(x, y, s, c = 'ink', o = {}) { const al = o.al ?? 1; if (al < 0.02) return; const g = this.g, z = (o.size || 19) * (this.small ? 0.8 : 1); g.font = `${o.it ? 'italic ' : ''}${o.b ? '700 ' : ''}${z}px ${o.it ? 'KaTeX_Main, "Times New Roman"' : '"Chalkboard SE", "Comic Neue", "Comic Sans MS", sans-serif'}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; let X = this.X(x) + (o.dx || 0), Y = this.Y(y) + (o.dy || 0); const W = g.measureText(s).width, L = g.textAlign === 'left' ? 0 : g.textAlign === 'right' ? W : W / 2; X = Math.min(this.w - 8 - W + L, Math.max(8 + L, X)); Y = Math.min(this.h - 12, Math.max(13, Y)); g.lineWidth = 6; g.strokeStyle = rgba('bg', 0.92 * al); g.strokeText(s, X, Y); this.fl(c, al); g.fillText(s, X, Y); }
  axes(xt = [], yt = [], xl = 'x', yl = 'y') { const [a, b, c, d] = this.sc.view, x0 = Math.min(Math.max(0, a), b), y0 = Math.min(Math.max(0, c), d), e = 4 / this.k; this.arrow(a, y0, b, y0, 'soft', 2); this.arrow(x0, c, x0, d, 'soft', 2); for (const v of xt) { this.line([[v, y0 - e], [v, y0 + e]], 'soft', 2); this.text(v, y0, String(v), 'soft', { dy: 19, size: 16 }); } for (const v of yt) { this.line([[x0 - e, v], [x0 + e, v]], 'soft', 2); this.text(x0, v, String(v), 'soft', { dx: -16, size: 16 }); } this.text(b, y0, xl, 'soft', { dy: -17, dx: -2, it: 1, size: 22 }); this.text(x0, d, yl, 'soft', { dx: 17, dy: 6, it: 1, size: 22 }); }
  /** Something to grab. It breathes until it has been touched once. */
  grip(x, y, c = 'gold') { const r = 12, q = this.ease('grip' + c, this.drag ? 1 : 0), pu = this.s.touched || still() ? 0 : 0.5 + 0.5 * Math.sin(this.t * 3.2); if (!this.s.touched) this.ring(x, y, (r + 6 + 7 * pu) / this.k, c, 3, 0.65 - 0.4 * pu); this.ring(x, y, (r + 9) / this.k, c, 0, 0, 0.18 + 0.14 * q); this.dot(x, y, c, r); this.dot(x, y, 'bg', 4.5); }
  contour(key, fn, levels, c = 'soft', w = 2, a = 0.75) { let P = this.cache[key]; if (!P) { P = new Path2D(); const n = 84, x0 = this.x0, y0 = this.y0, dx = (this.x1 - x0) / n, dy = (this.y1 - y0) / n; for (const L of levels) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [[x0 + i * dx, y0 + j * dy], [x0 + (i + 1) * dx, y0 + j * dy], [x0 + (i + 1) * dx, y0 + (j + 1) * dy], [x0 + i * dx, y0 + (j + 1) * dy]], v = q.map((p) => fn(...p) - L), C = []; for (let m = 0; m < 4; m++) { const o = (m + 1) % 4; if ((v[m] < 0) !== (v[o] < 0)) { const t = v[m] / (v[m] - v[o]); C.push([q[m][0] + t * (q[o][0] - q[m][0]), q[m][1] + t * (q[o][1] - q[m][1])]); } } if (C.length > 1) { P.moveTo(this.X(C[0][0]), this.Y(C[0][1])); P.lineTo(this.X(C[1][0]), this.Y(C[1][1])); } } this.cache[key] = P; } this.st(c, w, a); this.g.stroke(P); }
  /** Water: little streaks that follow the arrows of F. */
  flow(F, o = {}) {
    const { n = 190, sp = 0.5, c = 'blue', life = 2.6, w = 2.4, a = 0.85, max = 3 } = o;
    if (still()) { const s = (this.x1 - this.x0) / 13; for (let x = this.x0 + s / 2; x < this.x1; x += s) for (let y = this.y0 + s / 2; y < this.y1; y += s) { const [u, v] = F(x, y), L = Math.hypot(u, v) || 1, k = Math.min(1, L / max) * s * 0.8 / L; this.arrow(x - u * k / 2, y - v * k / 2, x + u * k / 2, y + v * k / 2, c, 2, 0.8); } return; }
    const m = Math.round(n * (this.small ? 0.6 : 1)), born = (first) => { const q = o.born?.(); return { x: q ? q[0] : this.x0 + Math.random() * (this.x1 - this.x0), y: q ? q[1] : this.y0 + Math.random() * (this.y1 - this.y0), age: first ? Math.random() * life : 0, L: life * (0.6 + 0.6 * Math.random()), tr: [] }; };
    if (!this.parts || this.parts.length !== m) this.parts = Array.from({ length: m }, () => born(true)); const B = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < m; i++) { const p = this.parts[i]; p.age += this.dt; let [u, v] = F(p.x, p.y); const S = Math.hypot(u, v); if (S > max) { u *= max / S; v *= max / S; } p.x += u * sp * this.dt; p.y += v * sp * this.dt; p.tr.push(p.x, p.y); if (p.tr.length > 22) p.tr.splice(0, 2);
      if (p.age > p.L || p.x < this.x0 - 0.3 || p.x > this.x1 + 0.3 || p.y < this.y0 - 0.3 || p.y > this.y1 + 0.3 || o.kill?.(p.x, p.y)) { this.parts[i] = born(); continue; }
      const f = Math.min(1, p.age * 3, (p.L - p.age) * 2), b = B[f > 0.75 ? 2 : f > 0.35 ? 1 : 0], T = p.tr; if (T.length > 3) { b.moveTo(this.X(T[0]), this.Y(T[1])); for (let j = 2; j < T.length; j += 2) b.lineTo(this.X(T[j]), this.Y(T[j + 1])); } }
    B.forEach((b, i) => { this.st(c, w, a * [0.25, 0.55, 1][i]); this.g.stroke(b); });
  }
  field(F, step, len, c = 'blue', w = 2.4, a = 0.8) { const [x0, x1, y0, y1] = this.sc.view; for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) { const [u, v] = F(x, y); this.arrow(x - u * len / 2, y - v * len / 2, x + u * len / 2, y + v * len / 2, c, w, a); } }
  wheel(x, y, r, th, c = 'gold') { this.ring(x, y, r, c, 4, 1, 0.12); for (let i = 0; i < 4; i++) { const a = th + i * Math.PI / 4; this.line([[x - r * Math.cos(a), y - r * Math.sin(a)], [x + r * Math.cos(a), y + r * Math.sin(a)]], c, 3); } this.dot(x + r * Math.cos(th), y + r * Math.sin(th), 'red', 7); this.dot(x, y, 'ink', 5); }
  /** A bar that fills from zero. o: right = pixels from the right edge, both = plus and minus, show = text on top, c = colour. */
  meter(v, max, lab, o = {}) { const g = this.g, H = this.h * 0.56, w = 26, x = this.w - (o.right ?? 48), y0 = o.both ? this.h * 0.5 : this.h * 0.8, u = (o.both ? H / 2 : H) * Math.max(-1, Math.min(1, v / max)), c = v < -1e-9 ? 'red' : o.c || 'green'; this.fl('dim', 0.5); g.fillRect(x - w / 2, o.both ? y0 - H / 2 : y0 - H, w, H); this.fl(c, 1); g.fillRect(x - w / 2, u >= 0 ? y0 - u : y0, w, Math.abs(u)); this.st('ink', 2); g.beginPath(); g.moveTo(x - w / 2 - 6, y0); g.lineTo(x + w / 2 + 6, y0); g.stroke(); this.text(this.ux(x), this.uy(o.both ? y0 + H / 2 : y0), lab, 'soft', { dy: 20, size: 16 }); this.text(this.ux(x), this.uy(o.both ? y0 - H / 2 : y0 - H), o.show ?? String(+v.toFixed(1)), c, { dy: -16, b: 1, size: 21 }); }
  /** 3D view: gives a function (x, y, z) to flat picture units. It sways a little so depth is easy to see. */
  view3(yaw = 0.62, pitch = 0.5, sway = 0.09) { const a = yaw + sway * Math.sin(this.t * 0.55), c = Math.cos(a), s = Math.sin(a), sp = Math.sin(pitch), cp = Math.cos(pitch); return (x, y, z) => [x * c + y * s, z * cp + (-x * s + y * c) * sp]; }
}

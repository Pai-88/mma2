import { C, clamp, smooth, lerp, rng } from '../assets/stage.js';
const PI = Math.PI, range = (n, f) => Array.from({ length: n }, (_, i) => f(i)), ease = (a, b, dt, s = 5) => a + (b - a) * (1 - Math.exp(-s * Math.max(0, dt || 0)));
const pdf = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * PI);
const Phi = (z) => { if (z < -8) return 0; if (z > 8) return 1; let a = z, t = z; for (let i = 3; i < 160; i += 2) { t *= z * z / i; a += t; } return 0.5 + a * pdf(z); };
const solve = (F, q, lo = -60, hi = 60) => { for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (F(m) < q) lo = m; else hi = m; } return (lo + hi) / 2; };
const inv = (q) => solve(Phi, q, -8, 8);
const lgam = (x) => { let s = 0; while (x < 9) { s -= Math.log(x); x++; } return s + (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * PI) + 1 / (12 * x) - 1 / (360 * x ** 3); };
const tpdf = (v) => { const c = Math.exp(lgam((v + 1) / 2) - lgam(v / 2)) / Math.sqrt(v * PI); return (t) => c * (1 + t * t / v) ** (-(v + 1) / 2); };
const tcdf = (v) => { const f = tpdf(v), sv = Math.sqrt(v); return (t) => { const a = Math.atan(t / sv), n = 60, h = a / n; let s = 0; for (let i = 0; i <= n; i++) { const u = i * h, w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; s += w * f(sv * Math.tan(u)) * sv / Math.cos(u) ** 2; } return 0.5 + s * h / 3; }; };
const gauss = (rd) => Math.sqrt(-2 * Math.log(1 - rd())) * Math.cos(2 * PI * rd());
const pct = (v) => `${Math.round(v * 100)}%`, int = (v) => String(Math.round(v));

const means = {
  id: 'sample-means', title: 'Averages wobble less', alt: 'A wide hill at the back is every patient. Small grey balls drop off it in samples, gather at their average, and one red ball for each average falls to the front. The red pile is much narrower than the hill.', moves: true, replay: true,
  frame: { x: [-2.8, 2.8], y: [-1.35, 1.5], z: [0, 3.2] }, camera: { pos: [-2.9, -8.2, 5.0] },
  params: { n: { label: 'Patients in each sample $n$', min: 1, max: 40, step: 1, value: 9, snap: true, fmt: int } },
  build(k) {
    const S = 140, M = 40, R = 0.075, U = 0.82, up = 1.55, rd = rng(5), G = range(S, () => range(M, () => clamp(gauss(rd), -3, 3)));
    k.box({ at: [0, 0.85, up / 2 - 0.04], size: [5.6, 1.3, up + 0.08], color: C.plaster }); k.box({ at: [0, -0.55, -0.07], size: [5.6, 1.5, 0.14], color: C.plaster });
    const pop = k.slab({ x: [-2.7, 2.7], n: 160, y0: 0.75, y1: 1.42, base: up, color: C.plaster }), fit = k.slab({ x: [-2.7, 2.7], n: 220, y0: -0.16, y1: 0.0, color: C.blue });
    const dots = k.balls(12 * M, { r: 0.055 }), big = k.balls(S, { r: R }), at = range(S, () => null);
    k.label('all patients', [-2.65, 0.3, up + 0.55], { anchor: 'l', tone: 'ink' }); k.label('averages', [-2.65, -0.9, 0.35], { anchor: 'l', tone: 'gold' });
    range(5, (i) => k.label(String(96 + 12 * i), [(i - 2) * U, -1.32, -0.05], { tone: 'soft', size: 15 }));
    const start = (s) => s < 3 ? s * 1.5 : 4.5 + (s - 3) * 0.11; pop.set((x) => up + 0.03 + 2.6 * pdf(x / U)); let key = 0;
    return { update(p, t, dt) {
      const n = Math.round(p.n), se = U / Math.sqrt(n), w = 0.155, lay = 4, cnt = {}; let done = 0, sum = 0, sq = 0; for (let i = 0; i < 12 * M; i++) dots.hide(i);
      for (let s = 0; s < S; s++) {
        const q = t - start(s); if (q < 0) { big.hide(s); at[s] = null; continue; }
        let m = 0; for (let i = 0; i < n; i++) m += G[s][i]; m = m / n * U;
        const slow = s < 3 ? 1 : 0.75, a = clamp(q / (0.5 * slow), 0, 1), b = smooth(clamp((q - 0.55 * slow) / (0.35 * slow), 0, 1)), f = clamp((q - 0.95 * slow) / (0.4 * slow), 0, 1);
        if (b < 1) for (let i = 0; i < n; i++) { const x = G[s][i] * U, z = up + 0.06 + 2.6 * pdf(G[s][i]) * (1 - a * a); dots.set((s % 12) * M + i, [lerp(x, m, b), lerp(lerp(0.72, 0.42, a), 0.34, b), z], 0.055, C.plaster); }
        if (b < 1) { big.hide(s); at[s] = null; continue; }
        const c = Math.round(m / w), j = cnt[c] = (cnt[c] ?? -1) + 1, T = [c * w, -0.28 - (j % lay) * 0.155, R + Math.floor(j / lay) * 0.14]; done++; sum += m; sq += m * m;
        const g = f * f, P = f < 1 ? [lerp(m, T[0], f), lerp(0.34, T[1], f), lerp(up + 0.08, T[2], g)] : at[s] ? T.map((v, i) => ease(at[s][i], v, dt, 9)) : T; at[s] = f < 1 ? null : P; if (f >= 1) at[s] = P; big.set(s, P, R, C.gold);
      }
      const peak = Math.min(2.4, S * w / (se * lay) * pdf(0) * 0.14 * (S / S)); if (key !== n) { key = n; const e = Math.min(2.69, 3 * se); fit.range(-e, e).set((x) => peak * Math.exp(-x * x / (2 * se * se))); }
      k.readout(`$\\frac{\\sigma}{\\sqrt n}=\\frac{12}{\\sqrt{${n}}}=${(12 / Math.sqrt(n)).toFixed(2)}$, ${done} averages so far`);
    } };
  },
};

const line = {
  id: 'decision-line', title: 'Which side of the line?', alt: 'A bell shows where z lands if nothing has changed. The red tail is the reject region, or the p-value. Drag the blue ball to move your z.',
  frame: { x: [-2.85, 2.85], y: [-1.1, 1.0], z: [-0.1, 2.75] }, camera: { pos: [-2.9, -8.2, 4.0] },
  params: { look: { label: '', value: 'crit', options: [['crit', 'Critical value'], ['p', 'p-value']] }, tail: { label: '', value: 'right', options: [['right', 'Upper tail'], ['left', 'Lower tail'], ['two', 'Two tails']] }, alpha: { label: 'Significance', value: '0.05', options: [['0.10', '10%'], ['0.05', '5%'], ['0.01', '1%']] }, z: { label: 'Your $z$', min: -3.4, max: 3.4, step: 0.01, value: 1.2 } },
  build(k, stage) {
    const W = 0.74, X = (z) => z * W, S = 2.5 / pdf(0), g = (x) => S * pdf(x / W); k.box({ at: [0, 0, -0.08], size: [5.7, 2.2, 0.14], color: C.plaster });
    const bell = k.slab({ x: [-2.75, 2.75], n: 200, y0: -0.55, y1: 0.9, color: C.plaster }), R = k.slab({ x: [-2.75, 2.75], n: 120, y0: -0.6, y1: 0.93, color: C.gold }), L = k.slab({ x: [-2.75, 2.75], n: 120, y0: -0.6, y1: 0.93, color: C.gold });
    const posts = k.bars(2, { bevel: 0.015 }), lc = k.label('', [0, 0, 0], { tone: 'gold' }), lz = k.label('', [0, 0, 0], { tone: 'blue' }), pin = k.bars(1, { bevel: 0.015 }), h = k.handle([0, -0.85, 0.05], { r: 0.13, color: C.blue, plane: 'xz', onMove: ([x]) => stage.set({ z: clamp(Math.round(x / W * 100) / 100, -3.4, 3.4) }, { now: true }) });
    range(7, (i) => k.label(String(i - 3), [X(i - 3), -1.07, -0.05], { tone: 'soft', size: 15 })); let key = ''; bell.set(g);
    return { update(p) {
      const kk = [p.look, p.tail, p.alpha, p.z.toFixed(4)].join(); if (kk === key) return; key = kk;
      const z = +p.z.toFixed(2), al = +p.alpha, two = p.tail === 'two', c = { '0.10': two ? 1.645 : 1.282, '0.05': two ? 1.96 : 1.645, '0.01': two ? 2.576 : 2.326 }[p.alpha], isP = p.look === 'p', e = isP ? (two ? Math.abs(p.z) : p.tail === 'right' ? p.z : -p.z) : c;
      const r = p.tail !== 'left', l = p.tail !== 'right'; R.show(r); L.show(l); if (r) R.range(Math.min(X(e), 2.74), 2.75).set((x) => g(x) + 0.02); if (l) L.range(-2.75, Math.max(-X(e), -2.74)).set((x) => g(x) + 0.02);
      if (r) posts.set(0, { x: X(c), y: -0.82, z: 0, w: 0.05, d: 0.36, h: 0.62, color: C.gold }); else posts.hide(0); if (l) posts.set(1, { x: -X(c), y: -0.82, z: 0, w: 0.05, d: 0.36, h: 0.62, color: C.gold }); else posts.hide(1);
      lc.set([(p.tail === 'left' ? -1 : 1) * (X(c) + 0.62), 0.92, 0.78], p.tail === 'left' ? `$-${c}$` : two ? `$\\pm${c}$` : `$${c}$`); h.set([X(p.z), -0.85, 0.06]); pin.set(0, { x: X(p.z), y: -0.64, z: 0, w: 0.045, d: 0.05, h: g(X(p.z)) + 0.35, color: C.blue }); lz.set([X(p.z), -0.66, g(X(p.z)) + 0.55], `$z=${z.toFixed(2)}$`);
      const rej = two ? Math.abs(z) > c : p.tail === 'right' ? z > c : z < -c, pv = two ? 2 * (1 - Phi(Math.abs(z))) : p.tail === 'right' ? 1 - Phi(z) : Phi(z), v = rej ? 'reject $H_0$' : 'do not reject $H_0$';
      k.readout(isP ? `p-value $=${pv.toFixed(4)}$, ${rej ? 'below' : 'above'} $${al}$: ${v}` : two ? `$|z|=${Math.abs(z).toFixed(2)}${rej ? '>' : '<'}${c}$: ${v}` : p.tail === 'right' ? `$${z.toFixed(2)}${rej ? '>' : '<'}${c}$: ${v}` : `$${z.toFixed(2)}${rej ? '<' : '>'}-${c}$: ${v}`);
    } };
  },
};

const tails = {
  id: 't-tails', title: 'Small samples need a further line', alt: 'Front: the t hill for a small sample. Back: the normal hill. The red and blue tails both hold 5 per cent, but the red one starts further out. Raise the degrees of freedom and the two hills match.',
  frame: { x: [-2.85, 2.85], y: [-1.15, 1.35], z: [-0.1, 2.8] }, camera: { pos: [-3.1, -8.2, 4.8] },
  params: { df: { label: 'Degrees of freedom $n-1$', min: 1, max: 30, step: 1, value: 4, snap: true, fmt: int }, tail: { label: '5% in', value: 'one', options: [['one', 'One tail'], ['two', 'Two tails']] } },
  build(k) {
    const W = 0.58, X = (z) => z * W, S = 2.45 / pdf(0); k.box({ at: [0, 0.1, -0.08], size: [5.7, 2.5, 0.14], color: C.plaster });
    const B = k.slab({ x: [-2.75, 2.75], n: 200, y0: 0.35, y1: 1.2, color: C.plaster }), A = k.slab({ x: [-2.75, 2.75], n: 200, y0: -0.8, y1: 0.05, color: C.plaster }), mk = (y0, y1, color) => k.slab({ x: [-2.75, 2.75], n: 120, y0: y0 - 0.04, y1: y1 + 0.03, color }), Br = mk(0.35, 1.2, C.blue), Bl = mk(0.35, 1.2, C.blue), Ar = mk(-0.8, 0.05, C.gold), Al = mk(-0.8, 0.05, C.gold);
    const la = k.label('', [0, 0, 0], { tone: 'gold' }), lb = k.label('', [0, 0, 0], { tone: 'blue' }); k.label('normal', [-2.7, 0.8, 0.55], { anchor: 'l', tone: 'ink' }); const lt = k.label('', [-2.7, -0.75, 0.55], { anchor: 'l', tone: 'ink' }); range(9, (i) => k.label(String(i - 4), [X(i - 4), -1.12, -0.05], { tone: 'soft', size: 15 })); let key = ''; const zf = (x) => S * pdf(x / W); B.set(zf);
    return { update(p) {
      const v = Math.max(1, Math.round(p.df)), kk = v + p.tail; if (kk === key) return; key = kk; const two = p.tail === 'two', f = tpdf(v), tf = (x) => S * f(x / W), q = two ? 0.975 : 0.95, c = solve(tcdf(v), q, 0, 80), z = two ? 1.96 : 1.645; A.set(tf);
      const cut = (s, s2, e, fn) => { s.range(Math.min(X(e), 2.735), 2.75).set((x) => fn(x) + 0.02); s2.show(two); if (two) s2.range(-2.75, Math.max(-X(e), -2.735)).set((x) => fn(x) + 0.02); }; cut(Br, Bl, z, zf); cut(Ar, Al, c, tf);
      const xc = Math.min(X(c), 2.45); la.set([xc, -0.95, tf(xc) + 0.36], `$${c.toFixed(3)}$`); lb.set([X(z) + 0.42, 0.7, zf(X(z)) + 0.5], `$${z}$`); lt.set([-2.7, -0.75, 0.55], `$t$, ${v} ${v === 1 ? 'degree' : 'degrees'}`); k.readout(`Line for $t$: $${c.toFixed(3)}$. For normal: $${z}$`);
    } };
  },
};

const hills = {
  id: 'two-hills', title: 'Are these two really different?', alt: 'Two hills show where the averages of two groups could be. Drag the red one away and they stop overlapping. More patients make both hills narrower.',
  frame: { x: [-2.85, 2.85], y: [-1.25, 1.1], z: [-0.1, 2.7] }, camera: { pos: [-2.9, -8.2, 4.6] },
  params: { diff: { label: 'Difference in averages', min: 0, max: 10, step: 0.1, value: 3 }, s: { label: 'Spread of patients $s$', min: 3, max: 8, step: 0.5, value: 6 }, n: { label: 'Patients in each group $n$', min: 10, max: 100, step: 1, value: 20, snap: true, fmt: int } },
  build(k, stage) {
    const W = 0.25; k.box({ at: [0, -0.08, -0.08], size: [5.7, 2.4, 0.14], color: C.plaster }); const A = k.slab({ x: [-2.75, 2.75], n: 260, y0: 0.15, y1: 0.9, color: C.blue }), B = k.slab({ x: [-2.75, 2.75], n: 260, y0: -0.75, y1: 0.0, color: C.gold }), a = k.label('$\\bar x_1$', [0, 0, 0], { tone: 'blue' }), b = k.label('$\\bar x_2$', [0, 0, 0], { tone: 'gold' }), gap = k.bars(1, { bevel: 0.015 }), lg = k.label('', [0, 0, 0], { tone: 'ink' }), h = k.handle([0, -0.98, 0.05], { r: 0.13, plane: 'xz', onMove: ([x]) => stage.set({ diff: clamp(Math.round(x / W * 20) / 10, 0, 10) }, { now: true }) }); let key = '';
    return { update(p) {
      const n = Math.round(p.n), kk = [p.diff.toFixed(4), p.s.toFixed(3), p.n.toFixed(3)].join(); if (kk === key) return; key = kk; const se = p.s / Math.sqrt(p.n), w = se * W, top = 2.25 * (0.075 / w) ** 0.4, m = p.diff / 2 * W, f = (c) => (x) => top * Math.exp(-(((x - c) / w) ** 2) / 2);
      const R = 3.1 * w; A.range(Math.max(-2.74, -m - R), Math.min(2.74, R - m)).set(f(-m)); B.range(Math.max(-2.74, m - R), Math.min(2.74, m + R)).set(f(m)); a.set([-m - 0.05, 0.5, top + 0.24]); b.set([m + 0.05, -0.4, top + 0.24]); h.set([m, -0.98, 0.06]); if (m > 0.03) gap.set(0, { x: 0, y: -0.98, z: -0.005, w: 2 * m, d: 0.06, h: 0.04, color: C.ink }); else gap.hide(0); const s = +p.s.toFixed(1), d = +p.diff.toFixed(1), SE = Math.sqrt(2 * s * s / n), z = d / SE; lg.set([0, -1.18, -0.02], `$${d.toFixed(1)}$`);
      k.readout(`$z=\\dfrac{${d.toFixed(1)}}{\\sqrt{${s}^2/${n}+${s}^2/${n}}}=${z.toFixed(2)}$: ${z > 1.96 ? 'a real difference at 5%' : 'could be luck'}`);
    } };
  },
};

const trays = {
  id: 'two-trays', title: 'Count the red ones', alt: 'Two trays hold one tablet for each patient. Red means it worked. Behind them two columns show the share that worked in each tray, and a blue line shows the claim, or the share when both trays are poured together.', settle: 1.4,
  frame: { x: [-2.7, 2.7], y: [-2.1, 1.5], z: [0, 2.7] }, camera: { pos: [-3.0, -7.8, 6.0] },
  params: { groups: { label: '', value: 'two', options: [['one', 'One group and a claim'], ['two', 'Two groups']] }, n: { label: 'Patients in a tray $n$', min: 20, max: 100, step: 10, value: 50, snap: true, fmt: int }, a: { label: 'Worked in tray 1', min: 0.1, max: 0.9, step: 0.01, value: 0.6, snap: true, fmt: pct }, b: { label: 'Worked in tray 2', min: 0.1, max: 0.9, step: 0.01, value: 0.4, snap: true, fmt: pct }, p0: { label: 'The claim $p_0$', min: 0.1, max: 0.9, step: 0.01, value: 0.5, snap: true, fmt: pct } },
  build(k) {
    const N = 100, T = range(2, () => k.bars(N, { bevel: 0.03 })), H = range(2, () => new Float32Array(N)), base = range(2, (i) => k.bars(5, { bevel: 0.03 })), col = k.bars(2, { bevel: 0.04 }), wh = k.bars(6, { bevel: 0.01 }), ord = range(2, (g) => { const r = rng(4 + g), o = range(N, (i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; });
    k.box({ at: [0, 1.0, -0.07], size: [5.3, 1.0, 0.14], color: C.plaster }); const wall = k.box({ at: [0, 1.42, 1.25], size: [5.3, 0.12, 2.6], color: C.plaster }), bar = k.bars(1, { bevel: 0.01 }), lb = k.label('', [0, 0, 0], { tone: 'blue' }), l = range(2, () => k.label('', [0, 0, 0], { tone: 'gold' })), hh = [0, 0]; void wall;
    return { update(p, t, dt) {
      const two = p.groups === 'two', n = Math.round(p.n), sh = [p.a, p.b], cx = two ? [-1.35, 1.35] : [0, 9], x = sh.map((q) => Math.round(q * n)), P = x.map((v) => v / n), cols = 10, dx = 0.24, dy = Math.min(0.2, 1.9 / 10);
      for (let g = 0; g < 2; g++) { const on = two || g === 0, k0 = ord[g].filter((i) => i < n), rank = {}; k0.forEach((i, r) => { rank[i] = r; });
        if (!on) { for (let i = 0; i < N; i++) T[g].hide(i); for (let i = 0; i < 5; i++) base[g].hide(i); col.hide(g); for (let i = 0; i < 3; i++) wh.hide(g * 3 + i); l[g].show(false); continue; }
        base[g].set(0, { x: cx[g], y: -0.95, z: -0.14, w: 2.6, d: 2.2, h: 0.14, color: C.plaster }); for (const [j, s] of [[1, -1], [2, 1]]) { base[g].set(j, { x: cx[g] + s * 1.26, y: -0.95, z: 0, w: 0.08, d: 2.2, h: 0.14, color: C.plaster }); base[g].set(j + 2, { x: cx[g], y: -0.95 + s * 1.06, z: 0, w: 2.6, d: 0.08, h: 0.14, color: C.plaster }); }
        for (let i = 0; i < N; i++) { if (i >= n) { T[g].hide(i); H[g][i] = 0; continue; } const win = rank[i] < x[g]; H[g][i] = ease(H[g][i], win ? 1 : 0.001, dt, 7); const row = Math.floor(i / cols), drop = Math.max(0, 1 - Math.max(0, t - i * 0.006) / 0.3); T[g].set(i, { x: cx[g] + (i % cols - 4.5) * dx, y: -0.05 - row * dy, z: 0.01 + drop * drop * 1.2, w: 0.18, d: 0.14, h: 0.07 + 0.13 * H[g][i], color: win ? C.gold : C.plaster }); }
        hh[g] = ease(hh[g], P[g], dt, 7); const z = 2.4 * hh[g], se = Math.sqrt(P[g] * (1 - P[g]) / n) * 2.4; col.set(g, { x: cx[g], y: 1.0, z: 0, w: 0.8, d: 0.6, h: Math.max(z, 0.02), color: C.gold }); wh.set(g * 3, { x: cx[g], y: 0.66, z: Math.max(0, z - se), w: 0.05, d: 0.05, h: 2 * se, color: C.ink }); for (const [j, s] of [[1, -1], [2, 1]]) wh.set(g * 3 + j, { x: cx[g], y: 0.66, z: Math.max(0, z + s * se - 0.02), w: 0.3, d: 0.05, h: 0.04, color: C.ink });
        l[g].show(true).set([cx[g] + 0.62, 0.8, Math.max(0.3, z * 0.6)], `$\\frac{${x[g]}}{${n}}$`);
      }
      const pt = two ? (x[0] + x[1]) / (2 * n) : p.p0; bar.set(0, { x: 0, y: 1.33, z: 2.4 * pt - 0.025, w: 5.3, d: 0.08, h: 0.05, color: C.blue }); lb.set([-2.62, 1.2, 2.4 * pt + 0.2], two ? `$\\hat p_t=${pt.toFixed(2)}$` : `$p_0=${pt.toFixed(2)}$`); const se = Math.sqrt(pt * (1 - pt) * (two ? 2 / n : 1 / n)), z = two ? (P[0] - P[1]) / se : (P[0] - pt) / se;
      k.readout(two ? `$z=\\dfrac{${P[0].toFixed(2)}-${P[1].toFixed(2)}}{\\sqrt{${pt.toFixed(3)}\\times${(1 - pt).toFixed(3)}\\times\\frac{2}{${n}}}}=${z.toFixed(2)}$` : `$z=\\dfrac{${P[0].toFixed(2)}-${pt.toFixed(2)}}{\\sqrt{${pt.toFixed(2)}\\times${(1 - pt).toFixed(2)}/${n}}}=${z.toFixed(2)}$`);
    } };
  },
};

const fence = {
  id: 'ci-fence', title: 'Twenty studies, twenty intervals', alt: 'Twenty bars lie across a table, one for each study. Each bar is a confidence interval with its average in the middle. A blue wall marks the true average. Bars that miss the wall turn red.', settle: 2.4,
  frame: { x: [-2.8, 2.8], y: [-2.3, 2.3], z: [0, 0.9] }, camera: { pos: [-2.4, -6.6, 7.0] },
  params: { conf: { label: '', value: '95', options: [['80', '80%'], ['95', '95%'], ['99', '99%']] }, n: { label: 'Patients in each study $n$', min: 5, max: 60, step: 1, value: 20, snap: true, fmt: int }, go: { label: 'Run it again', min: 1, max: 30, step: 1, value: 4, snap: true, fmt: (v) => `try ${Math.round(v)}` } },
  build(k) {
    const N = 20, B = k.bars(N, { bevel: 0.03 }), d = k.balls(N, { r: 0.09 }), cur = range(N, () => [0, 0]); k.box({ at: [0, 0, -0.08], size: [5.6, 4.7, 0.16], color: C.plaster }); k.sheet([[0, -2.32, 0], [0, 2.32, 0], [0, 2.32, 0.62], [0, -2.32, 0.62]], { color: C.blue, opacity: 0.35 }); k.label('the truth', [0, 2.3, 0.85], { tone: 'blue' }); let key = '', data = [];
    return { update(p, t, dt) {
      const go = Math.round(p.go); if (key !== String(go)) { key = String(go); const r = rng(100 + go * 7); data = range(N, () => gauss(r)); } const z = { 80: 1.282, 95: 1.96, 99: 2.576 }[p.conf], se = 3.1 / Math.sqrt(p.n); let miss = 0;
      for (let i = 0; i < N; i++) { const m = data[i] * se, w = z * se, bad = Math.abs(data[i]) > z; if (bad) miss++; cur[i][0] = t < 0.05 ? m : ease(cur[i][0], m, dt, 8); cur[i][1] = t < 0.05 ? w : ease(cur[i][1], w, dt, 8); const u = clamp((t - i * 0.07) / 0.35, 0, 1), z0 = (1 - u * u) * 2.2, y = 2.05 - i * 0.215, lo = Math.max(-2.75, cur[i][0] - cur[i][1]), hi = Math.min(2.75, cur[i][0] + cur[i][1]); if (u <= 0) { B.hide(i); d.hide(i); continue; } B.set(i, { x: (lo + hi) / 2, y, z: z0, w: hi - lo, d: 0.1, h: 0.13, color: bad ? C.gold : '#d9d5ca' }); d.set(i, [cur[i][0], y, z0 + 0.15], 0.085, bad ? C.gold : C.blue); }
      k.readout(`${N - miss} of 20 catch the truth, ${miss} ${miss === 1 ? 'misses' : 'miss'}. Each reaches $\\pm${z}\\times$ SE`);
    } };
  },
};

const chooser = {
  id: 'test-chooser', title: 'Three questions pick the test', alt: 'A ball rolls down a branching track. Each fork is a question: measured or yes and no, one group or two, small sample or not. It lands in the test to use.', settle: 3.2,
  frame: { x: [-2.8, 2.8], y: [-0.5, 0.5], z: [-0.45, 3.9] }, camera: { pos: [-1.6, -8.8, 3.2] },
  params: { kind: { label: '', value: 'num', options: [['num', 'Measured numbers'], ['yes', 'Yes or no']] }, groups: { label: '', value: 'one', options: [['one', 'One group'], ['two', 'Two groups']] }, small: { label: '', value: 'yes', options: [['yes', 'Small $n$, $\\sigma$ unknown'], ['no', 'Big $n$, or $\\sigma$ known']] } },
  build(k) {
    k.box({ at: [0, 0.2, 1.95], size: [5.7, 0.2, 4.1], color: C.plaster }); const xe = [-2.35, -1.41, -0.47, 0.47, 1.41, 2.35], n1 = [0, 3.6], nl = [-0.94, 2.65], nr = [1.88, 2.65], a1 = [-1.88, 1.65], a2 = [0, 1.65], ze = 0.55, E = [[n1, nl], [n1, nr], [nl, a1], [nl, a2], [a1, [xe[0], ze]], [a1, [xe[1], ze]], [a2, [xe[2], ze]], [a2, [xe[3], ze]], [nr, [xe[4], ze]], [nr, [xe[5], ze]]], L = E.map(([a, b]) => k.line([[a[0], 0.02, a[1]], [b[0], 0.02, b[1]]], { color: '#b9b4a6', width: 5 })), hot = range(3, () => k.line(null, { color: C.gold, width: 7 })), node = k.bars(5, { bevel: 0.05 }), bin = k.bars(6, { bevel: 0.05 }), ball = k.balls(1, { r: 0.15, color: C.blue }), names = ['one<br>sample $t$', 'one<br>sample $z$', 'two<br>sample $t$', 'two<br>sample $z$', 'one<br>proportion', 'two<br>proportions'], ln = names.map((s, i) => k.label(s, [xe[i], -0.35, -0.2], { tone: 'ink', size: 15 })); void L;
    k.label('What is the data?', [0.3, -0.1, 3.85], { anchor: 'l', tone: 'ink' }); k.label('How many groups?', [-0.62, -0.1, 2.9], { anchor: 'l', tone: 'ink' }); k.label('Small, $\\sigma$ unknown?', [0.2, -0.1, 1.9], { anchor: 'l', tone: 'ink' }); [n1, nl, nr, a1, a2].forEach((q, i) => node.set(i, { x: q[0], y: -0.02, z: q[1] - 0.1, w: 0.2, d: 0.16, h: 0.2, color: C.blue })); let key = '', t0 = 0;
    return { update(p, t) {
      const num = p.kind === 'num', two = p.groups === 'two', sm = p.small === 'yes', e = num ? (two ? 2 : 0) + (sm ? 0 : 1) : 4 + (two ? 1 : 0), kk = String(e); if (kk !== key) { key = kk; t0 = t; } const path = num ? [n1, nl, two ? a2 : a1, [xe[e], ze]] : [n1, nr, [xe[e], ze]], P = path.map(([x, z]) => [x, -0.02, z]); for (let i = 0; i < 3; i++) hot[i].set(P[i + 1] ? [P[i], P[i + 1]] : [P[0], P[0]]);
      const q = clamp((t - t0) / 0.55, 0, P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), u = q - i, s = u * u * 0.6 + u * 0.4; ball.set(0, [lerp(P[i][0], P[i + 1][0], s), -0.2, lerp(P[i][2], P[i + 1][2], s) + 0.1 * Math.sin(PI * u) * (i > 0 ? 1 : 0)], 0.15, C.blue); for (let j = 0; j < 6; j++) { bin.set(j, { x: xe[j], y: -0.08, z: 0.18, w: 0.8, d: 0.3, h: 0.3, color: j === e ? C.gold : C.plaster }); ln[j].tone(j === e ? 'gold' : 'ink'); }
      k.readout(['One sample $t$, with $n-1$ degrees of freedom', 'One sample $z$', 'Two sample $t$, with $n_1+n_2-2$ degrees of freedom', 'Two sample $z$', 'One proportion $z$, with $p_0$ in the square root', 'Two proportions $z$, with the pooled $\\hat p_t$'][e]);
    } };
  },
};
export default [means, line, tails, hills, trays, fence, chooser];

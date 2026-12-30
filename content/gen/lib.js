export const r = String.raw;
export const kit = (R) => { const int = (a, b, ...no) => { let v, g = 0; do v = a + Math.floor(R() * (b - a + 1)); while (no.includes(v) && g++ < 99); return v; }; const pick = (L) => L[Math.floor(R() * L.length)];
  return { int, pick, nz: (a, b, ...no) => int(a, b, 0, ...no), sign: () => (R() < 0.5 ? -1 : 1), chance: (p = 0.5) => R() < p, step: (a, b, s) => +(a + s * Math.floor(R() * (Math.round((b - a) / s) + 1))).toFixed(10), mix: (L) => { const o = [...L]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; } }; };
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const isInt = (x) => Math.abs(x - Math.round(x)) < 1e-9;
/** A number for reading: n(0.333333) = 0.3333, n(12.5) = 12.5, n(1234567) = 1.235\times10^{6} */
export const n = (x, sig = 4) => { if (Math.abs(x) < 1e-13) return '0'; if (isInt(x) && Math.abs(x) < 1e6) return String(Math.round(x)); const a = Math.abs(x); if (a >= 1e6 || a < 1e-3) { const [m, e] = x.toExponential(sig - 1).split('e'); return r`${+m}\times10^{${+e}}`; } return String(+x.toPrecision(Math.max(sig, a >= 1000 ? 4 : sig))); };
export const dp = (x, d = 4) => { const s = x.toFixed(d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; };
/** Reduced fraction p/q: fr(6,-4) = -\frac{3}{2}, fr(4,2) = 2 */
export const fr = (p, q = 1, d = false) => { if (q < 0) { p = -p; q = -q; } const g = gcd(p, q); p /= g; q /= g; return q === 1 ? String(p) : `${p < 0 ? '-' : ''}\\${d ? 'd' : ''}frac{${Math.abs(p)}}{${q}}`; };
/** Coefficient in front of a letter: co(1)='' co(-1)='-' co(3)='3' */
export const co = (c) => (c === 1 ? '' : c === -1 ? '-' : typeof c === 'number' ? n(c) : c);
/** Add up terms with the right signs, dropping zeros: sum([[2,'x'],[-1,'y'],[3,'']]) = 2x-y+3 */
export const sum = (T, zero = '0') => { let s = ''; for (const [c, v] of T) { if (typeof c === 'number' && Math.abs(c) < 1e-12) continue; let t = v ? co(c) + v : typeof c === 'number' ? n(c) : c; s += s && !t.startsWith('-') ? '+' + t : t; } return s || zero; };
/** Polynomial from coefficients, highest power first: poly([1,-3,2],'s') = s^{2}-3s+2 */
export const poly = (C, x = 'x') => sum(C.map((c, i) => [c, C.length - 1 - i ? x + (C.length - 1 - i > 1 ? `^{${C.length - 1 - i}}` : '') : '']));
/** (s+3) as a bracket; br('s',0)='s' */
export const br = (x, k) => (k === 0 ? x : `(${sum([[1, x], [k, '']])})`);
/** ex(-3,'t') = e^{-3t}; ex(0)=1 */
export const ex = (k, t = 't') => (k === 0 ? '1' : `e^{${co(k)}${t}}`);
/** root(12) = 2\sqrt{3} */
export const root = (m) => { let o = 1; for (let k = Math.floor(Math.sqrt(m)); k > 1; k--) if (m % (k * k) === 0) { o = k; m /= k * k; break; } return m === 1 ? String(o) : `${o === 1 ? '' : o}\\sqrt{${m}}`; };
export const pm = (M) => r`\begin{pmatrix}${M.map((q) => q.map((v) => (typeof v === 'number' ? n(v) : v)).join('&')).join(r`\\`)}\end{pmatrix}`;
export const col = (v) => pm(v.map((x) => [x]));
export const det_ = (M) => r`\begin{vmatrix}${M.map((q) => q.map((v) => (typeof v === 'number' ? n(v) : v)).join('&')).join(r`\\`)}\end{vmatrix}`;
/** a number inside brackets if it is negative, for showing substitutions: 3\times(-2) */
export const pr = (x) => (x < 0 ? `(${n(x)})` : n(x));
const GX = [0.1488743389816312, 0.4333953941292472, 0.6794095682990244, 0.8650633666889845, 0.9739065285171717], GW = [0.2955242247147529, 0.2692667193099963, 0.219086362515982, 0.1494513491505806, 0.0666713443086881];
export const quad = (f, a, b, N = 24) => { let s = 0; const h = (b - a) / N; for (let i = 0; i < N; i++) { const c = a + (i + 0.5) * h; for (let k = 0; k < 5; k++) s += GW[k] * (f(c - GX[k] * h / 2) + f(c + GX[k] * h / 2)); } return s * h / 2; };
export const quad2 = (f, a, b, y0, y1, N = 6) => quad((x) => quad((y) => f(x, y), typeof y0 === 'function' ? y0(x) : y0, typeof y1 === 'function' ? y1(x) : y1, N), a, b, N);
/** y'=f(t,y), y an array */
export const rk4 = (f, y, t0, t1, N = 2000) => { const h = (t1 - t0) / N, ad = (u, v, c) => u.map((x, i) => x + c * v[i]); let t = t0; for (let i = 0; i < N; i++) { const a = f(t, y), b = f(t + h / 2, ad(y, a, h / 2)), c = f(t + h / 2, ad(y, b, h / 2)), d = f(t + h, ad(y, c, h)); y = y.map((x, k) => x + h / 6 * (a[k] + 2 * b[k] + 2 * c[k] + d[k])); t += h; } return y; };
export const dif = (f, x, h = 1e-4) => (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h);
export const dif2 = (f, x, h = 1e-3) => (-f(x + 2 * h) + 16 * f(x + h) - 30 * f(x) + 16 * f(x - h) - f(x - 2 * h)) / (12 * h * h);
/** Laplace transform of f at s, by numbers */
export const lap = (f, s, T = 60 / s) => quad((t) => f(t) * Math.exp(-s * t), 0, T, 400);
export const mul = (A, B) => A.map((q) => B[0].map((_, j) => q.reduce((s, x, k) => s + x * B[k][j], 0)));
export const tr = (A) => A[0].map((_, j) => A.map((q) => q[j]));
export const det = (M) => (M.length === 1 ? M[0][0] : M[0].reduce((s, x, j) => s + (j % 2 ? -1 : 1) * x * det(M.slice(1).map((q) => q.filter((_, k) => k !== j))), 0));
export const solve = (A, b) => { const N = A.length, M = A.map((q, i) => [...q, b[i]]); for (let i = 0; i < N; i++) { let p = i; for (let k = i; k < N; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < N; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= N; j++) M[k][j] -= f * M[i][j]; } } return M.map((q, i) => q[N] / q[i]); };
export const off = (...p) => p.reduce((s, [a, b]) => s + Math.abs(a - b) / Math.max(1, Math.abs(b)), 0); // off([mine,other],[..]) : total relative gap
export const fact = (k) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return f; };
export const nCr = (N, k) => { let c = 1; for (let i = 0; i < k; i++) c = c * (N - i) / (i + 1); return Math.round(c); };
export const binom = (N, p, k) => nCr(N, k) * p ** k * (1 - p) ** (N - k);
export const pois = (m, k) => Math.exp(-m) * m ** k / fact(k);
export const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
export const Phi = (z) => 0.5 + (z < 0 ? -1 : 1) * quad(phi, 0, Math.min(Math.abs(z), 9), 12); // area to the left
export const tab = (z) => +(Phi(Math.abs(z)) - 0.5).toFixed(4); // handbook page 18: area from 0 to z, four decimals, use z rounded to 2 dp
export const inv = (f, y, a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; (f(m) < y) === (f(b) > f(a)) ? a = m : b = m; } return (a + b) / 2; };
export const PhiInv = (p) => inv(Phi, p, -8, 8);
const lg = (x) => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -5.395239384953e-6]; let y = x, t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5), s = 1.000000000190015; for (const q of c) s += q / ++y; return -t + Math.log(2.5066282746310007 * s / x); };
export const tcdf = (t, v) => 0.5 + (t < 0 ? -1 : 1) * quad((x) => Math.exp(lg((v + 1) / 2) - lg(v / 2)) / Math.sqrt(v * Math.PI) * (1 + x * x / v) ** (-(v + 1) / 2), 0, Math.abs(t), 20);
export const tcrit = (tail, v) => +inv((t) => tcdf(t, v), 1 - tail, 0, 70).toFixed(3); // tcrit(0.05, 9) = 1.833, one tail
export const INK = { red: '#ff5a4d', blue: '#5fa8ff', green: '#4fd48a', gold: '#ffd23f', soft: '#8d87ab', ink: '#f1edff' };
/** plot({x:[-1,4], y:[-1,3], curves:[{f, a, b, color, dash}|{pts}], fill:[{pts,color}], dots:[[x,y,'label']], text:[[x,y,'word','start|middle|end']], arrows:[[x0,y0,x1,y1,color]], xt:[[1,'1']], yt:[...], xl:'t (s)', yl:'f(t)', w, h, alt}) */
export const plot = ({ x, y, curves = [], fill = [], dots = [], text = [], arrows = [], xt = [], yt = [], xl = '', yl = '', w = 460, h = 270, alt = 'graph', same = false }) => { const L = 46, B = 38, T = 22, Rr = 26; let sx = (w - L - Rr) / (x[1] - x[0]), sy = (h - B - T) / (y[1] - y[0]); if (same) sx = sy = Math.min(sx, sy); const X = (v) => +(L + (v - x[0]) * sx).toFixed(1), Y = (v) => +(h - B - (v - y[0]) * sy).toFixed(1), ax = Math.min(Math.max(0, x[0]), x[1]), ay = Math.min(Math.max(0, y[0]), y[1]), P = (pts) => pts.map(([a, b]) => `${X(a)},${Y(b)}`).join(' '); const id = 'a' + Math.abs(Math.round((x[0] * 7 + x[1] * 13 + y[1] * 31 + w) * 97));
  let s = `<svg class="graph" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}" style="width:min(100%,${w}px);height:auto;display:block;margin:10px 0" font-family="inherit" font-size="15">`;
  for (const f of fill) s += `<polygon points="${P(f.pts)}" fill="${INK[f.color] || f.color || INK.blue}" fill-opacity="${f.o ?? 0.28}" stroke="${INK[f.color] || f.color || INK.blue}" stroke-width="2"/>`;
  s += `<path d="M${X(x[0])} ${Y(ay)}H${X(x[1]) + 10}M${X(ax)} ${Y(y[0])}V${Y(y[1]) - 8}" stroke="${INK.soft}" stroke-width="2" fill="none"/><path d="M${X(x[1]) + 16} ${Y(ay)}l-9 -5v10zM${X(ax)} ${Y(y[1]) - 14}l-5 9h10z" fill="${INK.soft}"/>`;
  for (const [v, t] of xt) s += `<path d="M${X(v)} ${Y(ay) - 5}v10" stroke="${INK.soft}" stroke-width="2"/><text x="${X(v)}" y="${Y(ay) + 21}" text-anchor="middle" fill="${INK.ink}">${t ?? v}</text>`;
  for (const [v, t] of yt) s += `<path d="M${X(ax) - 5} ${Y(v)}h10" stroke="${INK.soft}" stroke-width="2"/><text x="${X(ax) - 9}" y="${Y(v) + 5}" text-anchor="end" fill="${INK.ink}">${t ?? v}</text>`;
  for (const c of curves) { const k = INK[c.color] || c.color || INK.red, pts = c.pts || Array.from({ length: 161 }, (_, i) => { const u = (c.a ?? x[0]) + (i / 160) * ((c.b ?? x[1]) - (c.a ?? x[0])); return [u, Math.min(Math.max(c.f(u), y[0] - 1e3), y[1] + 1e3)]; }); s += `<polyline points="${P(pts)}" fill="none" stroke="${k}" stroke-width="${c.w || 3.2}" stroke-linejoin="round" stroke-linecap="round"${c.dash ? ' stroke-dasharray="8 7"' : ''}/>`; }
  arrows.forEach(([a, b, c, d, k], i) => { const q = INK[k] || k || INK.gold; s += `<defs><marker id="${id}${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${q}"/></marker></defs><path d="M${X(a)} ${Y(b)}L${X(c)} ${Y(d)}" stroke="${q}" stroke-width="3" marker-end="url(#${id}${i})"/>`; });
  for (const [a, b, t, side] of dots) s += `<circle cx="${X(a)}" cy="${Y(b)}" r="5" fill="${INK.gold}"/>${t ? `<text x="${X(a) + (side === 'end' ? -10 : 10)}" y="${Y(b) - 8}" text-anchor="${side || 'start'}" fill="${INK.ink}">${t}</text>` : ''}`;
  for (const [a, b, t, side, k] of text) s += `<text x="${X(a)}" y="${Y(b)}" text-anchor="${side || 'middle'}" fill="${INK[k] || INK.ink}">${t}</text>`;
  if (xl) s += `<text x="${X(x[1]) + 14}" y="${Y(ay) + (xt.length ? 36 : 24)}" text-anchor="end" fill="${INK.soft}">${xl}</text>`; if (yl) s += `<text x="${X(ax) + 12}" y="${T - 6}" fill="${INK.soft}">${yl}</text>`; return s + '</svg>'; };

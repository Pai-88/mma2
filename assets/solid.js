import { reduced } from './stage.js'; import L3A from '../scenes/learn3.js'; import L3B from '../scenes/learn3b.js'; const L3 = [...L3A, ...L3B];
const BY = Object.fromEntries(L3.map((d) => [d.as, d])); export const solidFor = (name) => BY[name];

export class Solid {
  constructor(host, stage, onmove, ondrop) {
    Object.assign(this, { host, stage, onmove, ondrop, s: {}, sc: null, moved: false, ac: new AbortController() }); const cv = stage.renderer.domElement, o = { signal: this.ac.signal };
    const drop = () => { if (!this.sc || !this.moved) return; this.moved = false; Object.assign(this.s, this.sc.drop?.(this.s)); this.push(); onmove(); ondrop(); };
    host.addEventListener('pointerdown', () => this.calm(), { capture: true, ...o }); // The demo holds still when the pointer comes near the ball, so it is easy to grab.
    cv.addEventListener('pointermove', (e) => { if (!this.play) return; const b = cv.getBoundingClientRect(); for (const q of stage.kit?.handles || []) { if (!q.mesh.visible) continue; const v = q.mesh.position.clone().project(stage.camera); if (Math.hypot(b.left + (v.x + 1) / 2 * b.width - e.clientX, b.top + (1 - v.y) / 2 * b.height - e.clientY) < 80) return this.calm(); } }, o);
    cv.addEventListener('pointerup', drop, o); cv.addEventListener('pointercancel', drop, o);
    cv.addEventListener('keydown', (e) => { const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], q = this.sc && stage.kit?.handles.find((a) => a.mesh.visible); if (!D || !q || e.shiftKey) return; e.preventDefault(); e.stopImmediatePropagation(); this.calm(); const p = q.mesh.position; q.onMove([p.x + D[0] * 0.12, p.y + D[1] * 0.12, p.z]); clearTimeout(this.kt); this.kt = setTimeout(drop, 500); }, { capture: true, ...o });
  }
  pick() { const o = {}; for (const k in this.sc.params) if (this.s[k] !== undefined) o[k] = typeof this.s[k] === 'boolean' ? +this.s[k] : this.s[k]; return o; }
  push(now) { const { ok, ...o } = this.pick(); this.own = true; this.stage.set(o, { now: !!now }); this.stage.set({ ok }); this.own = false; }
  kick(now) { if (!this.sc) return; cancelAnimationFrame(this.run); if (this.s.auto && !reduced() && 'q' in this.sc.params) { const to = this.s.q, from = to > 0.98 && this.stage.cur.q > 0.9 ? 0 : this.stage.cur.q, t0 = performance.now(), go = (t) => { const k = Math.min(1, (t - t0) / 2600), e = k * k * (3 - 2 * k); this.own = true; this.stage.set({ q: from + (to - from) * e }, { now: true }); this.own = false; if (k < 1) this.run = requestAnimationFrame(go); }; this.own = true; this.stage.set({ ok: +!!this.s.ok }); this.own = false; go(t0); return; } this.push(now); }
  calm() { cancelAnimationFrame(this.play); this.play = 0; if (this.sc) { this.s.touched = true; this.stage.camGoal = null; } }
  show() { cancelAnimationFrame(this.play); const [key, a, b, sec = 7] = this.sc.demo, mid = (a + b) / 2, amp = (b - a) / 2, ph = Math.asin(Math.max(-1, Math.min(1, (this.s[key] - mid) / amp))), s = this.s, t0 = performance.now() + 1100; const go = (t) => { if (s !== this.s || s.touched || s.ok || !this.sc) { this.play = 0; return; } if (t > t0) { s[key] = mid + amp * Math.sin(ph + (t - t0) / 1000 * 2 * Math.PI / sec); this.own = true; this.stage.set({ [key]: s[key] }, { now: true }); this.own = false; this.onmove(); } this.play = requestAnimationFrame(go); }; this.play = requestAnimationFrame(go); }
  swing() { const st = this.stage, c = st.camera, T = st.controls.target, p = c.position.clone(), d = p.clone().sub(T), a = -0.3; st.camGoal = { p, t: T.clone() }; c.position.set(T.x + (d.x * Math.cos(a) - d.y * Math.sin(a)) * 1.14, T.y + (d.x * Math.sin(a) + d.y * Math.cos(a)) * 1.14, T.z + d.z * 1.3); c.lookAt(T); }
  load(sc, s, set = {}) {
    const st = this.stage, first = this.sc !== sc; cancelAnimationFrame(this.run); cancelAnimationFrame(this.play); this.sc = sc; this.s = s; this.moved = false; st.paused = reduced() && !!sc.moves; st.pads = null; st.onparams = null; st.mount(this.host); st.load(sc, this.pick()); if (!first) { this.push(true); st.cur.ok = st.goal.ok; st.t = 0; } if (st.paused) st.t = sc.still ?? 6; if (!reduced()) { if (first) this.swing(); if (sc.demo && !(sc.demo[0] in set) && !s.ok) this.show(); } st.kick();
    st.onparams = (g) => { if (this.own) return; for (const k in g) if (k !== 'ok') s[k] = g[k]; this.moved = s.touched = true; this.onmove(); };
  }
  step(sec) { this.stage.step(sec, 8); }
  hide() { cancelAnimationFrame(this.run); cancelAnimationFrame(this.play); this.sc = null; this.stage.onparams = null; this.stage.el.remove(); }
  off() { this.hide(); this.ac.abort(); }
}

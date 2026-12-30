import { C, smooth, reduced } from '../assets/stage.js'; import { MARKS, YEARS, NAMES } from '../content/exam.js';
const ids = Object.keys(MARKS); export default [{
  id: 'exam-landscape', title: 'Marks by topic and paper', alt: 'Blocks showing marks for eight topics across seven past papers. Transforms and PDEs are the tallest rows. The red row is the topic to do next.',
  frame: { x: [-4.1, 4.1], y: [-2.7, 2.6], z: [0, 2.3] }, inset: { left: 0.3, bottom: 54 }, camera: { pos: [-7.4, -11.6, 8.8] }, settle: 2.6, params: { pick: { value: 't2', label: 'Red row', snap: true, options: ids, hidden: true } },
  build(k, stage) {
    const X = (i) => (i - 3.5) * 1.02, Y = (j) => (j - 3) * 0.74, b = k.bars(56, { color: C.plaster, bevel: 0.035 }), g = k.bars(7, { color: C.gold, bevel: 0.035 }), H = 2.5; k.floor({ x: [X(0) - 0.51, X(7) + 0.51], y: [Y(0) - 0.37, Y(6) + 0.37], dx: 1.02, dy: 0.74 });
    const L = ids.map((id, i) => k.label(NAMES[id], [X(i) - 0.2, Y(0) - 0.62, 0], { anchor: 'l', tone: 'ink', size: 17 })); const yr = YEARS.map((y, j) => k.label(String(y), [X(0) - 0.66, Y(j), 0], { anchor: 'r', tone: 'soft', size: 15 }));
    const lift = ids.map(() => 0), mix = ids.map(() => 0); stage.meshAt = (ray) => { b.mesh.boundingSphere = null; const h = ray.intersectObject(b.mesh)[0]; return h ? ids[Math.floor(h.instanceId / 7)] : null; };
    return { update(p, t, dt) { const T = reduced() ? 9 : t, small = stage.w < 620; ids.forEach((id, i) => L[i].show(!small || id === p.pick)); yr.forEach((l, j) => l.show(!small || j === 0 || j === 6)); ids.forEach((id, i) => { const on = id === p.pick; lift[i] += ((on ? 1 : 0) - lift[i]) * Math.min(1, (dt || 1) * 9); L[i].tone(on ? 'gold' : 'ink'); MARKS[id].forEach((v, j) => { const q = smooth((T - 0.1 - j * 0.07 - i * 0.045) / 0.7), h = v ? v / 25 * H * q : 0.02, s = { x: X(i), y: Y(j), w: 0.74, d: 0.52, h: h + 0.0001 }; if (on && h > 0.03) { g.set(j, s); b.set(i * 7 + j, { ...s, w: 0.7, d: 0.48, h: h * 0.98 }); } else b.set(i * 7 + j, s); }); }); } };
  },
}];

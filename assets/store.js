export const TEST = location.search.startsWith('?test'); const KEY = 'mma2-progress'; const blank = () => ({ claims: {}, open: {}, lessons: {}, steps: {}, sat: {}, game: { best: 0 }, drill: {}, due: {}, count: 0, at: 0 });
export let P = blank(); if (!TEST) try { P = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
export async function boot() {}
export function save() { if (TEST) return; P.at = Date.now(); localStorage.setItem(KEY, JSON.stringify(P)); dispatchEvent(new Event('progress')); }
export const partTotal = (p) => p.lines.reduce((s, l) => s + l[0], 0);
export const claimed = (q) => q.parts.reduce((s, p, i) => s + (P.claims[q.id]?.[i] || []).reduce((a, k) => a + (p.lines[k]?.[0] || 0), 0), 0);
export const tried = (q) => q.parts.reduce((s, p, i) => s + ((P.open[q.id]?.[i] || 0) >= p.lines.length ? partTotal(p) : 0), 0);
export const total = (q) => q.parts.reduce((s, p) => s + partTotal(p), 0);
export function tally(qs) { let got = 0, seen = 0, all = 0; for (const q of qs) { got += claimed(q); seen += tried(q); all += total(q); } return { got, seen, all }; }

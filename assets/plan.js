export const DAY = 864e5, STEPS = [0, 2, 7, 21, 35]; // days until the next look, by step
export const TAUGHT = { t5: '2027-01-08', t6: '2027-01-28', t7: '2027-02-15', t8: '2027-03-11' }; // T1 to T4 were taught in term 1
export const taught = (t, now = Date.now()) => !TAUGHT[t] || now >= Date.parse(TAUGHT[t]);
const learned = (P, key) => !!P.lessons?.[key]?.done;
export const allowed = (P, t, l, now) => taught(t, now) || learned(P, `${t}/${l}`);
const cap = (days, now) => now >= Date.parse('2027-04-01') ? Math.min(days, 10) : days;
/** src: 'self' (own ticks), 'typed' (first typed number). */
export function record(P, key, { s, src, level = 2, now = Date.now() }) {
  const e = ((P.due ||= {})[key] ||= { step: 0, log: [] }), n = P.count || 0; e.log = [...e.log, { at: now, s: +s.toFixed(3), level, src }].slice(-20); e.s = +s.toFixed(3); delete e.soon;
  const back = (step) => { e.step = step; e.due = now + cap(STEPS[step], now) * DAY; };
  if (s < 0.7) { e.step = 0; e.due = now; e.soon = n + 3; } // wrong: again after two other questions, today
  else if (s < 0.9 || src === 'typed') back(1);
  else if (src === 'helped') back(1); // right, but with the scheme open: check it properly in two days
  else if (src === 'self') back(Math.min(2, Math.max(1, e.step + 1))); // your own ticks bring it back within a week
  else back(Math.min(4, e.log.length === 1 ? 2 : e.step + 1));
  return e; }
/** Lessons waiting to be seen again, most urgent first. */
export const dueNow = (P, now = Date.now()) => Object.entries(P.due || {}).filter(([k, e]) => (e.soon ? (P.count || 0) >= e.soon || now - e.log.at(-1)?.at > DAY / 2 : e.due <= now) && allowed(P, ...k.split('/'), now)).sort((a, b) => (b[1].soon ? 1 : 0) - (a[1].soon ? 1 : 0) || a[1].s - b[1].s || a[1].due - b[1].due).map(([k]) => k);
const draw = (L, w, R) => { let t = L.reduce((s, x) => s + w(x), 0) * R(); for (const x of L) if ((t -= w(x)) <= 0) return x; return L.at(-1); };
/** The next maker. all: every maker, topicWeight: marks a topic usually earns, last: what was just shown. */
export function next(P, all, { T = '', lesson = '', level = 0, topicWeight = () => 1, last = null, lastDue = false, recent = [], now = Date.now(), R = Math.random } = {}) {
  let L = all.filter((f) => (!T || f.topic === T) && (!lesson || f.lesson === lesson)); if (!T) { const A = L.filter((f) => allowed(P, f.topic, f.lesson, now)); if (A.length) L = A; } const lv = L.filter((f) => !level || f.level === level); if (lv.length) L = lv;
  const key = (f) => `${f.topic}/${f.lesson}`, have = new Set(L.map(key)), was = last ? key(last) : '';
  const kind = (k) => { const F = L.filter((f) => key(f) === k), e = P.due?.[k], done = (e?.log || []).filter((x) => x.s >= 0.85), aim = level || Math.min(3, done.length ? Math.max(...done.map((x) => x.level)) + 1 : 1); // easiest first, then up a level each time it goes well
    const again = e?.soon && e.last && F.find((f) => f.id === e.last); if (again) return again; const near = Math.min(...F.map((f) => Math.abs(f.level - aim))), G = F.filter((f) => Math.abs(f.level - aim) === near); return draw(G, (f) => { const i = recent.lastIndexOf(f.id); return i < 0 ? 1 : 0.05 + 0.5 * (recent.length - i) / 41; }, R); };
  const D = dueNow(P, now).filter((k) => have.has(k) && (k !== was || have.size === 1)); const fresh = [...have].filter((k) => !P.due?.[k] && k !== was);
  if (D.length && (!lastDue || !fresh.length || P.due[D[0]].soon)) return { f: kind(D[0]), why: 'due' }; // at most every other question is an old one, except a slip from today
  const w = (k) => { const [t, l] = k.split('/'), e = P.due?.[k]; return (topicWeight(t) + 3) / Math.max(1, new Set([...have].filter((x) => x.startsWith(t + '/'))).size) * (learned(P, k) ? 5 : 1) * (e ? 0.15 + (1 - (e.s ?? 0)) * 0.5 : 1); }; // learned lessons first: learn it, then drill it
  let C = fresh.length ? fresh : [...have].filter((k) => k !== was); if (!C.length) C = [...have]; const other = !T && last ? C.filter((k) => !k.startsWith(last.topic + '/')) : []; if (other.length) C = other;
  return { f: kind(draw(C, w, R)), why: fresh.length ? 'new' : 'mix' }; }
export const WEEKS = [['2026-12-28', 'Delays and switches with Laplace', 't2/delays'], ['2027-01-04', 'PDEs: the cooling bar, insulated ends, ends that are not zero', 't3/heat'], ['2027-01-11', 'Vector calculus: gradient, divergence and curl', 't5/gradient'], ['2027-01-18', 'A light week: line integrals', 't5/lineint'], ['2027-01-25', 'Path independence, double integrals and round shapes', 't5/potential'], ['2027-02-01', 'Matrices: elimination and LU', 't6/gauss'], ['2027-02-08', 'Eigenvalues and modes, then one timed 25 mark question', 't6/eigen'], ['2027-02-15', 'Statistics: tests on one group. Catch up on series and mesh points', 't7/onez'], ['2027-02-22', 'Two groups, and proportions', 't7/two'], ['2027-03-01', 'Choosing the right test, then transforms and PDEs again', 't7/choose'], ['2027-03-08', 'Probability rules and binomial', 't8/rules'], ['2027-03-15', 'Poisson, normal and approximations', 't8/poisson'], ['2027-03-22', 'Sit a past paper from Moodle in two hours, then redo what you lost', ''], ['2027-03-29', 'A light week: one fresh paper', ''], ['2027-04-05', 'Sit a past paper from Moodle in two hours, then redo what you lost', ''], ['2027-04-12', 'Sit a past paper from Moodle in two hours, then redo what you lost', ''], ['2027-04-19', 'Sit a past paper from Moodle in two hours, then redo what you lost', ''], ['2027-04-26', 'Sit a past paper from Moodle in two hours, then redo what you lost', ''], ['2027-05-03', 'One fresh paper', '']];
export const thisWeek = (now = Date.now()) => WEEKS.filter(([d]) => Date.parse(d) <= now + DAY).at(-1) || WEEKS[0]; // the last day of a week already shows the next one


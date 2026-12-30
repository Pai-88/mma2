import { h, parseNum, close, questionEl, schemeEl } from './question.js'; import { P, save } from './store.js'; import { reduced } from './stage.js'; import { tex } from './tex.js'; import { Pad } from './pad.js'; import { Solid, solidFor } from './solid.js'; import { makers, build } from './drill.js';
import C, { sid, OLD } from '../content/learn5.js'; import SC from './learn-scenes.js';
const rec = (id) => ((P.learn ||= {})[id] ||= { did: [] }), YES = ['Yes.', 'That is it.', 'Exactly.', 'Got it.', 'Right.'];
export const learnNext = () => C.findIndex((c) => (P.learn?.[c.id]?.did || []).length < c.steps.length);

/** Old lesson links (#/l/t5/<lesson>/<step>) and plain words links land on the step that teaches the same thing. */
export const learnAt = (lesson, step) => { const [c, id] = (OLD[lesson]?.[Math.max(0, (+step || 1) - 1)] || 'tools/s0').split('/'), n = C.findIndex((x) => x.id === c), k = C[n].steps.findIndex((_, i) => sid(C[n], i) === id); return `#/learn/${n + 1}${k > 0 ? '/' + (k + 1) : ''}`; };
const tick = (id) => { for (const [l, a] of Object.entries(OLD)) a.forEach((x, i) => { if (x !== id) return; const L = P.steps['t5/' + l] ||= []; if (!L.includes(i)) L.push(i); if (L.length >= a.length) (P.lessons['t5/' + l] ||= { at: Date.now() }).done = true; }); };
/** The nine parts, for the topic page. */
export const learnGo = () => { const at = Math.max(0, learnNext()), any = C.some((c) => P.learn?.[c.id]?.did.length); return h('a', { class: 'go', href: '#/learn/' + (at + 1) }, h('span', {}, any ? 'Carry on' : 'Start here'), h('strong', {}, C[at].word)); };
export const learnList = () => h('ol', { class: 'lr-list' }, ...C.map((c, i) => { const n = P.learn?.[c.id]?.did.length || 0, N = c.steps.length; return h('li', {}, h('a', { href: '#/learn/' + (i + 1) }, h('b', {}, c.word), h('span', {}, c.ask), h('i', { class: n >= N ? 'done' : '' }, n >= N ? 'Done' : n ? `${n} of ${N}` : `${N} steps`))); }));

async function chapter({ main, setHere, plain, U, watch, stage: three }, n, startAt) {
  const D = C[n], R = rec(D.id), N = D.steps.length; let k = -1, solved = false, fb, sync = [];
  const flatHost = h('div', { class: 'lr-flat' }), deepHost = h('div', { class: 'stage lr-deep' }), turn = h('p', { class: 'lr-turn' }, 'Drag the background to turn it'), stage = h('div', { class: 'lr-stage' }, flatHost, deepHost, turn), read = h('p', { class: 'lr-read' }), dials = h('div', { class: 'lr-dials' }), talk = h('div', { class: 'lr-talk' }), dots = h('div', { class: 'dots' });
  const back = h('button', { class: 'b', type: 'button', onclick: () => show(k - 1) }, 'Back'), next = h('button', { class: 'b', type: 'button', onclick: () => show(k + 1) }, 'Next'), more = h('div', { class: 'lr-more' });
  main.append(h('div', { class: 'wrap lr' }, h('p', { class: 'gr-up' }, h('a', { href: '#/u/t5' }, 'All nine parts')), h('h1', {}, D.ask), h('section', { class: 'lr-board' }, h('div', { class: 'lr-left' }, stage, read, dials), h('div', { class: 'lr-side' }, talk, h('div', { class: 'row lr-nav' }, back, next, dots)))), more);
  const S = () => D.steps[k], sc = () => solidFor(S().scene) || SC[S().scene], say = () => { read.textContent = sc().read?.(pad.s) || ''; }, flat = new Pad(flatHost, say, () => test()), deep = new Solid(deepHost, three, say, () => test()); let pad = flat;
  const mark = () => { const id = sid(D, k); if (R.did.includes(id)) return; R.did.push(id); tick(D.id + '/' + id); save(); };
  const turned = () => { turn.hidden = true; P.turned = 1; save(); three.controls.removeEventListener('start', turned); }; if (!P.turned) three.controls.addEventListener('start', turned);

  const good = (msg) => { if (solved) return; solved = true; pad.s.ok = true; Object.assign(pad.s, S().after || {}); pad.kick(); fb.className = 'lr-fb ok'; const L = S().ask?.work || (S().ask?.how ? [S().ask.how] : []); fb.innerHTML = tex(`<b>${YES[k % YES.length]}</b> ${msg || ''}`) + (L.length ? `<ol class="lr-work" aria-label="The working, line by line">${L.map((x) => `<li>${tex(x)}</li>`).join('')}</ol>` : ''); next.classList.add('b-main'); talk.querySelectorAll('.lr-pick button')[S().ask?.answer]?.classList.add('yes'); sync.forEach((f) => f()); mark(); paintDots(); say(); if (R.did.length === N && !R.cheer) { R.cheer = 1; save(); dispatchEvent(new CustomEvent('win')); } };
  const bad = (msg) => { fb.className = 'lr-fb off'; fb.innerHTML = tex(msg); };
  const test = () => { const a = S().ask; if (solved || !a?.goal) return; if (a.goal(pad.s)) good(a.yes); else if (a.no) bad(typeof a.no === 'function' ? a.no(pad.s) : a.no); };
  const paintDots = () => dots.replaceChildren(...D.steps.map((_, i) => h('button', { type: 'button', class: i === k ? 'on' : R.did.includes(sid(D, i)) ? 'was' : '', 'aria-label': `Step ${i + 1} of ${N}`, 'aria-current': i === k ? 'step' : null, onclick: () => show(i) })));

  const ask = (a) => {
    fb = h('div', { class: 'lr-fb', 'aria-live': 'polite' }); const box = h('div', { class: 'lr-ask' }, h('p', { class: 'lr-do', html: a.text }));
    if (a.pick) { const bs = a.pick.map((o, i) => h('button', { type: 'button', html: o, onclick: () => { if (solved) return; if (i === a.answer) { bs[i].classList.add('yes'); good(a.yes); } else { bs[i].classList.add('no'); bs[i].disabled = true; bad(a.no || 'Not that one. Look at the picture and try again.'); } } })); box.append(h('div', { class: 'lr-pick' }, ...bs)); }
    if (a.num) { const ins = a.num.map((q, i) => h('input', { id: 'lr' + i, autocomplete: 'off', inputmode: 'text' }));
      box.append(h('form', { class: 'tryit', onsubmit: (e) => { e.preventDefault(); const v = ins.map((x) => parseNum(x.value)); if (v.some((x) => !Number.isFinite(x))) return bad('Type a number in each box. Fractions and pi work too.'); const ok = v.map((x, i) => close(x, { value: a.num[i][1], tol: a.num[i][2] })); if (ok.every(Boolean)) good(a.yes); else bad(ok.some(Boolean) ? `Some are right. Look again at the ${a.num.filter((_, i) => !ok[i]).map((q) => q[0]).join(' and the ')}.` : a.no || 'Not yet. Have another go, or press Show me.'); } }, ...a.num.map((q, i) => h('span', { class: 'pair' }, h('label', { for: 'lr' + i, html: q[0] }), ins[i])), h('button', { class: 'b' }, 'Check'))); }
    if (a.num || a.pick || a.show) box.append(h('button', { class: 'b b-text lr-help', type: 'button', onclick: (e) => { e.currentTarget.remove(); if (solved) return; Object.assign(pad.s, structuredClone(a.show || {})); good(a.yes); fb.querySelector('b').textContent = 'Like this.'; } }, 'Show me'));
    box.append(fb); return box; };

  function show(j) {
    if (j < 0) return; if (j >= N) { more.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }); return; }
    const dir = j < k ? -1 : 1; k = j; solved = false; const s = S(), d3 = !!solidFor(s.scene), st = { ...(d3 ? three.defaults(sc()) : sc().start?.() || {}), ...structuredClone(s.set || {}), ok: !!s.set?.ok, touched: false };
    pad = d3 ? deep : flat; flatHost.hidden = d3; deepHost.hidden = !d3; turn.hidden = !d3 || !!P.turned; if (!d3) deep.hide(); pad.load(sc(), st);
    talk.replaceChildren(...[h('div', { class: 'lr-say', html: s.say }), s.f ? h('div', { class: 'lr-f', html: s.f }) : null, s.ask ? ask(s.ask) : null].filter(Boolean)); if (!s.ask) { solved = true; mark(); }
    if (!reduced()) talk.animate([{ opacity: 0, transform: `translateX(${dir * 10}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)' });
    sync = []; dials.replaceChildren(...(sc().dials?.(st) || []).map((q) => { const out = h('b', {}, q.show(st)), inp = h('input', { type: 'range', id: 'lrd-' + q.id, min: q.min, max: q.max, step: q.step, value: st[q.id], oninput: (e) => { st[q.id] = +e.target.value; st.touched = true; out.textContent = q.show(st); say(); pad.kick(true); }, onchange: () => test() }); sync.push(() => { inp.value = st[q.id]; out.textContent = q.show(st); }); return h('div', { class: 'dial' }, h('label', { for: 'lrd-' + q.id }, q.label + ' ', out), inp); }));
    next.classList.toggle('b-main', !s.ask); next.textContent = k === N - 1 ? 'To the questions' : 'Next'; back.disabled = !k; paintDots(); say(); const u = '#/learn/' + (n + 1) + (k ? '/' + (k + 1) : ''); if (location.hash !== u) history.replaceState(null, '', u);
    setHere({ line: `vector calculus, ${D.word.toLowerCase()}, step ${k + 1} of ${N}` });
  }
  const keys = (e) => { if (/INPUT|TEXTAREA|SELECT|CANVAS/.test(document.activeElement?.tagName) || e.metaKey || e.ctrlKey || e.altKey || scrollY > innerHeight * 0.6) return; if (e.key === 'ArrowRight') { e.preventDefault(); show(k + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); show(k - 1); } }; addEventListener('keydown', keys);
  show(Math.max(0, Math.min(N, +startAt || 1) - 1)); globalThis.__learn = { show, get pad() { return pad; }, D, good, deep, get k() { return k; }, get solved() { return solved; } };

  const nx = C[n + 1], all = (D.makers || []).map((id) => [id, null]); for (const f of await makers(U)) { const e = all.find((x) => x[0] === f.id); if (e) e[1] = f; } const ex = all.map((x) => x[1]).filter(Boolean);
  const QS = [...U.t5.lessons.flatMap((l) => l.questions), ...U.t5.questions], real = (D.real || []).map((id) => QS.find((q) => q.id === id)).filter(Boolean);
  const cell = (f) => { const box = h('div', { class: 'lr-q' }); let seed = [...f.id].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7); const fill = () => { const e = questionEl(build(f, seed), { keep: false }); e.querySelector('.q-h').after(h('div', { class: 'row bank-new' }, h('button', { class: 'b', type: 'button', onclick: () => { seed = (Math.random() * 2 ** 31) | 0; fill(); watch?.(); } }, 'New numbers'))); box.replaceChildren(e); }; fill(); return box; };
  more.append(h('div', { class: 'wrap wrap-n' }, ...[
    h('section', { class: 'gr-marks lr-exam' }, h('h2', {}, 'How the exam writes it'), ...D.exam.map(([f, t]) => h('div', {}, h('div', { class: 'ez-f', html: f }), h('p', { html: t })))),
    h('section', { class: 'gr-marks' }, h('h2', {}, 'Watch one, line by line'), h('div', { class: 'ez-ask', html: D.worked.stem }), schemeEl(D.worked.lines, { worked: true, start: 'Show the first line' })),
    D.slips ? h('section', { class: 'lr-set' }, h('h2', {}, 'Easy marks to lose'), h('ul', { class: 'traps' }, ...D.slips.map((t) => h('li', { html: t })))) : null,
    h('section', { class: 'lr-set' }, h('h2', {}, 'Warm up'), h('p', { class: 'lede' }, 'Short ones. Try on paper first, check your number, then open the solution.'), ...D.warm.map((q, i) => questionEl({ id: `lr-${D.id}-${i + 1}`, ...q }))),
    real.length ? h('section', { class: 'lr-set' }, h('h2', {}, 'Exam questions'), h('p', { class: 'lede' }, 'Same size and style as the past papers, with the mark scheme.'), ...real.map((q) => questionEl(q))) : null,
    ex.length ? h('section', { class: 'lr-set' }, h('h2', {}, 'More, with new numbers'), h('p', { class: 'lede' }, 'Press New numbers for a fresh one, as many times as you like.'), ...ex.map(cell)) : null,
    h('div', { class: 'gr-go' }, h('a', { class: 'go', href: nx ? '#/learn/' + (n + 2) : '#/drill/t5' }, h('span', {}, nx ? 'Next part' : 'All nine done'), h('strong', {}, nx ? nx.word : 'Mixed vector calculus questions')), D.lesson ? h('a', { class: 'go', href: '#/drill/t5/' + D.lesson }, h('span', {}, 'More like these'), h('strong', {}, 'Endless practice')) : null)].filter(Boolean)));
  watch?.(); return () => { removeEventListener('keydown', keys); three.controls.removeEventListener('start', turned); flat.off(); deep.off(); };
}
export function learnPage(cx, a, b) { cx.nav('t5'); const n = +a - 1; if (C[n]) return chapter(cx, n, b); location.replace('#/u/t5'); }

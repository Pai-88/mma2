const K = () => globalThis.katex;
const MACROS = { '\\d': '\\mathrm{d}', '\\L': '\\mathcal{L}', '\\pd': '\\frac{\\partial #1}{\\partial #2}', '\\pdd': '\\frac{\\partial^2 #1}{\\partial #2^2}', '\\dd': '\\frac{\\mathrm{d} #1}{\\mathrm{d} #2}', '\\ddd': '\\frac{\\mathrm{d}^2 #1}{\\mathrm{d} #2^2}', '\\v': '\\mathbf{#1}', '\\grad': '\\nabla', '\\div': '\\nabla\\cdot', '\\curl': '\\nabla\\times', '\\ds': '\\displaystyle' };
const cache = new Map();
export function tex(s, strict = false) {
  if (s == null) return ''; s = String(s); if (!s.includes('$')) return s;
  if (!strict && cache.has(s)) return cache.get(s);
  const out = s.replace(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g, (_, d, i) => {
    const src = (d ?? i).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    try { return K().renderToString(src, { displayMode: d !== undefined, throwOnError: true, strict: 'ignore', macros: { ...MACROS } }); }
    catch (e) { if (strict) throw new Error(e.message + ' in: ' + src); console.error('maths', e.message, src); return `<code>${src.replace(/</g, '&lt;')}</code>`; }
  });
  if (!strict) cache.set(s, out); return out;
}

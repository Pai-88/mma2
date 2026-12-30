import { LESSONS } from '../content/graphs.js';
const FOR = { 't2/series': [2], 't2/transform': [7], 't2/spectra': [6, 7], 't2/convolution': [7], 't2/laplace': [4], 't2/poles': [1, 3], 't2/odes': [1, 3], 't2/delays': [4], 't2/coupled': [5], 't5/double': [8], 't7/onez': [9], 't8/normal': [9] };
export const graphLinks = (key) => (FOR[key] || []).map((n) => ({ n, title: LESSONS[n - 1].title, href: '#/graphs/' + n }));

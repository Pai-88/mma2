export const YEARS = [2016, 2017, 2018, 2019, 2023, 2024, 2025];
export const MARKS = {
  t1: [0, 3.75, 11, 6, 0, 5, 0], t2: [25, 21.25, 14, 19, 10, 25, 25], t3: [25, 25, 25, 25, 25, 12, 0], t4: [0, 0, 0, 0, 0, 8, 0],
  t5: [11.25, 12.5, 12, 12, 25, 9, 25], t6: [13.75, 12.5, 13, 13, 15, 16, 25], t7: [12.5, 12.5, 10, 13, 12, 12, 22], t8: [12.5, 12.5, 15, 12, 13, 13, 3],
};
export const avg = (id) => MARKS[id].reduce((a, b) => a + b, 0) / YEARS.length;
export const NAMES = { t1: 'Series', t2: 'Transforms', t3: 'PDEs', t4: 'Numerical PDEs', t5: 'Vector calculus', t6: 'Matrices', t7: 'Decision statistics', t8: 'Probability' };
export const TYPES = [
  { name: 'Hypothesis test, start to finish', papers: [2016, 2017, 2018, 2019, 2023, 2024, 2025], link: 't7', marks: '10 to 22', say: 'State H0 and H1, name the test and why, find the statistic, compare with the table, conclude in words. The scheme pays for every one of those.' },
  { name: 'Eigenvalues and eigenvectors of a 2 by 2 matrix', papers: [2016, 2017, 2019, 2023, 2024, 2025], link: 't6', marks: '5 to 15', say: 'Often dressed up as two masses on springs, then P and D.' },
  { name: 'Differential equation by Laplace transform', papers: [2016, 2017, 2019, 2023, 2024, 2025], link: 't2', marks: '6 to 25', say: 'Recently with an impulse, a delay or two coupled equations. In 2019 it solved a PDE.' },
  { name: 'Binomial, Poisson and what approximates what', papers: [2016, 2017, 2019, 2023, 2024, 2025], link: 't8', marks: '3 to 13', say: 'At least one means 1 minus none. Watch the new mean when the time window changes.' },
  { name: 'Separation of variables', papers: [2016, 2017, 2018, 2023, 2024], link: 't3', marks: '4 to 25', say: 'All three signs of the constant, the boundary conditions, then the sum. Missing in 2025, so do not skip it.' },
  { name: 'Line integral and path independence', papers: [2016, 2017, 2018, 2019, 2025], link: 't5', marks: '6 to 13', say: 'Do it along two paths, or test for a potential and take the difference.' },
  { name: 'LU or Gaussian elimination', papers: [2016, 2017, 2018, 2024, 2025], link: 't6', marks: '4 to 10', say: 'One mark for each entry. Multiply L by U at the end to check.' },
  { name: 'Fourier transform, spectrum or convolution', papers: [2016, 2017, 2018, 2019, 2024], link: 't2', marks: '3 to 19', say: 'Sketches need labelled axes in hertz.' },
  { name: 'Taylor or Maclaurin series', papers: [2017, 2018, 2019, 2024], link: 't1', marks: '4 to 11', say: 'In 2024 it was used to build a finite difference.' },
  { name: 'Double or triple integral', papers: [2017, 2024, 2025], link: 't5', marks: '3 to 6 each', say: 'Changing the order, or cylindrical coordinates with the extra r.' },
  { name: 'Gradient, divergence and curl', papers: [2017, 2023, 2024], link: 't5', marks: '3 to 25', say: 'A full 25 marks in 2023: heat flux, directional derivative and divergence.' },
  { name: 'Normal distribution probabilities', papers: [2017, 2018, 2023], link: 't8', marks: '6 to 13', say: 'The handbook table gives the area from 0 to z, not from minus infinity.' },
  { name: 'Finite differences', papers: [2024], link: 't4', marks: '8', say: 'Only once so far, but it is a taught topic with its own workshop, so expect it again.' },
];

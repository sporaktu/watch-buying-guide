// Two sets of single-stroke letters, each in a box one high: letter: [width, draw(x)], drawn y up on a canvas and stroked by the part that
// uses them. Their shapes are read off the photographs of this watch's buckle, strap and back (research/watch3d/hamilton-cushion.md).

/** The round letters of Hamilton's straps and buckle. Left shoulders are square, right ones round. */
const arch = (x, a, b) => { x.moveTo(a, 1); x.lineTo(b - 0.28, 1); x.quadraticCurveTo(b, 1, b, 0.72); x.lineTo(b, 0); };
export const ROUND = {
  H: [0.86, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.moveTo(0.86, 0); x.lineTo(0.86, 1); x.moveTo(0, 0.5); x.lineTo(0.86, 0.5); }],
  A: [0.84, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); arch(x, 0, 0.84); x.moveTo(0, 0.42); x.lineTo(0.84, 0.42); }],
  M: [1.5, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); arch(x, 0, 1.5); x.moveTo(0.75, 0); x.lineTo(0.75, 1); }],
  I: [0, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); }],
  L: [0.45, (x) => { x.moveTo(0, 1); x.lineTo(0, 0.2); x.quadraticCurveTo(0, 0, 0.2, 0); x.lineTo(0.45, 0); }],
  T: [0.86, (x) => { x.moveTo(0, 1); x.lineTo(0.86, 1); x.moveTo(0.43, 0); x.lineTo(0.43, 1); }],
  O: [0.84, (x) => { x.ellipse(0.42, 0.5, 0.42, 0.5, 0, 0, 2 * Math.PI); }],
  N: [0.86, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); arch(x, 0, 0.86); }],
  D: [0.55, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(0.25, 1); x.quadraticCurveTo(0.55, 1, 0.55, 0.5); x.quadraticCurveTo(0.55, 0, 0.25, 0); x.lineTo(0, 0); }],
  0: [0.5, (x) => { x.ellipse(0.25, 0.5, 0.25, 0.5, 0, 0, 2 * Math.PI); }],
  1: [0.28, (x) => { x.moveTo(0, 0.74); x.lineTo(0.28, 1); x.lineTo(0.28, 0); }],
  2: [0.5, (x) => { x.moveTo(0.02, 0.74); x.bezierCurveTo(0.06, 1.1, 0.5, 1.06, 0.48, 0.7); x.bezierCurveTo(0.46, 0.46, 0.1, 0.26, 0, 0); x.lineTo(0.5, 0); }],
  6: [0.5, (x) => { x.ellipse(0.25, 0.3, 0.25, 0.3, 0, 0, 2 * Math.PI); x.moveTo(0.42, 1); x.bezierCurveTo(0.2, 0.9, 0, 0.62, 0, 0.3); }],
  8: [0.52, (x) => { x.ellipse(0.26, 0.27, 0.26, 0.27, 0, 0, 2 * Math.PI); x.moveTo(0.46, 0.76); x.ellipse(0.26, 0.77, 0.2, 0.23, 0, 0, 2 * Math.PI); }],
};

/** The plain capitals, figures and small letters stamped on the back and inside the buckle: a narrow grotesque. */
const bowl = (x, a) => x.ellipse(a, 0.355, 0.23, 0.355, 0, 0, 2 * Math.PI);
export const PLAIN = {
  ...ROUND, N: [0.66, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(0.66, 0); x.lineTo(0.66, 1); }], A: [0.74, (x) => { x.moveTo(0, 0); x.lineTo(0.37, 1); x.lineTo(0.74, 0); x.moveTo(0.13, 0.33); x.lineTo(0.61, 0.33); }],
  H: [0.66, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.moveTo(0.66, 0); x.lineTo(0.66, 1); x.moveTo(0, 0.53); x.lineTo(0.66, 0.53); }], L: [0.5, (x) => { x.moveTo(0, 1); x.lineTo(0, 0); x.lineTo(0.5, 0); }], T: [0.68, (x) => { x.moveTo(0, 1); x.lineTo(0.68, 1); x.moveTo(0.34, 0); x.lineTo(0.34, 1); }],
  M: [0.78, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(0.39, 0.05); x.lineTo(0.78, 1); x.lineTo(0.78, 0); }], W: [1.06, (x) => { x.moveTo(0, 1); x.lineTo(0.27, 0); x.lineTo(0.53, 0.98); x.lineTo(0.79, 0); x.lineTo(1.06, 1); }],
  E: [0.58, (x) => { x.moveTo(0.58, 1); x.lineTo(0, 1); x.lineTo(0, 0); x.lineTo(0.58, 0); x.moveTo(0, 0.53); x.lineTo(0.53, 0.53); }], F: [0.54, (x) => { x.moveTo(0.54, 1); x.lineTo(0, 1); x.lineTo(0, 0); x.moveTo(0, 0.51); x.lineTo(0.47, 0.51); }],
  D: [0.66, (x) => { x.moveTo(0.3, 0); x.lineTo(0, 0); x.lineTo(0, 1); x.lineTo(0.3, 1); x.bezierCurveTo(0.78, 1, 0.78, 0, 0.3, 0); }], R: [0.66, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(0.38, 1); x.bezierCurveTo(0.72, 1, 0.72, 0.47, 0.38, 0.47); x.lineTo(0, 0.47); x.moveTo(0.36, 0.47); x.lineTo(0.66, 0); }],
  J: [0.46, (x) => { x.moveTo(0.46, 1); x.lineTo(0.46, 0.28); x.bezierCurveTo(0.46, -0.1, 0, -0.1, 0, 0.3); }], V: [0.7, (x) => { x.moveTo(0, 1); x.lineTo(0.35, 0); x.lineTo(0.7, 1); }],
  S: [0.64, (x) => { x.moveTo(0.61, 0.75); x.bezierCurveTo(0.57, 1.08, 0.05, 1.08, 0.05, 0.75); x.bezierCurveTo(0.05, 0.42, 0.64, 0.6, 0.64, 0.27); x.bezierCurveTo(0.64, -0.09, 0.02, -0.09, 0, 0.28); }],
  b: [0.46, (x) => { x.moveTo(0, 1); x.lineTo(0, 0); x.moveTo(0.46, 0.355); bowl(x, 0.23); }], a: [0.46, (x) => { x.moveTo(0.02, 0.5); x.bezierCurveTo(0.06, 0.78, 0.44, 0.78, 0.44, 0.48); x.lineTo(0.44, 0.1); x.quadraticCurveTo(0.44, 0, 0.5, 0); x.moveTo(0.44, 0.42); x.bezierCurveTo(0.3, 0.36, 0, 0.42, 0, 0.18); x.bezierCurveTo(0, -0.08, 0.38, -0.06, 0.44, 0.2); }],
  r: [0.28, (x) => { x.moveTo(0, 0.71); x.lineTo(0, 0); x.moveTo(0, 0.42); x.bezierCurveTo(0.03, 0.66, 0.16, 0.74, 0.28, 0.69); }], p: [0.46, (x) => { x.moveTo(0, 0.71); x.lineTo(0, -0.27); x.moveTo(0.46, 0.355); bowl(x, 0.23); }], i: [0, (x) => { x.moveTo(0, 0); x.lineTo(0, 0.71); x.moveTo(0, 0.86); x.lineTo(0, 1); }],
  s: [0.42, (x) => { x.moveTo(0.4, 0.53); x.bezierCurveTo(0.36, 0.77, 0.03, 0.77, 0.03, 0.53); x.bezierCurveTo(0.03, 0.3, 0.42, 0.44, 0.42, 0.19); x.bezierCurveTo(0.42, -0.06, 0.02, -0.06, 0, 0.2); }],
  '/': [0.3, (x) => { x.moveTo(0, 0); x.lineTo(0.3, 1); }], '.': [0.04, (x) => { x.moveTo(0, 0.01); x.lineTo(0.04, 0.01); x.moveTo(0, 0.06); x.lineTo(0.04, 0.06); }],
  3: [0.5, (x) => { x.moveTo(0.02, 0.77); x.bezierCurveTo(0.07, 1.08, 0.47, 1.06, 0.47, 0.76); x.bezierCurveTo(0.47, 0.6, 0.34, 0.53, 0.2, 0.53); x.bezierCurveTo(0.36, 0.53, 0.5, 0.45, 0.5, 0.27); x.bezierCurveTo(0.5, -0.09, 0.04, -0.09, 0, 0.25); }], 7: [0.5, (x) => { x.moveTo(0, 1); x.lineTo(0.5, 1); x.bezierCurveTo(0.3, 0.72, 0.2, 0.4, 0.17, 0); }],
  4: [0.54, (x) => { x.moveTo(0.42, 0); x.lineTo(0.42, 1); x.lineTo(0, 0.26); x.lineTo(0.54, 0.26); }], 5: [0.52, (x) => { x.moveTo(0.48, 1); x.lineTo(0.1, 1); x.lineTo(0.04, 0.5); x.bezierCurveTo(0.2, 0.7, 0.52, 0.62, 0.52, 0.32); x.bezierCurveTo(0.52, -0.1, 0.03, -0.1, 0, 0.25); }],
  9: [0.5, (x) => { x.moveTo(0.5, 0.7); x.ellipse(0.25, 0.7, 0.25, 0.3, 0, 0, 2 * Math.PI); x.moveTo(0.5, 0.7); x.bezierCurveTo(0.5, 0.35, 0.34, -0.02, 0.06, 0.02); }],
};

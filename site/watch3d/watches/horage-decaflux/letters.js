// The watch's lettering, drawn as strokes: a plain grotesque like the one on the dial and the back (the site's own font is a
// geometric one, and its round C, O and narrow E do not look like it). Everything is a centre line, so the dial can paint it
// and the case can cut it. Units are cap heights: x to the right from the letter's left edge, y up from the baseline.
const L = 0.07, H = 0.93, M = 0.5;                 // centre lines of the lowest, highest and middle strokes
const RAD = Math.PI / 180;
/** Points of a squarish oval about (cx, cy), from a0 to a1 degrees anticlockwise from 3 o'clock. */
function oval(cx, cy, rx, ry, a0, a1, n = 20, e = 2.3) {
  const p = (v) => Math.sign(v) * Math.abs(v) ** (2 / e);
  return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * RAD; return [cx + rx * p(Math.cos(a)), cy + ry * p(Math.sin(a))]; });
}
const shut = (p) => { p.closed = true; return p; };
const bowl = (x0, x1, y0, y1) => [[x0, y1], ...oval(x1 - (y1 - y0) * 0.5, (y0 + y1) / 2, (y1 - y0) * 0.5, (y1 - y0) / 2, 90, -90, 14), [x0, y0]];

const G = {
  A: [0.74, [[0.05, 0], [0.33, 0.96], [0.41, 0.96], [0.69, 0]], [[0.155, 0.29], [0.585, 0.29]]],
  B: [0.68, shut([[0.1, L], [0.1, H], ...bowl(0.3, 0.57, 0.53, H).slice(1, -1), [0.3, 0.53], ...bowl(0.3, 0.61, L, 0.53).slice(1, -1)]), [[0.1, 0.53], [0.36, 0.53]]],
  C: [0.73, oval(0.385, M, 0.305, 0.43, 38, 322, 30)],
  D: [0.73, shut([[0.1, L], [0.1, H], ...bowl(0.2, 0.64, L, H).slice(1, -1)])],
  E: [0.62, [[0.58, H], [0.1, H], [0.1, L], [0.59, L]], [[0.1, 0.51], [0.54, 0.51]]],
  F: [0.58, [[0.56, H], [0.1, H], [0.1, 0]], [[0.1, 0.49], [0.5, 0.49]]],
  G: [0.77, [...oval(0.39, M, 0.31, 0.43, 40, 345, 30), [0.69, 0.47], [0.42, 0.47]], [[0.695, 0.47], [0.695, 0]]],
  H: [0.74, [[0.1, 0], [0.1, 1]], [[0.64, 0], [0.64, 1]], [[0.1, 0.51], [0.64, 0.51]]],
  I: [0.2, [[0.1, 0], [0.1, 1]]],
  J: [0.52, [[0.42, 1], [0.42, 0.3], ...oval(0.24, 0.27, 0.18, 0.2, 0, -170, 14)]],
  K: [0.68, [[0.1, 0], [0.1, 1]], [[0.6, 1], [0.1, 0.4]], [[0.27, 0.6], [0.63, 0]]],
  L: [0.56, [[0.1, 1], [0.1, L], [0.54, L]]],
  M: [0.88, [[0.1, 0], [0.1, 0.97], [0.44, 0.1], [0.78, 0.97], [0.78, 0]]],
  N: [0.75, [[0.1, 0], [0.1, 0.96], [0.65, 0.04], [0.65, 1]]],
  O: [0.79, shut(oval(0.395, M, 0.315, 0.43, 0, 360, 40).slice(0, -1))],
  P: [0.64, [[0.1, 0], [0.1, H], ...bowl(0.2, 0.56, 0.44, H).slice(1, -1), [0.1, 0.44]]],
  R: [0.69, [[0.1, 0], [0.1, H], ...bowl(0.2, 0.57, 0.49, H).slice(1, -1), [0.1, 0.49]], [[0.38, 0.49], [0.6, 0]]],
  S: [0.66, [...oval(0.33, 0.72, 0.23, 0.21, 30, 262, 16), ...oval(0.33, 0.28, 0.25, 0.21, 82, -150, 16)]],
  T: [0.62, [[0.03, H], [0.59, H]], [[0.31, H], [0.31, 0]]],
  U: [0.73, [[0.1, 1], [0.1, 0.34], ...oval(0.365, 0.33, 0.265, 0.26, 180, 360, 18), [0.63, 1]]],
  V: [0.68, [[0.05, 1], [0.34, 0.03], [0.63, 1]]],
  W: [1.0, [[0.05, 1], [0.27, 0.03], [0.5, 0.95], [0.73, 0.03], [0.95, 1]]],
  X: [0.68, [[0.06, 1], [0.62, 0]], [[0.62, 1], [0.06, 0]]],
  Y: [0.66, [[0.04, 1], [0.33, 0.42], [0.62, 1]], [[0.33, 0.42], [0.33, 0]]],
  Z: [0.62, [[0.06, H], [0.55, H], [0.07, L], [0.57, L]]],
  0: [0.62, shut(oval(0.31, M, 0.225, 0.43, 0, 360, 36).slice(0, -1))],
  1: [0.62, [[0.13, 0.73], [0.24, 0.77], [0.34, 0.88], [0.37, 1], [0.37, 0]]],
  2: [0.62, [...oval(0.31, 0.68, 0.215, 0.25, 172, -22, 18), [0.4, 0.42], [0.2, 0.25], [0.095, L], [0.55, L]]],
  3: [0.62, [...oval(0.3, 0.735, 0.195, 0.195, 160, -78, 16), [0.24, 0.53]], [[0.27, 0.53], ...oval(0.305, 0.3, 0.225, 0.23, 82, -165, 18)]],
  4: [0.62, [[0.45, 0], [0.45, 0.94], [0.41, 0.94], [0.06, 0.25], [0.59, 0.25]]],
  5: [0.62, [[0.51, H], [0.17, H], [0.115, 0.46], ...oval(0.3, 0.33, 0.225, 0.26, 138, -160, 20)]],
  6: [0.62, [...oval(0.325, 0.62, 0.23, 0.31, 40, 175, 14), ...oval(0.315, 0.32, 0.22, 0.25, 180, 540, 30)]],
  7: [0.62, [[0.07, H], [0.55, H], [0.36, 0.55], [0.24, 0]]],
  8: [0.62, shut(oval(0.31, 0.735, 0.185, 0.195, -90, 270, 26).slice(0, -1)), shut(oval(0.31, 0.3, 0.22, 0.23, 90, 450, 28).slice(0, -1))],
  9: [0.62, [...oval(0.295, 0.38, 0.23, 0.31, 220, 355, 14), ...oval(0.305, 0.68, 0.22, 0.25, 0, 360, 30)]],
  '(': [0.36, [[0.3, 1.12], ...oval(0.36, 0.45, 0.22, 0.6, 115, 245, 12), [0.3, -0.2]]],
  ')': [0.36, [[0.06, 1.12], ...oval(0, 0.45, 0.22, 0.6, 65, -65, 12), [0.06, -0.2]]],
  '-': [0.42, [[0.07, 0.42], [0.35, 0.42]]],
  ' ': [0.34],
};

/** Each letter's place along the line: [{ ch, x, w }], x its left edge, for a line `cap` high centred on 0. fit: the line's width. */
function line(text, cap, { fit = 0, track = 0.06 } = {}) {
  const w = [...text].map(ch => { if (!G[ch]) throw new Error(`letters: no "${ch}"`); return G[ch][0] * cap; });
  const sum = w.reduce((a, b) => a + b, 0), gap = fit ? (fit - sum) / Math.max(1, w.length - 1) : track * cap;
  let x = -(sum + gap * (w.length - 1)) / 2;
  return [...text].map((ch, i) => { const at = x; x += w[i] + gap; return { ch, x: at, w: w[i] }; });
}
const strokes = (ch) => G[ch].slice(1);

/** A straight line of text as strokes in mm, centred on (0, 0): [[[x, y], ...], ...]; a closed stroke has .closed set. */
export function textLines(text, cap, opts) {
  return line(text, cap, opts).flatMap(({ ch, x }) => strokes(ch).map(s => Object.assign(s.map(p => [x + p[0] * cap, (p[1] - 0.5) * cap]), { closed: s.closed })));
}
/** Text round a circle: its middle at clock angle deg, letters centred on radius r. inward: the tops point at the centre. */
export function arcLines(text, r, deg, cap, opts = {}) {
  const s = opts.inward ? -1 : 1;
  return line(text, cap, opts).flatMap(({ ch, x, w }) => {
    const a = (deg + s * (x + w / 2) / r / RAD) * RAD, c = Math.cos(a), q = Math.sin(a);
    return strokes(ch).map(k => Object.assign(k.map((p) => { const u = s * (p[0] * cap - w / 2), v = r + s * (p[1] - 0.5) * cap; return [u * c + v * q, -u * q + v * c]; }), { closed: k.closed }));
  });
}
/** Paint strokes on a canvas whose units are mm, +Y up (kit/type.js's mmCanvas). weight is the stroke's width in mm. */
export function paint(x, lines, weight, { round = false } = {}) {
  x.lineWidth = weight; x.lineJoin = round ? 'round' : 'miter'; x.miterLimit = 3; x.lineCap = round ? 'round' : 'butt';
  for (const l of lines) { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (l.closed) x.closePath(); x.stroke(); }
}

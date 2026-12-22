// Horage's block marks, drawn for this watch: every stroke is cut into small blocks. Proportions were read off the wordmark
// on calibre K3 (262 px wide on the maker's straight-on render) and the H off the shop's own page, then drawn here.
// Units are cap heights: x from the left of the first letter, y up from the baseline. The outlines run anticlockwise.
const B = 0.175, RAD = Math.PI / 180;              // a block's side
const ROW = [0.0875, 0.29, 0.5, 0.705, 0.9125];    // the middles of the five rows, from the bottom

const rect = (cx, cy, w = B, h = 0.168) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
/** A block of a ring about (cx, cy), from clock angle a0 to a1. */
const ring = (cx, cy, r0, r1, a0, a1) => {
  const p = (r, a) => [cx + r * Math.sin(a * RAD), cy + r * Math.cos(a * RAD)], m = (a0 + a1) / 2;
  return [p(r1, a1), p(r1, m), p(r1, a0), p(r0, a0), p(r0, m), p(r0, a1)];
};
/** Blocks along a slanting stroke from (x0, y0) up to (x1, y1), w wide measured level, their ends cut level at 0 and 1. */
function slant(x0, y0, x1, y1, n, w = 0.2, gap = 0.03) {
  const l = Math.hypot(x1 - x0, y1 - y0), out = [], sx = (x1 - x0) / (y1 - y0), lean = -(x1 - x0) / l * 0.62;
  for (let i = 0; i < n; i++) {
    // the cuts between blocks run square to the stroke, more or less: `lean` tips them
    const a = y0 + (y1 - y0) * (i / n) + gap / 2, b = y0 + (y1 - y0) * ((i + 1) / n) - gap / 2;
    const at = (y, s) => { let v = y + s * lean * w; if (y <= y0 + gap && y0 <= 0.001) v = 0; if (y >= y1 - gap && y1 >= 0.999) v = 1; return [x0 + (v - y0) * sx + s * w / 2, v]; };
    out.push([at(a, -1), at(a, 1), at(b, 1), at(b, -1)]);
  }
  return out;
}

const stem = (x) => ROW.map(y => rect(x, y));
const LETTERS = [
  // H
  [0, [...stem(0.0875), ...stem(0.7105), rect(0.3, 0.5, 0.163), rect(0.505, 0.5, 0.155)]],
  // O: thirteen blocks
  [0.965, Array.from({ length: 13 }, (_, i) => ring(0.53, 0.5, 0.345, 0.515, (i - 0.5) * 360 / 13 + 1.9, (i + 0.5) * 360 / 13 - 1.9))],
  // R
  [2.15, [...stem(0.0875), rect(0.29, ROW[4], 0.185), rect(0.283, ROW[2], 0.17), ...[[4, 50], [57, 86], [94, 123], [130, 176]].map(([a, b]) => ring(0.425, 0.706, 0.12, 0.292, a, b)),
    [[0.3, 0.385], [0.41, 0.265], [0.49, 0.33], [0.485, 0.385]], [[0.43, 0.24], [0.555, 0.12], [0.63, 0.205], [0.515, 0.315]], [[0.57, 0.1], [0.66, 0], [0.8, 0], [0.655, 0.18]]]],
  // A: six blocks up the left leg, a chip and four down the right, two in the bar
  [3.05, [...slant(0.11, 0, 0.52, 1, 6), [[0.56, 0.78], [0.655, 0.735], [0.61, 0.87], [0.58, 0.835]], ...slant(0.92, 0, 0.61, 0.71, 4).map(q => q),
    [[0.33, 0.19], [0.445, 0.19], [0.435, 0.35], [0.4, 0.35]], [[0.475, 0.19], [0.655, 0.19], [0.59, 0.35], [0.475, 0.35]]]],
  // G
  [4.03, [...[[32, 54], [12, 27], [-10, 10], [-38, -16], [-66, -44], [-94, -73], [-121, -101], [-144, -128], [-165, -151], [-191, -171], [-215, -197], [-242, -221]].map(([a, b]) => ring(0.505, 0.5, 0.335, 0.505, a, b)),
    rect(0.64, 0.443, 0.165), rect(0.855, 0.443, 0.165)]],
  // E
  [5.13, [...stem(0.0875), ...[0, 2, 4].flatMap(i => [rect(0.3, ROW[i], 0.165), rect(0.52 + (i === 2 ? -0.02 : 0), ROW[i], 0.175)])]],
];
/** The wordmark's width in cap heights. */
export const WIDTH = 5.74;

const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** Turn a block anticlockwise and round its corners by r. */
function tidy(p, r) {
  const q = area(p) < 0 ? p.slice().reverse() : p;
  if (!(r > 0)) return q;
  return q.flatMap((b, i) => {
    const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la * 0.35, lc * 0.35);
    const s = [0, 1].map(j => b[j] + (a[j] - b[j]) / la * k), e = [0, 1].map(j => b[j] + (c[j] - b[j]) / lc * k);
    return [0, 0.5, 1].map(t => [0, 1].map(j => (1 - t) ** 2 * s[j] + 2 * t * (1 - t) * b[j] + t * t * e[j]));
  });
}

/** HORAGE as outlines [[x, y], ...] in mm, `cap` high, centred on (0, 0). round: corner radius in cap heights. */
export function wordmark(cap, round = 0.025) {
  return LETTERS.flatMap(([x0, blocks]) => blocks.map(b => tidy(b, round).map(([x, y]) => [(x + x0 - WIDTH / 2) * cap, (y - 0.5) * cap])));
}
/** The H alone, `cap` high and 0.798 as wide, centred on (0, 0). */
export function emblem(cap, round = 0.025) {
  return LETTERS[0][1].map(b => tidy(b, round).map(([x, y]) => [(x - 0.399) * cap, (y - 0.5) * cap]));
}
/** The H's twelve blocks as rows and columns, for the rotor's mosaic: [column 0..3, row 0..4 from the top]. */
export const H_CELLS = [0, 1, 2, 3, 4].flatMap(r => [[0, r], [3, r]]).concat([[1, 2], [2, 2]]);
/** Fill outlines on a canvas whose units are mm, +Y up. */
export function fillShapes(x, shapes) {
  x.beginPath();
  for (const s of shapes) { s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }
  x.fill();
}

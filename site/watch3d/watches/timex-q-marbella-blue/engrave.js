// The etching on the back as one painter: wording, marks and globe, in millimetres about the disc's middle, x to the reader's right and
// y up with 12 up. Every figure below was read on the maker's picture 05 after its camera was fitted and the disc laid flat [R].
// The letters are letters.js's; the large TIMEX, the CE and the UKCA mark are drawn here. No three.js: any canvas-like context will do.
import { lay, paint } from './letters.js';
import { land, water, graticule } from './globe.js';

const DEG = Math.PI / 180;
export const ETCH = {
  globeR: 12.25, line: 0.1, limb: 0.12, bandTop: 1.76, bandLow: -1.83,
  // words on a circle, tops outward: text, radius of mid height, capital height, stroke as a share of it, from and to in degrees clockwise from 12
  ring: [
    ['WATCHMAKERS', 14.825, 1.15, 0.175, -53.45, 10.15], ['EST.', 14.825, 1.15, 0.175, 14.9, 31.7], ['1854', 14.825, 1.15, 0.175, 36.1, 53.8],
    ['STAINLESS', 14.85, 1.1, 0.115, 63, 96], ['STEEL', 14.85, 1.1, 0.115, 98.5, 117.3],
    ['WR', 14.88, 1.1, 0.115, -89.3, -79], ['50M', 14.88, 1.1, 0.115, -76.5, -64.2],
  ],
  // straight words: text, capital height, stroke, from x to x, y of mid height
  flat: [
    ['DESIGNED', 0.825, 0.12, -12.28, -6.41, 0.66], ['&', 0.825, 0.12, -6.02, -5.28, 0.66],
    ['ENGINEERED', 0.825, 0.12, -12.28, -4.82, -0.755], ['by', 0.87, 0.115, -4.38, -3.11, -0.735],
  ],
};

/** TIMEX as polygons in capital heights, corner by corner off the picture: upright strokes 0.18 wide, level ones 0.135.
 *  NOT letters.js's timex(): that one is 5.28 capitals long, this one 5.71 on the flattened picture. */
const TIMEX = { x: -2.59, y: -1.275, cap: 2.48, p: [
  [[0, 0.866], [0, 1], [1.015, 1], [1.015, 0.866], [0.596, 0.866], [0.596, 0], [0.416, 0], [0.416, 0.866]],
  [[1.348, 0], [1.348, 1], [1.525, 1], [1.525, 0]],
  [[1.963, 0], [2.118, 1], [2.304, 1], [2.568, 0.337], [2.835, 1], [3.007, 1], [3.172, 0], [3, 0], [2.891, 0.66], [2.619, 0], [2.513, 0], [2.234, 0.66], [2.135, 0]],
  [[3.588, 0], [3.588, 1], [4.42, 1], [4.42, 0.852], [3.76, 0.852], [3.76, 0.579], [4.333, 0.579], [4.333, 0.447], [3.76, 0.447], [3.76, 0.137], [4.42, 0.137], [4.42, 0]],
  [[4.73, 0], [5.102, 0.52], [4.766, 1], [4.996, 1], [5.222, 0.66], [5.447, 1], [5.674, 1], [5.338, 0.52], [5.714, 0], [5.491, 0], [5.222, 0.405], [4.952, 0]],
] };

const trace = (x, p, s = 1) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q[0] * s, q[1] * s) : x.moveTo(q[0] * s, q[1] * s))); };
const bend = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const KERN = { ST: -0.24, TA: -0.26, TE: -0.15 };      // [R] the thin words close up about a T; the bold ones do not
/** Glyphs of a word with the spacing that makes it `width` long: [[laid glyph, x of its middle], ...] about the word's middle. */
function word(text, cap, weight, width) {
  const g = [...text].map(ch => lay(ch, cap, { weight })), close = [...text].map((ch, i) => (weight < 0.15 && KERN[ch + text[i + 1]] || 0) * cap);
  const gap = (width - g.reduce((s, l, i) => s + l.width + close[i], 0)) / Math.max(1, g.length - 1);
  let at = -width / 2; return g.map((l, i) => { const m = at + l.width / 2; at += l.width + gap + close[i]; return [l, m]; });
}
const onRing = (x, r, deg, draw) => { x.save(); x.rotate(-deg * DEG); x.translate(0, r); draw(); x.restore(); };

/** Paints all of it in `on`; `off` is the ground's colour, for the lakes and the clear band. */
export function paintEtching(x, on, off) {
  const E = ETCH, R = E.globeR;
  x.save(); x.fillStyle = x.strokeStyle = on; x.lineJoin = 'round'; x.lineCap = 'butt';
  for (const c of land()) { trace(x, c.p, R); x.closePath(); x.fill(); }
  x.fillStyle = off; for (const c of water()) { trace(x, c.p, R); x.closePath(); x.fill(); }
  x.fillStyle = on; x.lineWidth = E.line; for (const l of graticule()) { trace(x, l, R); x.stroke(); }
  x.lineWidth = E.limb; trace(x, bend(0, 0, R, 0, 360, 360)); x.closePath(); x.stroke();
  x.fillStyle = off; trace(x, [[-R - 0.3, E.bandLow], [R + 0.3, E.bandLow], [R + 0.3, E.bandTop], [-R - 0.3, E.bandTop]]); x.closePath(); x.fill();
  x.fillStyle = on;
  for (const p of TIMEX.p) { trace(x, p.map(q => [TIMEX.x + q[0] * TIMEX.cap, TIMEX.y + q[1] * TIMEX.cap])); x.closePath(); x.fill(); }
  for (const [t, cap, w, a, b, y] of E.flat) for (const [l, m] of word(t, cap, w, b - a)) { x.save(); x.translate((a + b) / 2 + m, y); paint(x, l); x.restore(); }
  for (const [t, r, cap, w, a, b] of E.ring) for (const [l, m] of word(t, cap, w, (b - a) * DEG * r)) onRing(x, r, (a + b) / 2 + m / r / DEG, () => paint(x, l));
  // CE: two round letters of one radius; UKCA: two letters over two, squared
  x.lineCap = 'butt'; x.lineJoin = 'round'; x.lineWidth = 0.17;
  const round = bend(0.24, 0, 0.455, 85, 275);
  onRing(x, 15.15, -115, () => { trace(x, round); x.stroke(); });
  onRing(x, 15.15, -111.3, () => { trace(x, round); x.stroke(); trace(x, [[-0.2, 0], [0.19, 0]]); x.stroke(); });
  x.lineWidth = 0.125; const h = 0.2, w = 0.18;
  const small = (r, deg, list) => onRing(x, r, deg, () => { for (const p of list) { trace(x, p); x.stroke(); } });
  small(15.46, -107.4, [[[-w, h + 0.06], ...bend(-w + 0.14, -h + 0.14, 0.14, 180, 270, 6), ...bend(w - 0.14, -h + 0.14, 0.14, 270, 360, 6), [w, h + 0.06]]]);
  small(15.46, -105.2, [[[-w, -h - 0.06], [-w, h + 0.06]], [[w + 0.02, h + 0.05], [-w + 0.05, 0], [w + 0.04, -h - 0.05]]]);
  small(14.88, -107.4, [[[w + 0.06, h], ...bend(-w + 0.14, h - 0.14, 0.14, 90, 180, 6), ...bend(-w + 0.14, -h + 0.14, 0.14, 180, 270, 6), [w + 0.06, -h]]]);
  small(14.88, -105, [[[-w - 0.02, -h - 0.06], ...bend(-w + 0.12, h - 0.14, 0.14, 180, 90, 6), ...bend(w - 0.12, h - 0.14, 0.14, 90, 0, 6), [w + 0.02, -h - 0.06]], [[-w, -0.06], [w, -0.06]]]);
  x.restore();
}

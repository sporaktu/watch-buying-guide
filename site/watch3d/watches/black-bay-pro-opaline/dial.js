// The dials of the Black Bay Pro: the domed plate with its print, the applied markers of luminous ceramic, the date behind its
// sloped window, and the steel rehaut up to D.rehautZ. The opaline has black print and thin black surrounds round its markers; the
// matt black one has cream print, a yellow depth line and cream blocks with nothing round them. Paints: FACES in finish.js; markers:
// MARKS here. The print, the minute track and the date window are one drawing: on Tudor's two upright fronts every line of print
// falls in the same place to 0.02, and the ring, marks and blocks to 0.01.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. Positions of the print: the maker's front picture x 1.01, checked
// against two press photographs laid flat on the minute ring. Letter shapes: the maker's close-up, laid flat the same way.
// All lettering is this file's own drawing: no font is used.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, flatRing, merge, roundPoly, rng } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { D, dialTop } from './dims.js';
import { drawShield, shield } from './emblem.js';
import { FACES } from './finish.js';

const HALF = 14.6;                 // half-extent of the dial canvases, mm
const SIZE = 4096, SURF_SIZE = 2048;
const MAX_TRIANGLES = 60000, MAX_PAINT_MS = 2000;

// The markers. The maker's front picture is a drawing with heavier surrounds and smaller lume than the watch: it would give 1.06 and
// 0.83 for the round ones. Two press photographs (Monochrome 2025, pictures 3 and 7) and the maker's own close-up agree with
// each other to 0.03, and dims.js has theirs.
const MARKS = { opaline: {
  dotOuter: D.dotOuter, dotLume: D.dotLume,
  frame: D.triFrame,                                   // the surround seen from above
  triBase: D.triBase, triApex: D.triTip - 0.26, triHalf: D.triHalf,   // drawn with sharp corners; rounded, its point ends at D.triTip
  triTipR: 0.16, triBaseR: 0.12,                       // [R] its corner radii
  batonR0: D.batonR0, batonR1: D.batonR1, batonW: D.batonW, batonCorner: 0.1,      // [R]
}, black: {
  // NOT IN DIMS: [R] Beyond the Dial's picture 11, laid flat on its eight round markers (they fit to 0.01; the minute ring then reads
  // 13.80 and all is divided by 1.0033), and Tudor's front, which agrees to 0.03. The round blocks and the widths are those of the
  // opaline's ceramic without its surround; the long blocks lie 0.17 further out than the opaline's.
  dotOuter: 1.01, dotLume: 1.01,
  frame: 0,                                            // no surround
  triBase: 13.19, triApex: 9.4, triHalf: 1.524, triTipR: 0.166, triBaseR: 0.12,
  batonR0: 9.49, batonR1: 13.17, batonW: 1.285, batonCorner: 0.12,
} };
const DATE_LIP = 0.13;             // [E] upright edge between the foot of the window's slopes and the disc

// The surface's paints; the colours are the dial's own (FACES). Red is height, green roughness (full on the dial, so the plate keeps its own).
const SURFACE = { dial: 'rgb(120,250,0)', ink: 'rgb(165,205,0)', depth: 'rgb(165,205,0)', shade: null };

// ---------------------------------------------------------------------------------------------
// print

const trace = (x, pts) => { pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
/** A filled polygon; a third number on a point rounds that corner. */
const block = (x, pts) => { x.beginPath(); trace(x, roundPoly(pts, 0, 5)); x.fill(); };
/** Draw the same thing shifted round a small circle: it grows by e all round, and its corners round off as printed ink's do. */
function soft(x, e, draw) {
  for (let i = 0; i < 16; i++) { x.save(); x.translate(e * Math.cos(TAU * i / 16), e * Math.sin(TAU * i / 16)); draw(); x.restore(); }
}
/** A mark along a radius at clock angle `deg`, its inner end with corners of radius e. */
function radial(x, deg, r0, r1, w, e) {
  x.save(); x.rotate(-deg * TAU / 360);
  block(x, [[-w / 2, r0, e], [w / 2, r0, e], [w / 2, r1], [-w / 2, r1]]);
  x.restore();
}

/**
 * The grotesque capitals, as strokes `t` thick in a box `w` wide and `h` tall whose lower left corner is the origin.
 * a and b are the stroke's middle at the left and right edge, c and d at the foot and the top, m the box's middle.
 */
const SANS = {
  A: (x, { w, h, a, c, m }) => { x.moveTo(a * 0.9, -c); x.lineTo(m, h - c * 0.9); x.lineTo(w - a * 0.9, -c); x.moveTo(w * 0.24, h * 0.31); x.lineTo(w * 0.76, h * 0.31); },
  C: (x, { w, h, a, c }) => { const q = (w - a * 1.75) / (1 + Math.cos(0.68)); x.ellipse(a + q, h / 2, q, h / 2 - c, 0, 0.68, TAU - 0.68); },
  D: (x, { a, b, c, d, m }) => { x.moveTo(a, c); x.lineTo(m * 0.95, c); x.bezierCurveTo(b * 1.04, c, b * 1.04, d, m * 0.95, d); x.lineTo(a, d); x.closePath(); },
  E: (x, { w, h, a, c, d }) => { x.moveTo(w, c); x.lineTo(a, c); x.lineTo(a, d); x.lineTo(w * 0.985, d); x.moveTo(a, h * 0.52); x.lineTo(w * 0.94, h * 0.52); },
  F: (x, { w, h, a, d }) => { x.moveTo(a, 0); x.lineTo(a, d); x.lineTo(w, d); x.moveTo(a, h * 0.49); x.lineTo(w * 0.9, h * 0.49); },
  G: (x, { w, h, a, c, m }) => { x.ellipse(m, h / 2, m - a, h / 2 - c, 0, 0.72, TAU - 0.13); x.lineTo(w * 0.56, h * 0.45); },
  H: (x, { h, a, b }) => { x.moveTo(a, 0); x.lineTo(a, h); x.moveTo(b, 0); x.lineTo(b, h); x.moveTo(a, h * 0.53); x.lineTo(b, h * 0.53); },
  I: (x, { h, m }) => { x.moveTo(m, 0); x.lineTo(m, h); },
  L: (x, { w, h, a, c }) => { x.moveTo(a, h); x.lineTo(a, c); x.lineTo(w, c); },
  M: (x, { h, a, b, c, m }) => { x.moveTo(a, -c); x.lineTo(a, h - c * 0.7); x.lineTo(m, c * 0.7); x.lineTo(b, h - c * 0.7); x.lineTo(b, -c); },
  N: (x, { h, a, b, c }) => { x.moveTo(a, -c); x.lineTo(a, h - c * 0.7); x.lineTo(b, c * 0.7); x.lineTo(b, h + c); },
  O: (x, { h, a, c, m }) => { x.ellipse(m, h / 2, m - a, h / 2 - c, 0, 0, TAU); },
  R: (x, { w, h, a, b, d }) => {
    const y = h * 0.47, e = b - w * 0.05;
    x.moveTo(a, 0); x.lineTo(a, d); x.lineTo(w * 0.58, d); x.bezierCurveTo(e * 1.08, d, e * 1.08, y, w * 0.58, y); x.lineTo(a, y);
    x.moveTo(w * 0.5, y); x.lineTo(w * 0.58, y); x.lineTo(w - a * 1.1, -a);
  },
  S: (x, { h, a, b, c, d }) => {
    x.moveTo(b * 0.98, h * 0.7); x.bezierCurveTo(b * 0.95, d + h * 0.035, a * 1.5, d + h * 0.035, a * 1.5, h * 0.71);
    x.bezierCurveTo(a * 1.5, h * 0.5, b, h * 0.57, b, h * 0.27); x.bezierCurveTo(b, c - h * 0.045, a, c - h * 0.045, a, h * 0.31);
  },
  T: (x, { w, h, d, m }) => { x.moveTo(0, d); x.lineTo(w, d); x.moveTo(m, 0); x.lineTo(m, h); },
  V: (x, { w, h, a, c, m }) => { x.moveTo(a * 0.9, h + c); x.lineTo(m, c * 0.9); x.lineTo(w - a * 0.9, h + c); },
  W: (x, { w, h, a, c, m }) => { x.moveTo(a * 0.8, h + c); x.lineTo(w * 0.27, c * 0.7); x.lineTo(m, h - c * 0.7); x.lineTo(w * 0.73, c * 0.7); x.lineTo(w - a * 0.8, h + c); },
  Y: (x, { w, h, a, c, m }) => { x.moveTo(a * 0.9, h + c); x.lineTo(m, h * 0.45); x.lineTo(w - a * 0.9, h + c); x.moveTo(m, 0); x.lineTo(m, h * 0.46); },
};
const SHARP = new Set(['A', 'M', 'N', 'R', 'V', 'W', 'Y']);      // diagonals run past the box and are cut level at its edge
const INK_R = 0.034;                                             // [R] corner radius of the small print on the close-up
function capital(x, ch, w0, h0, t0) {
  const e = Math.min(INK_R, t0 * 0.3), w = w0 - 2 * e, h = h0 - 2 * e, t = t0 - 2 * e;
  soft(x, e, () => {
    x.translate(e, e);
    if (SHARP.has(ch)) { x.beginPath(); x.rect(-0.02 * h, 0, w + 0.04 * h, h); x.clip(); }
    x.lineWidth = t; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 6;
    x.beginPath();
    SANS[ch](x, { w, h, a: t / 2, b: w - t / 2, c: t / 2, d: h - t / 2, m: w / 2 });
    x.stroke();
  });
}
/** A line of capitals on a baseline; `at` holds each letter's left and right edge. */
function capitals(x, str, base, h, t, at) {
  [...str.replace(' ', '')].forEach((ch, i) => { x.save(); x.translate(at[i][0], base); capital(x, ch, at[i][1] - at[i][0], h, t); x.restore(); });
}
/** Capitals along the lower edge of the dial, read from inside: the word's middle at clock angle `deg`. */
function curved(x, str, r, deg, h, t, widths, gap) {
  let at = -(widths.reduce((s, v) => s + v, 0) + gap * (widths.length - 1)) / 2;
  [...str].forEach((ch, i) => {
    const a = deg - (at + widths[i] / 2) / r * 360 / TAU, p = polar(r, a);
    x.save(); x.translate(p[0], p[1]); x.rotate((180 - a) * TAU / 360); x.translate(-widths[i] / 2, -h / 2);
    capital(x, ch, widths[i], h, t); x.restore();
    at += widths[i] + gap;
  });
}

// TUDOR: slab serif, drawn as it lies on the flattened close-up (letters 1.01 tall there), corners rounded like the ink's.
const q = 0.05;
const SLAB = {
  T: x => block(x, [[0.185, 0, q], [0.78, 0, q], [0.78, 0.15, q], [0.615, 0.15, q], [0.615, 0.84, 0.03], [0.655, 0.84, 0.06], [0.795, 0.66, 0.06], [0.965, 0.66, 0.07],
    [0.965, 1.01, q], [0, 1.01, q], [0, 0.66, 0.07], [0.17, 0.66, 0.06], [0.31, 0.84, 0.06], [0.36, 0.84, 0.03], [0.36, 0.15, q], [0.185, 0.15, q]]),
  U: x => {
    block(x, [[0.125, 0.36], [0.385, 0.36], [0.385, 0.86, q], [0.495, 0.86, q], [0.495, 1.01, q], [0, 1.01, q], [0, 0.86, q], [0.125, 0.86, q]]);
    block(x, [[0.755, 0.36], [0.965, 0.36], [0.965, 0.86, q], [1.105, 0.86, q], [1.105, 1.01, q], [0.61, 1.01, q], [0.61, 0.86, q], [0.755, 0.86, q]]);
    x.beginPath(); x.moveTo(0.125, 0.37); x.ellipse(0.545, 0.37, 0.42, 0.385, 0, Math.PI, TAU);
    x.lineTo(0.755, 0.37); x.ellipse(0.57, 0.37, 0.185, 0.215, 0, TAU, Math.PI, true); x.closePath(); x.fill();
  },
  D: x => {
    block(x, [[0, 0, q], [0.385, 0], [0.385, 1.01], [0, 1.01, q], [0, 0.86, q], [0.12, 0.86, q], [0.12, 0.15, q], [0, 0.15, q]]);
    x.beginPath();
    x.moveTo(0.36, 1.01); x.lineTo(0.5, 1.01); x.bezierCurveTo(0.85, 1.01, 1.035, 0.79, 1.035, 0.505); x.bezierCurveTo(1.035, 0.22, 0.85, 0, 0.5, 0); x.lineTo(0.36, 0); x.closePath();
    x.moveTo(0.36, 0.85); x.lineTo(0.47, 0.85); x.bezierCurveTo(0.68, 0.85, 0.785, 0.71, 0.785, 0.505); x.bezierCurveTo(0.785, 0.3, 0.68, 0.16, 0.47, 0.16); x.lineTo(0.36, 0.16); x.closePath();
    x.fill('evenodd');
  },
  O: x => { x.beginPath(); x.ellipse(0.5575, 0.505, 0.5575, 0.545, 0, 0, TAU); x.moveTo(0.81, 0.505); x.ellipse(0.555, 0.505, 0.255, 0.365, 0, 0, TAU); x.fill('evenodd'); },
  R: x => {
    block(x, [[0, 0, q], [0.495, 0, q], [0.495, 0.15, q], [0.39, 0.15, q], [0.39, 1.01], [0, 1.01, q], [0, 0.86, q], [0.135, 0.86, q], [0.135, 0.15, q], [0, 0.15, q]]);
    x.beginPath();
    x.moveTo(0.36, 1.01); x.lineTo(0.66, 1.01); x.bezierCurveTo(0.89, 1.01, 1, 0.89, 1, 0.725); x.bezierCurveTo(1, 0.56, 0.89, 0.425, 0.66, 0.425); x.lineTo(0.36, 0.425); x.closePath();
    x.moveTo(0.36, 0.85); x.lineTo(0.62, 0.85); x.bezierCurveTo(0.71, 0.85, 0.755, 0.8, 0.755, 0.725); x.bezierCurveTo(0.755, 0.65, 0.71, 0.595, 0.62, 0.595); x.lineTo(0.36, 0.595); x.closePath();
    x.fill('evenodd');
    block(x, [[0.44, 0.46], [0.72, 0.46], [0.9, 0.15, 0.04], [1.045, 0.15, q], [1.045, 0, q], [0.77, 0, 0.09]]);       // the leg, ending in a slab
  },
};
const TUDOR = { base: 4.7, sx: 0.9755, sy: 0.96, left: [-2.785, -1.692, -0.454, 0.629, 1.766] };                     // [R]

// The shield is emblem.js's. Its top edge there is straight; the print's dips twice between three points, so the drawing is
// trimmed along that line here, and the border follows it. [R] place, height, lines.
const SHIELD = { y: 6.805, h: 1.67, narrow: 0.967, line: 0.165, dip: 0.11, bar: 0.625, barW: 0.185 };
function emblem(x) {
  const { y, h, narrow, line: t, dip, bar, barW } = SHIELD, a = 0.38 * h, top = y + h / 2;
  const edge = (drop) => {
    x.moveTo(-a, top - drop);
    x.quadraticCurveTo(-a / 2, top - drop - 2 * dip, 0, top - drop); x.quadraticCurveTo(a / 2, top - drop - 2 * dip, a, top - drop);
  };
  x.save(); x.scale(narrow, 1);
  x.beginPath(); edge(0); x.lineTo(a, y - h / 2 - 0.1); x.lineTo(-a, y - h / 2 - 0.1); x.closePath(); x.clip();
  x.beginPath(); trace(x, shield(h, 0, y, 24)); x.clip();
  drawShield(x, 0, y, h, t);
  x.lineWidth = 2 * t; x.lineJoin = 'round'; x.beginPath(); edge(0); x.stroke();
  x.fillRect(-a, top - bar - barW / 2, 2 * a, barW);
  x.fillRect(-barW / 2, top - bar, barW, bar - t);
  x.restore();
}

// The depth line: upright figures, smaller slanted units, and a colon of two small dots. 1 is the figures' height.
const DEPTH = { base: -5.12, h: 0.675, t: 0.122, slant: 0.21 };
const UPRIGHT = {
  0: (x, w, a) => {
    const m = w / 2, r = m - a, v = 0.5 - a, k = 0.6;
    x.moveTo(m - r, 0.5); x.bezierCurveTo(m - r, 0.5 + v * k, m - r * k, 1 - a, m, 1 - a); x.bezierCurveTo(m + r * k, 1 - a, m + r, 0.5 + v * k, m + r, 0.5);
    x.bezierCurveTo(m + r, 0.5 - v * k, m + r * k, a, m, a); x.bezierCurveTo(m - r * k, a, m - r, 0.5 - v * k, m - r, 0.5); x.closePath();
  },
  2: (x, w, a) => {
    x.moveTo(a * 1.25, 0.76); x.bezierCurveTo(a * 1.6, 0.84, w * 0.34, 1 - a, w * 0.51, 1 - a); x.bezierCurveTo(w * 0.72, 1 - a, w - a, 0.82, w - a, 0.7);
    x.bezierCurveTo(w - a, 0.59, w * 0.8, 0.52, w * 0.66, 0.41); x.lineTo(a * 1.15, a); x.lineTo(w - a, a);
  },
  6: (x, w, a) => {
    const v = 0.335 - a;
    x.moveTo(w - a * 1.35, 0.78); x.bezierCurveTo(w * 0.8, 0.86, w * 0.68, 1 - a, w * 0.53, 1 - a); x.bezierCurveTo(w * 0.26, 1 - a, a, 0.72, a, 0.335);
    x.moveTo(w - a, 0.335); x.ellipse(w / 2, 0.335, w / 2 - a, v, 0, 0, TAU);
  },
  m: (x, w, a) => {
    const top = 0.73 - a, s0 = a, gap = (w - 2 * a - DEPTH.slant * (top - a)) / 2;
    x.transform(1, 0, DEPTH.slant, 1, -DEPTH.slant * a, 0);
    x.moveTo(s0, a); x.lineTo(s0, top);
    for (const s of [s0, s0 + gap]) { x.moveTo(s, 0.42); x.bezierCurveTo(s, 0.55, s + gap * 0.32, top, s + gap * 0.6, top); x.bezierCurveTo(s + gap * 0.84, top, s + gap, top - 0.07, s + gap, 0.47); x.lineTo(s + gap, a); }
  },
  f: (x, w, a) => {                                        // f and t share the bar
    x.transform(1, 0, DEPTH.slant, 1, -DEPTH.slant * a, 0);
    const f = 0.075, t = 0.475, bar = 0.625;
    x.moveTo(f, a); x.lineTo(f, 0.74); x.bezierCurveTo(f, 0.93, f + 0.09, 1 - a, f + 0.225, 1 - a);
    x.moveTo(t + 0.02, 0.86); x.lineTo(t, 0.22); x.bezierCurveTo(t, 0.11, t + 0.05, a, t + 0.16, a);
    x.moveTo(-0.055, bar); x.lineTo(w - a - 0.14, bar);
  },
};
const DEPTH_AT = [['2', -2.68, -2.154], ['0', -2.091, -1.564], ['0', -1.507, -0.975], ['m', -0.932, -0.198], ['6', 0.15, 0.671], ['6', 0.729, 1.256], ['0', 1.314, 1.835], ['f', 2.033, 2.55]];   // [R]
function depthLine(x) {
  const { base, h, t } = DEPTH;
  for (const [ch, l, r] of DEPTH_AT) {
    x.save(); x.translate(l, base); x.scale(h, h);
    x.lineCap = x.lineJoin = 'round'; x.beginPath(); UPRIGHT[ch](x, (r - l) / h, t / h / 2); x.lineWidth = t / h; x.stroke(); x.restore();
  }
  for (const y of [0.09, 0.575]) { x.beginPath(); x.arc(0.032, base + y * h, 0.054, 0, TAU); x.fill(); }
}

// [R] left and right edges of the letters
const GENEVE = [[-1.91, -1.242], [-1.164, -0.622], [-0.544, 0.037], [0.134, 0.671], [0.71, 1.334], [1.373, 1.91]];
const CHRONOMETER = [[-3.6, -2.994], [-2.916, -2.345], [-2.257, -1.661], [-1.622, -0.948], [-0.894, -0.318], [-0.254, 0.42], [0.474, 1.148], [1.231, 1.758], [1.802, 2.354], [2.388, 2.916], [2.989, 3.58]];
const CERTIFIED = [[-5.06, -4.379], [-4.315, -3.821], [-3.752, -3.262], [-3.179, -3.037], [-2.963, -2.346], [-2.263, -2.121], [-2.072, -1.45], [-1.411, -0.96], [-0.901, -0.455], [-0.495, 0.103],
  [0.363, 0.975], [1.044, 1.573], [1.651, 2.249], [2.254, 2.802], [2.856, 2.998], [3.096, 3.586], [3.659, 3.797], [3.899, 4.424], [4.497, 5.08]];
const SWISS = { r: 14.11, deg: 184.88, h: 0.43, t: 0.082, w: [0.38, 0.6, 0.082, 0.36, 0.38], gap: 0.052 };
const MADE = { r: 14.11, deg: 174.84, h: 0.43, t: 0.082, w: [0.45, 0.49, 0.42, 0.38], gap: 0.07 };
const word = (x, str, o) => curved(x, str, o.r, o.deg, o.h, o.t, o.w, o.gap);

/** Outlines of the ten markers seen from above, for the soft dark they leave on the dial. */
function markerShapes(MARK) {
  const list = [];
  for (const h of DOTS) { const p = polar(D.dotR, h * 30); list.push(Array.from({ length: 48 }, (_, i) => [p[0] + MARK.dotOuter * Math.cos(TAU * i / 48), p[1] + MARK.dotOuter * Math.sin(TAU * i / 48)])); }
  return list.concat([roundPoly(triangle(MARK), 0.1), ...batons(MARK).map(b => roundPoly(b, 0.1))]);
}
const DOTS = [1, 2, 4, 5, 7, 8, 10, 11];
const triangle = MARK => [[-MARK.triHalf, MARK.triBase, MARK.triBaseR], [0, MARK.triApex, MARK.triTipR], [MARK.triHalf, MARK.triBase, MARK.triBaseR]];
const batons = MARK => [Math.PI, -Math.PI / 2].map((a) => {
  const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), w = MARK.batonW / 2, at = (r, k) => [r * c - k * s, r * s + k * c, MARK.batonCorner];
  return [at(MARK.batonR0, -w), at(MARK.batonR1, -w), at(MARK.batonR1, w), at(MARK.batonR0, w)];
});

function lettering(x, pal) {
  x.strokeStyle = x.fillStyle = pal.ink;
  emblem(x);
  [...'TUDOR'].forEach((ch, i) => { x.save(); x.translate(TUDOR.left[i], TUDOR.base); x.scale(TUDOR.sx, TUDOR.sy); SLAB[ch](x); x.restore(); });
  // [R] baselines, cap heights and strokes, the strokes a touch heavier than read so that they hold at page size.
  capitals(x, 'GENEVE', 3.78, 0.715, 0.138, GENEVE);
  x.strokeStyle = x.fillStyle = pal.depth;
  depthLine(x);
  x.strokeStyle = x.fillStyle = pal.ink;
  capitals(x, 'CHRONOMETER', -6.09, 0.6, 0.13, CHRONOMETER);
  capitals(x, 'OFFICIALLY CERTIFIED', -7.09, 0.605, 0.13, CERTIFIED);
  word(x, 'SWISS', SWISS); word(x, 'MADE', MADE);
}
const PRINT = { x0: -5.3, x1: 5.3, y0: -14.5, y1: 7.8 };         // the lettering lies inside this
/** The lettering drawn aside, taken in by e all round and laid on: what is left where it covers itself shifted every way by e. */
function thinned(x, k, e, draw) {
  const W = Math.ceil((PRINT.x1 - PRINT.x0) * k), H = Math.ceil((PRINT.y1 - PRINT.y0) * k);
  const [a, b] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); });
  a.setTransform(k, 0, 0, -k, -PRINT.x0 * k, PRINT.y1 * k); draw(a);
  b.drawImage(a.canvas, 0, 0);
  b.globalCompositeOperation = 'destination-in';
  for (let i = 0; i < 12; i++) b.drawImage(a.canvas, e * k * Math.cos(TAU * i / 12), e * k * Math.sin(TAU * i / 12));
  x.save(); x.scale(1, -1); x.drawImage(b.canvas, PRINT.x0, -PRINT.y1, W / k, H / k); x.restore();
  a.canvas.width = b.canvas.width = 0;                            // the memory at once: phones have little
}

/** Paint the dial over its grain. `pal` supplies the paints, so one drawing gives the colour texture and the surface texture. */
function paintDial(x, k, pal, MARK, thin) {
  if (pal.shade) {                 // light that the markers keep off the dial close beside them
    x.save(); x.fillStyle = pal.dial; x.shadowColor = pal.shade; x.shadowBlur = 0.42 * k;
    for (const s of markerShapes(MARK)) { x.beginPath(); trace(x, s); x.fill(); }
    x.restore();
  }
  x.strokeStyle = x.fillStyle = pal.ink;
  x.lineWidth = D.trackW; x.beginPath(); x.arc(0, 0, D.trackR, 0, TAU); x.stroke();
  for (let i = 0; i < 60; i++) {
    if (i % 15 === 0) radial(x, i * 6, D.shortBlockR0, D.trackR, D.hourW, 0.03);
    else if (i % 5 === 0) radial(x, i * 6, D.hourR0, D.trackR, D.hourW, 0.03);
    else radial(x, i * 6, [1, 59, 14, 16].includes(i) ? D.shortTickR0 : D.tickR0, D.trackR, D.tickW, 0.045);
  }
  if (thin) thinned(x, k, thin, c => lettering(c, pal)); else lettering(x, pal);
}

/** A canvas in millimetres drawn in software: a canvas this large on the graphics card can come out blank. */
function softCanvas(w, h, half) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = w / (2 * half);
  return { c, x, k, mm: () => x.setTransform(k, 0, 0, -k, w / 2, h / 2) };
}
function canvasTexture(canvas, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/**
 * The plate's grain, laid over the whole canvas as a repeated tile: soft unevenness about 0.03 mm across and a few bright
 * points. amp [red, green, blue] is its strength in steps of 255, `spark` how much a bright point adds, dot its size in pixels.
 */
function grain(cv, paint, amp, spark, dot) {
  const n = 512, t = document.createElement('canvas'); t.width = t.height = n;
  const x = t.getContext('2d', { willReadFrequently: true }), r = rng(794704);
  x.fillStyle = paint; x.fillRect(0, 0, n, n);
  const img = x.getImageData(0, 0, n, n), d = img.data, cells = Math.round(n / dot), v = Float32Array.from({ length: cells * cells }, () => r() + r() - 1);
  const at = (i, j) => v[((j + cells) % cells) * cells + ((i + cells) % cells)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i * cells / n, w = j * cells / n, a = Math.floor(u), b = Math.floor(w), fu = u - a, fw = w - b;
    const s = (at(a, b) * (1 - fu) + at(a + 1, b) * fu) * (1 - fw) + (at(a, b + 1) * (1 - fu) + at(a + 1, b + 1) * fu) * fw;
    const lit = s > 0.62 ? spark * (s - 0.62) / 0.38 : 0, k = (j * n + i) * 4;
    for (let c = 0; c < 3; c++) d[k + c] += s * amp[c] + lit;
  }
  x.putImageData(img, 0, 0);
  cv.x.setTransform(1, 0, 0, 1, 0, 0);
  cv.x.fillStyle = cv.x.createPattern(t, 'repeat') || paint;
  cv.x.fillRect(0, 0, cv.c.width, cv.c.height);
}

// ---------------------------------------------------------------------------------------------
// geometry

const uvOf = (px, py) => [0.5 + px / (2 * HALF), 0.5 + py / (2 * HALF)];
function geo(P, N, U, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** The domed plate, pierced for the date: strips that run from the window's edge out to the dial's edge. */
function plateGeo() {
  const w = D.dateFrameW / 2, h = D.dateFrameH / 2, cx = D.dateX, n = 300, rows = 16, angles = [];
  for (let i = 0; i < n; i++) angles.push(TAU * i / n);
  for (const c of [Math.atan2(h, w), Math.atan2(h, -w), Math.atan2(-h, -w) + TAU, Math.atan2(-h, w) + TAU]) {   // a strip's edge at each corner
    let best = 0;
    angles.forEach((a, i) => { if (Math.abs(a - c) < Math.abs(angles[best] - c)) best = i; });
    angles[best] = c;
  }
  const P = [], N = [], U = [], idx = [], k = 2 * D.dialDome / (D.dialR * D.dialR);
  for (let i = 0; i <= n; i++) {
    const a = angles[i % n], c = Math.cos(a), s = Math.sin(a);
    const near = Math.min(w / Math.max(1e-9, Math.abs(c)), h / Math.max(1e-9, Math.abs(s)));
    const far = -cx * c + Math.sqrt(cx * cx * c * c - cx * cx + D.dialR * D.dialR);
    for (let j = 0; j <= rows; j++) {
      const l = near + (far - near) * j / rows, x = cx + l * c, y = l * s, m = Math.hypot(k * x, k * y, 1);
      P.push(x, y, dialTop(Math.hypot(x, y))); N.push(k * x / m, k * y / m, 1 / m); U.push(...uvOf(x, y));
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  return geo(P, N, U, idx);
}

/** The date window: its four slopes with mitred corners, in the dial's own paint, and the short upright edge at their foot. */
function dateFrame(zDisc) {
  const div = 12, mid = zDisc + DATE_LIP, corner = (w, h, i) => [[-w, -h], [w, -h], [w, h], [-w, h]][i % 4];
  const strip = (out, o0, o1, i0, i1, zo, zi) => {
    const { P, N, U, idx } = out, start = P.length / 3;
    const e = [o1[0] - o0[0], o1[1] - o0[1]], l = Math.hypot(...e), nx = -e[1] / l, ny = e[0] / l;     // into the opening
    const run = (i0[0] - o0[0]) * nx + (i0[1] - o0[1]) * ny;
    for (let k = 0; k <= div; k++) {
      const t = k / div, a = [o0[0] + e[0] * t, o0[1] + e[1] * t], b = [i0[0] + (i1[0] - i0[0]) * t, i0[1] + (i1[1] - i0[1]) * t];
      const za = zo(a), fall = za - zi, m = Math.hypot(fall, run) || 1;
      for (const [p, z] of [[a, za], [b, zi]]) { P.push(D.dateX + p[0], p[1], z); N.push(nx * fall / m, ny * fall / m, run / m); U.push(...uvOf(D.dateX + p[0], p[1])); }
      if (k < div) { const v = start + k * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    }
  };
  const w = D.dateFrameW / 2, h = D.dateFrameH / 2, a = D.dateW / 2, b = D.dateH / 2, none = () => ({ P: [], N: [], U: [], idx: [] }), slopes = none(), lip = none();
  for (let i = 0; i < 4; i++) {
    strip(slopes, corner(w, h, i), corner(w, h, i + 1), corner(a, b, i), corner(a, b, i + 1), p => dialTop(Math.hypot(D.dateX + p[0], p[1])), mid);
    strip(lip, corner(a, b, i), corner(a, b, i + 1), corner(a, b, i), corner(a, b, i + 1), () => mid, zDisc - 0.02);
  }
  return [slopes, lip].map(o => geo(o.P, o.N, o.U, o.idx));
}

/**
 * Outlines as functions of the inset d: a list of [x, y, nx, ny] with the outward normal, always the same count, so
 * a rounded profile can be swept round them and flat sides stay truly flat.
 */
const roundOutline = (cx, cy, r, n = 72) => d => Array.from({ length: n }, (_, i) => {
  const c = Math.cos(TAU * i / n), s = Math.sin(TAU * i / n);
  return [cx + (r - d) * c, cy + (r - d) * s, c, s];
});
const cornerOutline = (pts, steps = 6) => d => {       // pts anticlockwise, each [x, y, corner radius]
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const lu = Math.hypot(p[0] - a[0], p[1] - a[1]), lv = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n0 = [(p[1] - a[1]) / lu, -(p[0] - a[0]) / lu], n1 = [(b[1] - p[1]) / lv, -(b[0] - p[0]) / lv];
    const rr = Math.max(0.012, p[2] - d), k = (d + rr) / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    const cx = p[0] - (n0[0] + n1[0]) * k, cy = p[1] - (n0[1] + n1[1]) * k;
    const a0 = Math.atan2(n0[1], n0[0]); let da = Math.atan2(n1[1], n1[0]) - a0; if (da < 0) da += TAU;
    for (let s = 0; s <= steps; s++) { const v = a0 + da * s / steps, c = Math.cos(v), t = Math.sin(v); out.push([cx + rr * c, cy + rr * t, c, t]); }
  }
  return out;
};
/** Sweep a profile of [inset, height, outward share, upward share of the normal] round an outline; `cap` closes the middle. */
function sweep(outline, profile, zAt, cap = false) {
  const P = [], N = [], U = [], idx = [], n = outline(0).length;
  for (const [d, z, no, nz] of profile) {
    const m = Math.hypot(no, nz);
    for (const [x, y, nx, ny] of outline(d)) { P.push(x, y, z + zAt); N.push(nx * no / m, ny * no / m, nz / m); U.push(x, y); }
  }
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n;
    idx.push(a, b, b + n, a, b + n, a + n);
  }
  if (cap !== false) {
    const base = (profile.length - 1) * n, c = P.length / 3; let sx = 0, sy = 0;
    for (let j = 0; j < n; j++) { sx += P[(base + j) * 3] / n; sy += P[(base + j) * 3 + 1] / n; }
    P.push(sx, sy, cap + zAt); N.push(0, 0, 1); U.push(sx, sy);
    for (let j = 0; j < n; j++) idx.push(base + j, base + (j + 1) % n, c);
  }
  return geo(P, N, U, idx);
}

/** The ceramic, a flat top with a tiny rounded edge, and the black surrounds as high as it, where the dial has them; without them its walls go down into the plate. */
function markers(MARK) {
  const black = [], lume = [], H = D.markerRise, E = 0.03;
  const quarter = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(Math.PI / 2 * i / n));
  const add = (outline, f, z) => {
    if (f) black.push(sweep(outline, [[0, -0.2, 1, 0], [0, H - E, 1, 0],
      ...quarter(4, a => [E - E * Math.cos(a), H - E + E * Math.sin(a), Math.cos(a), Math.sin(a)]).slice(1),
      ...quarter(2, a => [f - 0.012 + 0.012 * Math.sin(a), H - 0.012 + 0.012 * Math.cos(a), -Math.sin(a), Math.cos(a)]), [f, H - 0.08, -1, 0]], z));
    const R = 0.035;               // the ceramic's edge
    lume.push(sweep(outline, [[f, f ? H - 0.1 : -0.2, 1, 0], ...quarter(4, a => [f + R - R * Math.cos(a), H - R + R * Math.sin(a), Math.cos(a), Math.sin(a)])], z, H));
  };
  for (const h of DOTS) { const p = polar(D.dotR, h * 30); add(roundOutline(p[0], p[1], MARK.dotOuter), MARK.dotOuter - MARK.dotLume, dialTop(D.dotR)); }
  add(cornerOutline(triangle(MARK)), MARK.frame, dialTop(11.2));
  for (const b of batons(MARK)) add(cornerOutline(b), MARK.frame, dialTop(11.2));
  return { black: black.length ? merge(black) : null, lume: merge(lume) };
}

// ---------------------------------------------------------------------------------------------
// the date: a plain light grotesque as strokes (this file's own); 1 is the height between the strokes' middles

const W = 0.594;
const six = (x) => {
  x.moveTo(W * 0.97, 0.76); x.bezierCurveTo(W * 0.9, 0.93, W * 0.72, 1, W * 0.53, 1); x.bezierCurveTo(W * 0.14, 1, 0, 0.72, 0, 0.42);
  x.bezierCurveTo(0, 0.12, W * 0.16, 0, W * 0.5, 0); x.bezierCurveTo(W * 0.8, 0, W, 0.13, W, 0.325); x.bezierCurveTo(W, 0.5, W * 0.8, 0.635, W * 0.52, 0.635); x.bezierCurveTo(W * 0.24, 0.635, W * 0.02, 0.5, 0, 0.34);
};
const FIG = {
  0: x => { x.moveTo(0, 0.5); x.bezierCurveTo(0, 0.86, W * 0.16, 1, W / 2, 1); x.bezierCurveTo(W * 0.84, 1, W, 0.86, W, 0.5); x.bezierCurveTo(W, 0.14, W * 0.84, 0, W / 2, 0); x.bezierCurveTo(W * 0.16, 0, 0, 0.14, 0, 0.5); x.closePath(); },
  1: x => { x.moveTo(0, 0.73); x.lineTo(0.1, 0.73); x.bezierCurveTo(0.22, 0.75, 0.28, 0.84, 0.29, 1.067); x.lineTo(0.29, -0.067); },
  2: x => { x.moveTo(0.02, 0.655); x.bezierCurveTo(0.02, 0.87, W * 0.24, 1, W * 0.5, 1); x.bezierCurveTo(W * 0.8, 1, W, 0.88, W, 0.68); x.bezierCurveTo(W, 0.3, 0.02, 0.4, 0, 0); x.lineTo(W + 0.03, 0); },
  3: x => { x.moveTo(0.03, 0.72); x.bezierCurveTo(0.03, 0.9, W * 0.25, 1, W * 0.49, 1); x.bezierCurveTo(W * 0.77, 1, W * 0.93, 0.89, W * 0.93, 0.75); x.bezierCurveTo(W * 0.93, 0.61, W * 0.77, 0.535, W * 0.4, 0.535);
    x.moveTo(W * 0.4, 0.535); x.bezierCurveTo(W * 0.8, 0.535, W, 0.43, W, 0.27); x.bezierCurveTo(W, 0.1, W * 0.8, 0, W * 0.49, 0); x.bezierCurveTo(W * 0.2, 0, 0, 0.11, 0, 0.31); },
  4: x => { x.miterLimit = 2.2; x.moveTo(0.46, -0.067); x.lineTo(0.46, 1); x.lineTo(0, 0.31); x.lineTo(0.62, 0.31); },
  5: x => { x.moveTo(W * 0.93, 1); x.lineTo(0.12, 1); x.lineTo(0.045, 0.5); x.bezierCurveTo(W * 0.24, 0.62, W * 0.4, 0.645, W * 0.54, 0.645); x.bezierCurveTo(W * 0.82, 0.645, W, 0.51, W, 0.325); x.bezierCurveTo(W, 0.12, W * 0.82, 0, W * 0.49, 0); x.bezierCurveTo(W * 0.2, 0, 0.02, 0.09, 0, 0.27); },
  6: six,
  7: x => { x.moveTo(0, 1); x.lineTo(W, 1); x.lineTo(W, 0.96); x.bezierCurveTo(W * 0.56, 0.66, W * 0.36, 0.3, W * 0.31, -0.067); },
  8: x => { x.ellipse(W / 2, 0.762, W * 0.435, 0.238, 0, 0, TAU); x.moveTo(W, 0.262); x.ellipse(W / 2, 0.262, W / 2, 0.262, 0, 0, TAU); },
  9: x => { x.translate(W, 1); x.rotate(Math.PI); six(x); },
};
const FIG_W = { 1: 0.29, 4: 0.62 };
const DATE = { stroke: 0.195, gap: 0.273 };                    // [R] off the flattened close-up; height is D.dateDigitH over the strokes
const DATE_H = D.dateDigitH - DATE.stroke;
const figWidths = day => [...String(day)].map(f => FIG_W[f] ?? W);
const dateWidth = (day) => { const w = figWidths(day); return (w.reduce((s, v) => s + v, 0) + DATE.gap * (w.length - 1)) * DATE_H + DATE.stroke; };

function dateDisc(aniso, z, F, face) {
  const pad = 0.21, w = D.dateW + 2 * pad, h = D.dateH + 2 * pad, { c, x, mm } = softCanvas(768, Math.round(768 * h / w), w / 2), map = canvasTexture(c, aniso);
  const draw = (day) => {
    mm();
    x.fillStyle = face.paper; x.fillRect(-w / 2, -h / 2, w, h);
    const shade = (x0, y0, x1, y1, a) => {        // the window's shadow along the opening's edges
      const g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(26,30,38,${a})`); g.addColorStop(1, 'rgba(26,30,38,0)');
      x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h);
    };
    shade(0, D.dateH / 2, 0, D.dateH / 2 - 0.2, 0.42);
    shade(D.dateW / 2, 0, D.dateW / 2 - 0.16, 0, 0.3);
    shade(-D.dateW / 2, 0, -D.dateW / 2 + 0.1, 0, 0.16);
    const widths = figWidths(day);
    x.save();
    x.translate(-(dateWidth(day) - DATE.stroke) / 2, -DATE_H / 2); x.scale(DATE_H, DATE_H);
    x.strokeStyle = face.figures; x.lineWidth = DATE.stroke / DATE_H; x.lineCap = 'butt'; x.lineJoin = 'miter';
    [...String(day)].forEach((f, i) => { x.save(); x.beginPath(); FIG[f](x); x.stroke(); x.restore(); x.translate(widths[i] + DATE.gap, 0); });
    x.restore();
    map.needsUpdate = true;
  };
  const mat = F[face.disc].clone(); mat.map = map;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.name = 'date disc'; mesh.receiveShadow = true;
  mesh.position.set(D.dateX, 0, z);
  return { mesh, draw };
}

// ---------------------------------------------------------------------------------------------

/**
 * The rehaut: a steel cone, fine satin-polished. A STATED TRICK: the room it mirrors knows nothing of the dial, so what the
 * real ring mirrors of it is painted on: the dial's edge low down with SWISS MADE upside down, the minute ring at
 * mid-height, the marks above it, fainter and softer the higher they stand. Heights are those of a mirror this steep seen
 * from in front: a point at radius r on the dial shows (D.dialR - r) / 0.68 above its foot.
 */
const MIRROR = 0.68;
function rehautMesh(F, aniso, { tones, marks }) {
  const foot = dialTop(D.dialR), H = D.rehautZ - foot, wide = 4096, tall = 160, { c, x } = softCanvas(wide, tall, 1);
  const g = x.createLinearGradient(0, tall, 0, 0);        // the canvas's lower edge is the ring's foot
  for (const [at, tone] of tones) g.addColorStop(at, tone);
  x.fillStyle = g; x.fillRect(0, 0, wide, tall);
  const kx = wide / (TAU * (D.dialR + D.rehautR) / 2), ky = tall / H, up = r => tall - (D.dialR - r) / MIRROR * ky, ux = deg => (((90 - deg) / 360 + 1) % 1) * wide;
  x.fillStyle = `rgba(${marks},0.26)`; x.fillRect(0, up(D.trackR) - 2.5, wide, 5);
  for (let i = 0; i < 60; i++) {
    const w = (i % 5 ? D.tickW + 0.05 : D.hourW + 0.03) * kx, y0 = up(D.trackR), y1 = Math.max(4, up(i % 15 ? D.tickR0 : D.shortBlockR0));
    for (let k = 0; k < 9; k++) {        // nine sizes laid over each other, for a soft edge
      x.fillStyle = `rgba(${marks},${0.042 - 0.003 * k})`;
      for (const v of [ux(i * 6), ux(i * 6) - wide]) x.fillRect(v - w / 2 - k, Math.max(2, y1 - 2 * k + 6), w + 2 * k, y0 - Math.max(2, y1 - 2 * k + 6));
    }
  }
  x.fillStyle = x.strokeStyle = `rgba(${marks},0.042)`;       // SWISS MADE; sixteen overlapping strokes make each letter
  for (const [str, o] of [['SWISS', SWISS], ['MADE', MADE]]) {
    const s = 14.4 / o.r; let at = -(o.w.reduce((a, v) => a + v, 0) + o.gap * (o.w.length - 1)) / 2;
    [...str].forEach((ch, i) => {
      x.save(); x.translate(ux(o.deg) + at * s * kx, up(o.r - o.h / 2)); x.scale(s * kx, -ky / MIRROR); x.translate(0, -o.h); x.scale(1, -1); x.translate(0, -o.h);
      capital(x, ch, o.w[i], o.h, o.t); x.restore();
      at += o.w[i] + o.gap;
    });
  }
  const r0 = D.dialR - D.rehautFoot, slope = H / (D.rehautR - D.dialR), rows = 6, n = 360;
  const r = i => r0 + (D.rehautR - r0) * i / (rows - 1);
  const ring = gridGeo(rows, n, (i, j, o) => {
    const a = TAU * j / n;
    o[0] = r(i) * Math.cos(a); o[1] = r(i) * Math.sin(a); o[2] = foot + (r(i) - D.dialR) * slope;
  }, (i, j, o) => { o[0] = j / n; o[1] = Math.max(0, (r(i) - D.dialR) / (D.rehautR - D.dialR)); }, { closedJ: true });
  // F.steel, because it keeps a floor of light where the display case is dark; rougher than polished, but under the 0.2 at
  // which that floor goes. Not all metal: a white dial lights this ring from below, whatever the room does.
  const mat = F.steel.clone();
  mat.name = 'rehaut'; mat.map = canvasTexture(c, aniso); mat.roughness = 0.17; mat.metalness = 0.72;
  const mesh = new THREE.Mesh(ring, mat);
  mesh.name = 'rehaut'; mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------------------------

export async function buildDial({ M, F, renderer, report, model }) {
  const kind = model ? model.dial : 'opaline', face = FACES[kind], MARK = MARKS[kind];
  const group = new THREE.Group(), warn = text => report.warnings.push(`dial: ${text}`);
  group.name = 'dial';
  const aniso = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();

  const t0 = performance.now(), colK = SIZE / (2 * HALF);
  let t1 = t0, t2 = t0;
  const [colC, srfC] = await kept('black-bay-pro-opaline', 'dial', kind, () => {
    const col = softCanvas(SIZE, SIZE, HALF);
    grain(col, face.paint.dial, face.grain.amp, face.grain.spark, 3);
    col.mm(); paintDial(col.x, col.k, face.paint, MARK, face.thin);
    t1 = performance.now();
    const srf = softCanvas(SURF_SIZE, SURF_SIZE, HALF);
    grain(srf, SURFACE.dial, [60, 5, 0], 0, 2);
    srf.mm(); paintDial(srf.x, srf.k, SURFACE, MARK, face.thin);
    t2 = performance.now();
    return [col.c, srf.c];
  });
  if (t1 === t0) t1 = t2 = performance.now();
  // has the print reached the canvas? the T's stem and the block at 4 against the plain dial
  const colX = colC.getContext('2d', { willReadFrequently: true });
  const at = (px, py) => colX.getImageData(Math.round(SIZE / 2 + px * colK), Math.round(SIZE / 2 - py * colK), 1, 1).data[0];
  const b4 = polar(13.2, 120), probe = { stem: at(TUDOR.left[0] + 0.48, 5.1), block: at(b4[0], b4[1]), plain: at(0, 2.5) };
  if (Math.min(Math.abs(probe.stem - probe.plain), Math.abs(probe.block - probe.plain)) < 130) warn(`the print did not reach the canvas (${JSON.stringify(probe)})`);
  if (t1 - t0 > MAX_PAINT_MS || t2 - t1 > MAX_PAINT_MS) warn(`painting took ${Math.round(t1 - t0)} and ${Math.round(t2 - t1)} ms, over 2 s for a canvas`);

  const surf = canvasTexture(srfC, aniso, false), plate = F[face.plate].clone();
  plate.map = canvasTexture(colC, aniso); plate.roughnessMap = plate.bumpMap = surf; plate.bumpScale = 0.5;
  const zDate = dialTop(D.dateX) - D.dateSink, [slopes, lip] = dateFrame(zDate);
  const add = (name, geometry, material, cast = false) => {
    const m = new THREE.Mesh(geometry, material);
    m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m);
    return m;
  };
  add('dial plate', merge([plateGeo(), slopes]), plate);
  add('date edge', lip, new THREE.MeshStandardMaterial({ name: 'dateEdge', color: face.lip, metalness: 0, roughness: 0.7 }));
  const date = dateDisc(aniso, zDate, F, face);
  group.add(date.mesh);
  add('dial underside', flatRing(0, D.dialR + 0.1, zDate - 0.06, { segs: 96 }), M.gasket);
  const mk = markers(MARK);
  if (mk.black) add('marker surrounds', mk.black, F.black, true);
  add('marker lume', mk.lume, F[face.lume], !mk.black);
  group.add(rehautMesh(F, aniso, face.rehaut));

  const wide = [];
  for (let d = 1; d <= 31; d++) if (dateWidth(d) > D.dateW - 0.1) wide.push(d);
  if (wide.length || D.dateDigitH > D.dateH - 0.1) warn(`these dates do not fit the window: ${wide.join(', ') || 'all, by height'}`);
  if (MARK.batonR1 > D.shortBlockR0 - 0.1 || MARK.triBase > D.shortBlockR0 - 0.1) warn('a marker crosses the minute track');
  if (D.dotR + MARK.dotOuter > D.hourR0 - 0.1) warn('a round marker touches its hour block');

  let tris = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    if (!p.array.every(Number.isFinite)) warn(`${o.name} has points that are not numbers`);
  });
  report.dial = {
    date: null, dateChange: 'at once, at midnight', pxPerMm: +colK.toFixed(1), triangles: tris, probe,
    paintMs: [Math.round(t1 - t0), Math.round(t2 - t1)], markerTopZ: +(dialTop(D.dotR) + D.markerRise).toFixed(3), dateDiscZ: +zDate.toFixed(3),
  };
  if (tris > MAX_TRIANGLES) warn(`${tris} triangles, over its ${MAX_TRIANGLES}`);

  let shown = null;
  const tick = (now) => {
    const day = now.getDate();
    if (day === shown) return;
    shown = day;
    date.draw(day);
    report.date = report.dial.date = day;
  };
  tick(new Date());
  return { group, tick };
}

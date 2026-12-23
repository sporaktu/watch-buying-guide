// The dial: the silvery teak field, the minute ring a step above it, the print, the blackened markers and logo, the date
// window with its disc, and the brushed rehaut.
// - The ten wide grooves, the edge groove and the date window are cut in the geometry; the hairlines between the grooves
//   are painted (colour and height). The groove walls are toned by hand on top of the lamps, to come near the
//   dark upper and bright lower edge of the maker's picture.
// - One painter runs twice: colour (4096) and surface (2048: red height, green roughness, blue metal).
// - Print, ring numerals and date are drawn or fitted letter by letter to places read off the maker's front picture.
// - STATED TRICK: the rehaut mirrors a small grey room of its own. In the kit's studio so steep a ring shows only the
//   dark floor, and the maker's pictures show it mid grey.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, insetPoly, polyArea, rng } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { D } from './dims.js';
import { INK, ORANGE, calm, crisp, makeRoom, soft } from './finish.js';
import { OMEGA, WORDMARK_JOINED, strokeScript } from './emblem.js';

const HALF = 16.4;            // half the painted canvas, mm: the ring runs on 0.2 under the rehaut
const GROUND = 225;           // [E] painted grey of the field: the studio brings it near the maker's 230
const RING_GREY = 216;        // [E] and of the ring
const COOL = 0.987;           // [E] red against green in both: the key lamp is warm and turned a neutral grey pink by 3
const PRINT_ORANGE = `#${new THREE.Color(ORANGE).multiply(new THREE.Color(0.7, 0.63, 0.34)).getHexString()}`;   // [E] likewise: comes out near finish.js's ORANGE
const GLINT = '0.300';        // [E] the most the field's own reflections may add, linear
const P = D.teakPitch, HW = D.teakWide / 2, HF = D.teakFine / 2;
const WALL = 0.05;            // [R] width of a groove's sloping wall: its dark and bright edges are 2 px wide
const SINK = 0.065;           // [E] depth of the wide grooves
const RF = D.dialR - 0.04;    // the field's rim; the fine edge groove lies between it and the ring's step

// NOT IN DIMS: where the teak lines stop beside print and window, x of each end [R, front picture, 25.8 px/mm]. Keyed by
// the line's number k, y = (k + 0.5) * pitch; every third (k = 1, 4, 7 ... and -2, -5 ...) is a wide groove.
const STOPS = {
  8: [-1.21, 1.22], 7: [-1.29, 1.30],            // the omega
  6: [-2.9, 2.84], 5: [-3.01, 3.03],             // the wordmark
  4: [-3.58, 3.78],                              // the script; its right end is hidden by the minute hand [E]
  '-6': [-2.2, 2.2], '-7': [-4.33, 4.36],        // the two printed lines
  '-11': [-1.58, 1.58], '-12': [-1.66, 1.66], '-13': [-1.75, 1.75], '-14': [-1.86, 1.86],   // the date window
};
const lineY = (k) => (k + 0.5) * P;
const isWide = (k) => ((k % 3) + 3) % 3 === 1;
const LINES = Array.from({ length: 30 }, (_, i) => i - 15).filter(k => Math.abs(lineY(k)) < RF - 0.3);

// NOT IN DIMS: the date window [R]: arcs about the dial's centre, straight slanting sides. [radius of the top arc, half
// width there, radius of the bottom arc, half width there]
const WINDOW_OUT = [9.86, 1.355, 13.32, 1.6], WINDOW_IN = [10.1, 1.015, 12.92, 1.26];
const DISC_Z = D.dialZ - 0.5;                    // [E] deep enough for the dark inner walls in the press pictures
const DATE = { r: 11.47, cap: 2.09, weight: 0.19, one: 1.13, two: 0.7, gap: 0.13, r0: 9.6, r1: 13.6 };   // [R] single 8; [R] the condensed 20 and 18 on Monochrome's and Fratello's pictures

// ------------------------------------------------------------------------------------------------------------ lettering
// Figures and the tiny capitals as centre lines in a unit box, stroked at the line's own weight. 'M' move, 'L' lines, 'C'
// curves, 'Z' close. 0 to 6 read off the ring; 8 off the date; 7 and 9 follow them [E].
const GLYPHS = {
  0: [['M', 0.5, 1], ['C', 0.82, 1, 1, 0.86, 1, 0.64], ['L', 1, 0.36], ['C', 1, 0.14, 0.82, 0, 0.5, 0], ['C', 0.18, 0, 0, 0.14, 0, 0.36], ['L', 0, 0.64], ['C', 0, 0.86, 0.18, 1, 0.5, 1], ['Z']],
  1: [['M', 0, 0.76], ['L', 1, 1, 1, 0]],
  2: [['M', 0, 0.74], ['C', 0.03, 0.9, 0.22, 1, 0.46, 1], ['C', 0.75, 1, 0.94, 0.89, 0.94, 0.72], ['C', 0.94, 0.58, 0.82, 0.5, 0.68, 0.4], ['L', 0.09, 0, 1, 0]],
  3: [['M', 0.05, 0.78], ['C', 0.1, 0.92, 0.26, 1, 0.48, 1], ['C', 0.76, 1, 0.93, 0.91, 0.93, 0.76], ['C', 0.93, 0.62, 0.78, 0.54, 0.42, 0.54], ['C', 0.8, 0.54, 1, 0.44, 1, 0.27], ['C', 1, 0.1, 0.79, 0, 0.5, 0], ['C', 0.24, 0, 0.06, 0.09, 0, 0.25]],
  4: [['M', 0.75, 0], ['L', 0.75, 1, 0, 0.14, 1, 0.14]],
  5: [['M', 0.84, 1], ['L', 0.25, 1, 0.1, 0.5], ['C', 0.22, 0.6, 0.36, 0.645, 0.5, 0.645], ['C', 0.8, 0.645, 1, 0.5, 1, 0.325], ['C', 1, 0.13, 0.8, 0, 0.5, 0], ['C', 0.25, 0, 0.06, 0.1, 0, 0.29]],
  6: [['M', 0.66, 1], ['L', 0.12, 0.5], ['C', 0.04, 0.43, 0, 0.37, 0, 0.3], ['C', 0, 0.13, 0.22, 0, 0.5, 0], ['C', 0.78, 0, 1, 0.13, 1, 0.3], ['C', 1, 0.47, 0.78, 0.59, 0.5, 0.59], ['C', 0.34, 0.59, 0.2, 0.56, 0.12, 0.5]],
  7: [['M', 0, 1], ['L', 1, 1, 0.28, 0]],
  8: [['M', 0.5, 1], ['C', 0.75, 1, 0.92, 0.9, 0.92, 0.77], ['C', 0.92, 0.64, 0.75, 0.54, 0.5, 0.54], ['C', 0.25, 0.54, 0.08, 0.64, 0.08, 0.77], ['C', 0.08, 0.9, 0.25, 1, 0.5, 1], ['Z'],
    ['M', 0.5, 0.54], ['C', 0.8, 0.54, 1, 0.42, 1, 0.27], ['C', 1, 0.12, 0.8, 0, 0.5, 0], ['C', 0.2, 0, 0, 0.12, 0, 0.27], ['C', 0, 0.42, 0.2, 0.54, 0.5, 0.54], ['Z']],
  9: [['M', 0.34, 0], ['L', 0.88, 0.5], ['C', 0.96, 0.57, 1, 0.63, 1, 0.7], ['C', 1, 0.87, 0.78, 1, 0.5, 1], ['C', 0.22, 1, 0, 0.87, 0, 0.7], ['C', 0, 0.53, 0.22, 0.41, 0.5, 0.41], ['C', 0.66, 0.41, 0.8, 0.44, 0.88, 0.5]],
  S: [['M', 1, 0.78], ['C', 1, 0.94, 0.92, 1, 0.76, 1], ['L', 0.24, 1], ['C', 0.07, 1, 0, 0.92, 0, 0.77], ['C', 0, 0.61, 0.07, 0.54, 0.24, 0.53], ['L', 0.76, 0.49], ['C', 0.93, 0.48, 1, 0.4, 1, 0.25], ['C', 1, 0.08, 0.93, 0, 0.76, 0], ['L', 0.24, 0], ['C', 0.08, 0, 0, 0.06, 0, 0.22]],
  W: [['M', 0, 1], ['L', 0.26, 0, 0.5, 1, 0.74, 0, 1, 1]],
  I: [['M', 0.5, 0], ['L', 0.5, 1]],
  M: [['M', 0, 0], ['L', 0, 1, 0.5, 0.05, 1, 1, 1, 0]],
  A: [['M', 0, 0], ['L', 0.5, 1, 1, 0], ['M', 0.19, 0.3], ['L', 0.81, 0.3]],
  D: [['M', 0, 0], ['L', 0, 1, 0.62, 1], ['C', 0.9, 1, 1, 0.88, 1, 0.6], ['L', 1, 0.4], ['C', 1, 0.12, 0.9, 0, 0.62, 0], ['Z']],
  E: [['M', 1, 1], ['L', 0, 1, 0, 0, 1, 0], ['M', 0, 0.52], ['L', 0.94, 0.52]],
};
/** One glyph with its ink from x0 to x1 and y0 to y0 + cap, `w` thick, in the current strokeStyle. */
function glyph(x, ch, x0, x1, y0, cap, w) {
  const X = (u) => x0 + w / 2 + u * (x1 - x0 - w), Y = (v) => y0 + w / 2 + v * (cap - w);
  x.beginPath();
  for (const [op, ...n] of GLYPHS[ch]) {
    if (op === 'M') x.moveTo(X(n[0]), Y(n[1]));
    else if (op === 'Z') x.closePath();
    else if (op === 'L') for (let i = 0; i < n.length; i += 2) x.lineTo(X(n[i]), Y(n[i + 1]));
    else x.bezierCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3]), X(n[4]), Y(n[5]));
  }
  x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke();
}
/** Glyphs side by side, centred on x = 0 with the middle of their height at y = 0. Returns the width. */
function row(x, text, widths, gaps, cap, w) {
  const total = widths.reduce((s, v) => s + v, 0) + gaps.reduce((s, v) => s + v, 0);
  let at = -total / 2;
  [...text].forEach((ch, i) => { glyph(x, ch, at, at + widths[i], -cap / 2, cap, w); at += widths[i] + (gaps[i] || 0); });
  return total;
}

// The ring's numerals [R], unrolled picture: widths of the figures and the gap that follows each, mm
const RING_NUM = { cap: 1.0, r: 15.35, w: 0.088, wQuarter: 0.108, width: { 0: 0.85, 1: 0.42, 2: 0.81, 3: 0.75, 4: 0.97, 5: 0.87, 6: 0.86 }, gap: { 1: 0.4, 4: 0.22 }, usual: 0.29 };
const TICK = { r0: 14.88, r1: 15.86, short: 15.28, w: 0.068 };   // [R] the ticks over SWISS and MADE are half as long
const EDGE = [   // [R]
  { text: 'SWISS', deg: 191.3, widths: [0.4, 0.62, 0.055, 0.41, 0.41], gap: 0.05 },
  { text: 'MADE', deg: 168.3, widths: [0.47, 0.47, 0.38, 0.34], gap: 0.045 },
];
// CO-AXIAL and MASTER CHRONOMETER in Jost, every letter stretched to its own ink edges as read off the picture [R]
const PRINT = [
  { y0: -5.4, text: 'COAXIAL', at: [[-1.99, -1.5], [-1.37, -0.85], [-0.32, 0.2], [0.34, 0.67], [0.81, 0.89], [1.07, 1.56], [1.69, 1.98]] },
  { y0: -6.305, text: 'MASTERCHRONOMETER', at: [[-4.12, -3.54], [-3.49, -3.0], [-2.94, -2.65], [-2.56, -2.23], [-2.17, -1.84], [-1.74, -1.41], [-1.12, -0.68], [-0.58, -0.21], [-0.11, 0.25],
    [0.27, 0.8], [0.89, 1.26], [1.36, 1.88], [1.9, 2.5], [2.56, 2.85], [2.95, 3.28], [3.37, 3.67], [3.8, 4.13]] },
];
const PRINT_CAP = 0.47, PRINT_FACE = '500 100px Jost', HYPHEN = [-0.67, -0.46, -5.195, 0.062];   // [R] cap height; the hyphen's x0, x1, y, thickness

function jost(x, ch, x0, x1, y0, cap) {
  x.save();
  x.font = PRINT_FACE; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const m = x.measureText(ch), l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, k = (x1 - x0) / (r - l);
  x.translate(x0 - l * k, y0); x.scale(k, -cap / 70);     // Jost's capitals are 0.7 em high
  x.fillText(ch, 0, 0);
  x.restore();
}

/** The painter, run once for colour and once for the surface: c names the fill of each thing. */
function paint(x, size, c, grain, grainAlpha) {
  const circle = (r) => { x.beginPath(); x.arc(0, 0, r, 0, TAU); };
  x.fillStyle = c.ring; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = c.field; circle(D.dialR + 0.03); x.fill();
  // the metal's grain, laid from a small tile: a loop over 16 million pixels would take seconds
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = grainAlpha; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, size, size); x.restore();
  // hairlines: a dark upper edge and a bright lower one, like the wide grooves
  x.lineCap = 'round';
  for (const k of LINES) {
    if (isWide(k)) continue;
    const y = lineY(k), far = Math.sqrt(RF * RF - y * y), s = STOPS[k];
    for (const [a, b] of s ? [[-far, s[0]], [s[1], far]] : [[-far, far]]) for (const [dy, col] of c.hair) {
      x.strokeStyle = col; x.lineWidth = HF; x.beginPath(); x.moveTo(a, y + dy); x.lineTo(b, y + dy); x.stroke();
    }
  }
  x.lineCap = 'butt'; x.strokeStyle = c.ink; x.lineWidth = TICK.w;
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const a = i * 6 * DEG, r1 = i === 28 || i === 32 ? TICK.short : TICK.r1;
    x.beginPath(); x.moveTo(TICK.r0 * Math.sin(a), TICK.r0 * Math.cos(a)); x.lineTo(r1 * Math.sin(a), r1 * Math.cos(a)); x.stroke();
  }
  for (let m = 5; m <= 60; m += 5) {
    const t = String(m).padStart(2, '0');
    x.strokeStyle = m % 15 ? c.ink : c.orange;
    // 20 to 40 have their tops toward the centre, the others outward
    onCircle(x, RING_NUM.r, m * 6, () => row(x, t, [...t].map(d => RING_NUM.width[d]), [RING_NUM.gap[t[0]] ?? RING_NUM.usual], RING_NUM.cap, m % 15 ? RING_NUM.w : RING_NUM.wQuarter), m >= 20 && m <= 40);
  }
  x.strokeStyle = c.ink;   // [R] middle radius 15.625, 0.35 high, 0.055 thick
  for (const e of EDGE) onCircle(x, 15.625, e.deg, () => row(x, e.text, e.widths, e.widths.slice(1).map(() => e.gap), 0.35, 0.055), true);
  x.fillStyle = c.ink;
  for (const p of PRINT) [...p.text].forEach((ch, i) => jost(x, ch, ...p.at[i], p.y0, PRINT_CAP));
  x.fillRect(HYPHEN[0], HYPHEN[2] - HYPHEN[3] / 2, HYPHEN[1] - HYPHEN[0], HYPHEN[3]);
  x.strokeStyle = c.orange; strokeScript(x);
}

/** A small tile of grey noise. */
function noiseTile(size, seed) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), im = x.createImageData(size, size), r = rng(seed);
  for (let i = 0; i < size * size; i++) { const v = 128 + (r() + r() + r() - 1.5) * 150; im.data.fill(v, i * 4, i * 4 + 3); im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0);
  return c;
}

// ------------------------------------------------------------------------------------------------------------- geometry
/** Collects flat-shaded triangles and polygons, each with a normal, a tone and texture coordinates from uvOf(x, y). */
function mesher(uvOf) {
  const pos = [], nor = [], col = [], uvs = [], ix = [];
  const v = (p, n, tone) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(tone, tone, tone); uvs.push(...uvOf(p)); return pos.length / 3 - 1; };
  const tri = (a, b, c, n) => {
    const at = (i, k) => pos[i * 3 + k], f = (i, j) => (at(b, i) - at(a, i)) * (at(c, j) - at(a, j)) - (at(b, j) - at(a, j)) * (at(c, i) - at(a, i));
    if (f(1, 2) * n[0] + f(2, 0) * n[1] + f(0, 1) * n[2] < 0) ix.push(a, c, b); else ix.push(a, b, c);
  };
  const api = {
    /** A flat quad; its normal is taken from its corners and turned to agree with `side`. tone may depend on the normal. */
    quad(p, q, r, s, side, tone = 1) {
      const u = [0, 1, 2].map(k => r[k] - p[k]), w = [0, 1, 2].map(k => s[k] - q[k]);
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n);
      if (l < 1e-12) return;
      const f = (n[0] * side[0] + n[1] * side[1] + n[2] * side[2] < 0 ? -1 : 1) / l;
      n = n.map(e => e * f);
      const t = typeof tone === 'function' ? tone(n) : tone, id = [p, q, r, s].map(e => v(e, n, t));
      tri(id[0], id[1], id[2], n); tri(id[0], id[2], id[3], n);
    },
    /** A level face between an outline and its holes. */
    face(outline, holes, z, tone = 1) {
      const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), up = [0, 0, 1];
      const faces = THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V)), id = [outline, ...holes].flat().map(p => v([p[0], p[1], z], up, tone));
      if (!faces.length) throw new Error('dial: a face did not triangulate');
      for (const f of faces) tri(id[f[0]], id[f[1]], id[f[2]], up);
    },
    /** A band between two loops of as many points; `out` +1 faces away from the loops' middle side, -1 toward it. */
    band(a, za, b, zb, out, tone = 1) {
      const ccw = polyArea(a) > 0 ? 1 : -1;
      for (let i = 0, n = a.length; i < n; i++) {
        const j = (i + 1) % n, dx = a[j][0] - a[i][0], dy = a[j][1] - a[i][1];
        if (Math.hypot(dx, dy) < 1e-7) continue;
        api.quad([...a[i], za], [...a[j], za], [...b[j], zb], [...b[i], zb], [dy * out * ccw, -dx * out * ccw, 1e-6], tone);
      }
    },
    get triangles() { return ix.length / 3; },
    geometry() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uvs, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      g.setIndex(ix);
      return g;
    },
  };
  return api;
}
const planar = ([x, y]) => [0.5 + x / (2 * HALF), 0.5 + y / (2 * HALF)];

/** The field between two wide grooves that run right across (lo below, hi above; null at the top and bottom of the dial),
 *  with the grooves between them, which stop short, as bays let in from the rim. Anticlockwise. */
function fieldPiece(lo, hi, bays) {
  const out = [], R = RF, ang = (y) => Math.asin(y / R) / DEG;
  const run = (a, b) => { const n = Math.max(1, Math.ceil((b - a) / 1.5)); for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * DEG; out.push([R * Math.cos(t), R * Math.sin(t)]); } };
  const bay = (cx, cy, a0) => { for (let i = 0; i <= 14; i++) { const t = (a0 - 180 * i / 14) * DEG; out.push([cx + HW * Math.cos(t), cy + HW * Math.sin(t)]); } };
  const a0 = lo == null ? -90 : ang(lineY(lo) + HW), a1 = hi == null ? 90 : ang(lineY(hi) - HW);
  let a = a0;
  for (const k of bays) { const y = lineY(k); run(a, ang(y - HW)); bay(STOPS[k][1] + HW, y, 270); a = ang(y + HW); }
  run(a, a1);
  a = 180 - a1;
  for (const k of [...bays].reverse()) { const y = lineY(k); run(a, 180 - ang(y + HW)); bay(STOPS[k][0] - HW, y, 90); a = 180 - ang(y - HW); }
  run(a, 180 - a0);
  return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
}

/** The date window's outline, part of the way t from its outer edge (0) to its opening (1). Clockwise from the top left. */
function windowLoop(t) {
  const [r0, w0, r1, w1] = WINDOW_OUT.map((v, i) => v + (WINDOW_IN[i] - v) * t), n = 10, out = [];
  for (let i = 0; i <= n; i++) { const x = -w0 + 2 * w0 * i / n; out.push([x, -Math.sqrt(r0 * r0 - x * x)]); }
  for (let i = 0; i <= n; i++) { const x = w1 - 2 * w1 * i / n; out.push([x, -Math.sqrt(r1 * r1 - x * x)]); }
  return out;
}

function buildPlate() {
  const m = mesher(planar), z = D.dialZ, floor = z - SINK;
  const edge = (n) => 1 + (n[1] > 0 ? 0.3 : -0.8) * n[1];   // both edges are lifted: the lower one to the maker's white, the shaded upper one from the near black of unlit metal
  const wide = LINES.filter(isWide), full = wide.filter(k => !STOPS[k]);
  const bounds = [null, ...full, null], hole = windowLoop(0);
  for (let i = 1; i < bounds.length; i++) {
    const lo = bounds[i - 1], hi = bounds[i];
    const bays = wide.filter(k => STOPS[k] && (lo == null || k > lo) && (hi == null || k < hi));
    const line = fieldPiece(lo, hi, bays);
    m.face(line, lo == null ? [hole] : [], z);
    m.band(line, z, insetPoly(line, -WALL), floor, 1, edge);
  }
  const disc = (r, n = 180) => Array.from({ length: n }, (_, i) => [r * Math.cos(TAU * i / n), r * Math.sin(TAU * i / n)]);
  m.face(disc(D.dialR + 0.1), [hole], floor, 0.985);
  // the ring's step and the ring
  const s0 = disc(D.dialR + 0.03), s1 = disc(D.dialR + 0.06), s2 = disc(D.dialR + 0.1), outer = disc(D.ringR + 0.2);
  m.band(s0, floor, s1, D.ringZ - 0.03, -1, 0.93); m.band(s1, D.ringZ - 0.03, s2, D.ringZ, -1, 1.06);
  m.face(outer, [s2], D.ringZ);
  // the window: a bevel, a small step, a bevel, then the upright wall down past the disc
  const steps = [[0, 0], [0.56, -0.08], [0.62, -0.13], [1, -0.2]];   // [share of the way in, height]: line seen at 0.6 [R], heights [E]
  const cut = (n) => 0.9 + (n[1] > 0 ? 0.24 : 0.12) * n[1];
  for (let i = 1; i < steps.length; i++) m.band(windowLoop(steps[i - 1][0]), z + steps[i - 1][1], windowLoop(steps[i][0]), z + steps[i][1], -1, cut);
  m.band(windowLoop(1), z - 0.2, windowLoop(1), DISC_Z - 0.1, -1, 0.72);
  return m;
}

/** The date disc: a ring of 31 sectors, each with its own cell of the canvas. Day d stands at 6 when turned d - 1 steps. */
const STEP = TAU / 31, CELL = { cols: 8, rows: 4, w: 2.8, h: DATE.r1 - DATE.r0 + 0.1, px: 256, py: 360 };
function buildDate(M, own) {
  const c = document.createElement('canvas'); c.width = CELL.cols * CELL.px; c.height = CELL.rows * CELL.py;
  const x = c.getContext('2d');
  x.fillStyle = '#f1f1f0'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = INK;
  let widest = 0;
  const n = 6;
  const P3 = [], N3 = [], U = [], I = [];
  for (let d = 1; d <= 31; d++) {
    const cx = (d - 1) % CELL.cols, cy = Math.floor((d - 1) / CELL.cols), t = String(d), two = t.length === 2;
    x.save();
    x.translate((cx + 0.5) * CELL.px, (cy + 0.5) * CELL.py); x.scale(CELL.px / CELL.w, -CELL.py / CELL.h);
    x.translate(0, (DATE.r0 + DATE.r1) / 2 - DATE.r);     // the cell's middle is midway across the disc
    const wide = [...t].map(g => (g === '1' ? 0.4 : two ? DATE.two : DATE.one));
    widest = Math.max(widest, row(x, t, wide, two ? [DATE.gap] : [], DATE.cap, DATE.weight));
    x.restore();
    const mid = -Math.PI / 2 - (d - 1) * STEP, base = P3.length / 3;
    for (let i = 0; i <= n; i++) for (const r of [DATE.r0, DATE.r1]) {
      const da = STEP * (i / n - 0.5), a = mid + da;      // da grows anticlockwise: to the right at 6 o'clock
      P3.push(r * Math.cos(a), r * Math.sin(a), 0); N3.push(0, 0, 1);
      const lx = r * Math.sin(da), ly = (DATE.r0 + DATE.r1) / 2 - r * Math.cos(da);
      U.push((cx + 0.5 + lx / CELL.w) / CELL.cols, 1 - (cy + 0.5 - ly / CELL.h) / CELL.rows);
    }
    for (let i = 0; i < n; i++) { const a = base + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const mat = crisp(calm(new THREE.MeshPhysicalMaterial({ map, roughness: 0.6 }), 0.2, 'date'));
  own.push(map, mat);
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'date disc'; mesh.position.z = DISC_Z; mesh.receiveShadow = true;
  return { mesh, widest };
}

/** Markers: [half width, r] of the prism's foot and top, and of the lume let into it [R, rect.png]; wall, the upright foot under the bevels, and sunk, the lume's depth [E]. */
const MARK = { foot: [[0.335, D.markerR0], [0.925, D.markerR1]], top: [[0.225, D.markerR0 + 0.28], [0.71, D.markerR1 - 0.02]], wall: 0.12,
  lume: { r1: 14.31, w1: 0.425, r0: 11.9, w0: 0.14 }, sunk: 0.05 };
function marker(tops, sides, lume, deg) {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), z = D.dialZ;
  const at = ([x, y]) => [x * c + y * s, -x * s + y * c];
  const box = ([[a, y0], [b, y1]]) => [[a, y0], [b, y1], [-b, y1], [-a, y0]].map(at);   // anticlockwise
  const foot = box(MARK.foot), top = box(MARK.top), L = MARK.lume, hole = [];
  hole.push([L.w1, L.r1], [-L.w1, L.r1]);
  const lean = Math.atan2(L.w1 - L.w0, L.r1 - L.r0 - L.w0);
  for (let i = 0; i <= 14; i++) { const a = Math.PI + lean + (Math.PI - 2 * lean) * (i / 14); hole.push([L.w0 * Math.cos(a), L.r0 + L.w0 + L.w0 * Math.sin(a)]); }
  const rim = hole.map(at), pad = insetPoly(hole, 0.018).map(at);
  sides.band(foot, z - 0.03, foot, z + MARK.wall, 1);
  sides.band(foot, z + MARK.wall, top, D.markerTop, 1);
  tops.face(top, [rim], D.markerTop);
  sides.band(rim, D.markerTop, pad, D.markerTop - MARK.sunk - 0.01, -1);
  lume.face(pad, [], D.markerTop - MARK.sunk);
}
/** An applied mark: flat brushed top, a narrow polished bevel, upright polished sides. */
const LOGO_TOP = D.dialZ + 0.3, LOGO_BEVEL = 0.025;   // [E]
function applied(tops, sides, shape, dy) {
  const move = (l, ccw) => { const p = l.map(([x, y]) => [x, y + dy]); return (polyArea(p) > 0) === ccw ? p : p.reverse(); };
  const outer = move(shape.outline, true), holes = shape.holes.map(h => move(h, false));
  const inner = (l) => insetPoly(l, LOGO_BEVEL);           // to the left of travel: into the metal for both
  tops.face(inner(outer), holes.map(inner), LOGO_TOP);
  for (const [l, out] of [[outer, 1], ...holes.map(h => [h, -1])]) {
    sides.band(l, D.dialZ - 0.03, l, LOGO_TOP - LOGO_BEVEL, out);
    sides.band(l, LOGO_TOP - LOGO_BEVEL, inner(l), LOGO_TOP, out);
  }
}

/** What the rehaut mirrors: mid grey, uneven round the ring as in the maker's pictures. */
function rehautLight(x, y, z) {
  const a = Math.atan2(y, x);
  return 0.34 + 0.08 * Math.cos(3 * a + 0.7) + 0.05 * Math.cos(5 * a - 1) + 0.16 * soft(-0.2, 0.7, z) - 0.08 * soft(0.2, 0.9, y);
}

// --------------------------------------------------------------------------------------------------------------- build
export async function buildDial({ M, F, renderer, report }) {
  const began = performance.now(), group = new THREE.Group(), own = [];
  const warn = (t) => report.warnings.push(`dial: ${t}`);
  await document.fonts.load(PRINT_FACE);
  if (!document.fonts.check(PRINT_FACE)) warn('Jost is not loaded, so the printed lines are in a fallback face');
  const add = (g, mat, name, cast = false) => { const o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };

  // --- the painted canvases
  const inked = performance.now(), size = Math.min(4096, renderer.capabilities.maxTextureSize), low = Math.min(2048, size);
  const grey = (v) => { const e = Math.min(255, Math.round(v)); return `rgb(${Math.round(e * COOL)},${e},${e})`; };
  const flat = 'rgb(150,150,90)', print = 'rgb(165,150,0)';
  const [mapCv, surfCv] = await kept('aqua-terra-41', 'dial', [size, low], () => {
    const draw = (n, c, seed, alpha) => { const { c: cv, x } = mmCanvas(n, HALF); paint(x, n, c, noiseTile(512, seed), alpha); return cv; };
    return [
      draw(size, { field: grey(GROUND), ring: grey(RING_GREY), ink: INK, orange: PRINT_ORANGE, hair: [[HF / 2, grey(GROUND * 0.86)], [-HF / 2, grey(GROUND * 1.1)]] }, 11, 0.075),
      draw(low, { field: flat, ring: flat, ink: print, orange: print, hair: [[HF / 2, 'rgb(110,150,90)'], [-HF / 2, 'rgb(110,150,90)']] }, 12, 0.12),
    ];
  });
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.anisotropy = M.maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; own.push(t); return t; };
  const map = tex(mapCv, true), surface = tex(surfCv, false);
  const paintMs = Math.round(performance.now() - inked);

  // --- plate and ring
  // Part metal, part pale lacquer: all metal goes grey when tipped, none of it goes chalky.
  const silver = new THREE.MeshPhysicalMaterial({ map, vertexColors: true, bumpMap: surface, bumpScale: 0.6, roughnessMap: surface, roughness: 1, metalnessMap: surface, metalness: 1 });
  // The studio's soft boxes reach the metal through its reflections, which calm() leaves alone: held softly under a ceiling,
  // or the whole field burns to white where it mirrors the key box (from 30 to the right and 30 below).
  silver.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { vec3 g = reflectedLight.indirectSpecular; reflectedLight.indirectSpecular *= ${GLINT} / (${GLINT} + max(g.r, max(g.g, g.b))); }`);
  };
  crisp(calm(silver, 0.15, 'silver-held')); own.push(silver);
  const plate = buildPlate();
  add(plate.geometry(), silver, 'plate');

  // --- applied parts
  const lengthwise = (deg, shift) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return ([x, y]) => [(x * s + y * c) / BRUSH_TILE + shift, (x * c - y * s) / BRUSH_TILE + shift * 0.37]; };
  let along = lengthwise(0, 0);
  const tops = mesher(p => along(p)), sides = mesher(p => along(p)), lume = mesher(p => along(p));
  for (let h = 1; h <= 12; h++) if (h !== 6) { along = lengthwise(h * 30, h * 0.23); marker(tops, sides, lume, h * 30); }
  along = lengthwise(0, 0.5);
  applied(tops, sides, OMEGA, 6.87);
  for (const s of WORDMARK_JOINED) applied(tops, sides, s, 5.42);
  add(tops.geometry(), F.blackBrushed, 'applied tops', true);
  add(sides.geometry(), F.black, 'applied sides', true);
  add(lume.geometry(), F.lume, 'marker lume');

  // --- the date
  const date = buildDate(M, own), wheel = new THREE.Group();
  wheel.name = 'date'; wheel.add(date.mesh); group.add(wheel);
  let day = 0;
  const show = (d) => { if (d !== day) { day = d; wheel.rotation.z = (d - 1) * STEP; report.dial.date = d; } };

  // --- the rehaut
  const room = makeRoom(renderer, rehautLight), steel = M.brushed.clone();
  Object.assign(steel, { envMap: room.texture, envMapIntensity: 1, roughness: 0.42 });
  steel.color.set(0xcfd1d2);
  calm(steel, 0.1, 'rehaut'); own.push(steel);
  const wall = []; for (let i = 0; i <= 6; i++) wall.push([D.rehautR + (D.ringR - D.rehautR) * i / 6, D.rehautZ + (D.ringZ - D.rehautZ) * i / 6]);
  // over its top edge a small lip and a ledge out into the bezel's wall: without them the page shows through the gap
  const lip = [[D.bezelInnerR + 0.2, D.rehautZ - 0.03], [D.rehautR + 0.09, D.rehautZ - 0.01]], round = [[D.rehautR + 0.09, D.rehautZ - 0.01], [D.rehautR + 0.055, D.rehautZ + 0.02], [D.rehautR + 0.02, D.rehautZ + 0.015], wall[0]];
  const drum = lathe([lip, round, [...wall, [D.ringR, D.ringZ - 0.2]]], { segs: 180, tile: 4 }), at = drum.attributes.position, tone = [];
  for (let i = 0; i < at.count; i++) {   // [R] the maker's picture: dark by the dial and light at the top edge, darkest by the dial under 12
    const up = soft(D.ringZ, D.rehautZ, at.getZ(i)), noon = at.getY(i) / Math.hypot(at.getX(i), at.getY(i));
    const foot = 0.62 - 0.3 * soft(0, 0.9, noon) + 0.4 * soft(0.2, 1, -noon), v = foot + (1.75 - foot) * up;
    tone.push(v, v, v);
  }
  drum.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); steel.vertexColors = true;
  add(drum, steel, 'rehaut');

  // --- checks and report
  let triangles = 0, calls = 0;
  group.traverse(o => { if (o.isMesh) { calls++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.dial = { triangles, calls, paintMs, ms: Math.round(performance.now() - began), colour: size, surface: low, dateWidest: +date.widest.toFixed(2) };
  if (triangles > 110000 || calls > 16) warn(`over budget: ${triangles} triangles, ${calls} calls`);
  if (date.widest > 2 * WINDOW_IN[1] - 0.2) warn('a two-figure date does not fit the window');
  const spare = DATE.r * Math.sin(STEP) - date.widest / 2 - WINDOW_IN[3];
  if (spare < 0.1) warn(`the next day shows in the window (${spare.toFixed(2)} to spare)`);
  if (DISC_Z > D.dialZ - 0.4) warn('the date disc lies less than 0.4 below the dial');
  return { group, tick: (now) => show(now.getDate()), dispose: () => { own.forEach(o => o.dispose()); room.dispose(); } };
}

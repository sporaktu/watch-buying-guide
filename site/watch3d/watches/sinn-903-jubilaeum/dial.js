// The 903's dial: a blue plate brushed outwards from its centre and printed white and red, three sunk silver sub-dials
// printed black, Sinn's script applied in rhodium, and nine blocks of solid lume ceramic (eight bars and the 12).
//
// One painter draws everything flat in millimetres and runs twice: once for the colours, once for how metallic and how
// rough each spot is. The brushing is not painted: a third picture gives its direction, and the shader spreads the
// room's reflection across it, so the bright bow tie turns with the watch.
//
// Every mark was measured on Sinn's front picture about the dial's own centre there, (820.8, 1267.2) at 23.468 px/mm,
// found by fitting circles to the white line and the three sub-dials. It is not the bezel's centre: the dial lies deeper.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, flatRing, bevelPlate, planarUV, merge, xform, rng, insetPoly, polyArea } from '../../kit/geo.js';
import { onCircle, polar } from '../../kit/type.js';
import { D } from './dims.js';
import { paint, ruleAngle, ruleMarks, DIAL_NUMBERS, DIAL_RED, HOURS, HOUR_THICK, HOUR_THIN } from './figures.js';
import { script } from './emblem.js';

const HALF = D.dialR;            // the canvases cover this much each way
const COLOUR_PX = 4096, SURFACE_PX = 2048, BRUSH_PX = 2048;
const SUBS = [['nine', -D.subX, 0], ['three', D.subX, 0], ['six', 0, D.subY]];
const GROOVE = { r: 3.25, pitch: 0.15 };                 // [R] the turned middle of a sub-dial, and its rings' distance

// ------------------------------------------------------------------------------------------------ lettering

// How much wider than figures.js each figure is printed, and the clear space between two, in figure heights: fitted to
// the widths of all 41 numbers on the picture.
const WIDE = { 0: 1.11, 2: 1.19, 3: 1.18, 4: 1.21, 5: 1.1, 6: 1.17, 7: 1.35, 8: 1.22, 9: 1.1 };
const WIDE_SUB = { 0: 1.27, 2: 1.33, 3: 1.42, 4: 1.24 };
const WIDTH = { 0: 0.86, 1: 0, 2: 0.84, 3: 0.8, 4: 0.94, 5: 0.82, 6: 0.88, 7: 0.8, 8: 0.88, 9: 0.88, ':': 0, '.': 0, A: 0.86, K: 0.78, M: 0.92, N: 0.8, S: 0.78, T: 0.8, U: 0.78 };
const gapOf = (a, b) => (a === '1' && b === '1' ? 0.43 : a === '1' || b === '1' ? 0.235 : 0.13);

// Where single numbers sit off their mark (mm, clockwise) and how much narrower or wider than usual they are set: [R], by
// their two ends. Those with a 1 lean clockwise, 22 to 25 are squeezed to fit side by side.
const SLIDE_SET = { 10: [0.17], 11: [0.08], 12: [0.14, 0.98], 13: [0.06, 0.98], 14: [0.16], 15: [0.15], 16: [0.21], 17: [0.14, 1.03], 18: [0.1, 0.985], 19: [0.15, 1.015],
  20: [0.04], 21: [-0.16], 22: [0, 0.81], 23: [-0.01, 0.85], 24: [0.01, 0.84], 25: [0.05, 0.8], 30: [0.06], 35: [0.03], 40: [-0.05, 1.025], 45: [0.02, 1.015], 50: [0, 0.98], 55: [0, 0.98], 7: [-0.02, 1.05], 8: [0, 0.98] };
const HOUR_SET = { '1:10': [0, 1.03], '1:20': [0.14, 1.015], '1:30': [0.16, 1.03], '1:40': [0.13, 1.01], '1:50': [0.03, 1.065], '2:00': [0.07], '3:30': [-0.1, 1.01], '4:00': [-0.12],
  '4:30': [-0.03], '5:00': [0.04, 1.015], '6:00': [-0.03, 0.99], '7:00': [-0.09, 0.99], '8:00': [-0.15, 0.985], '9:00': [-0.04, 1.01] };

// The sub-dials' 6 and 9 are not the scales': their tails run square round the corner.
const SQUARE_6 = [[0.9, 1], [0, 1, 0.26], [0, 0, 0.27], [0.98, 0, 0.27], [0.98, 0.56, 0.25], [0, 0.56]];
const SQUARE = { 6: SQUARE_6, 9: SQUARE_6.map(([a, b, r]) => [0.98 - a, 1 - b, r]) }, SQUARE_W = 0.98;
const CLOSED = '0689AS';          // a square stroke end would stick out of these

function pen(x, p) {
  x.beginPath(); x.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2] || 0);
  x.lineTo(p[p.length - 1][0], p[p.length - 1][1]); x.stroke();
}

/**
 * A word or number centred on the origin, figure by figure. h is its height between the middles of its strokes, mm.
 * bend: the radius of the circle it stands on, about (0, -bend); each figure is turned with it, as printed.
 */
function label(x, str, h, { weight = 0.235, wide = WIDE, gap = gapOf, all = 1, square = false, cap = 'square', bend = 0, set: [dx = 0, spread = 1] = [] } = {}) {
  const own = (c) => square && SQUARE[c];
  const chars = [...str], w = chars.map(c => (own(c) ? SQUARE_W : WIDTH[c] * (wide[c] || all)) * spread);
  const gaps = chars.map((c, i) => (i ? (typeof gap === 'number' ? gap : gap(chars[i - 1], c)) * spread + weight : 0));
  const total = w.reduce((s, v, i) => s + v + gaps[i], 0);
  let at = -total / 2;
  chars.forEach((c, i) => {
    at += gaps[i];
    const off = dx + (at + w[i] / 2) * h;
    x.save();
    if (bend) { x.translate(0, -bend); x.rotate(-off / bend); x.translate(0, bend); } else x.translate(off, 0);
    if (own(c)) {
      x.lineWidth = weight * h; x.lineJoin = 'round'; x.lineCap = 'butt';
      pen(x, own(c).map(([a, b, q]) => [(a - w[i] / 2) * h, (b - 0.5) * h, (q || 0) * h]));
    } else paint(x, c, h, { weight: c === ':' ? weight * 0.85 : weight, squeeze: w[i] / (WIDTH[c] || 1) || 1, cap: CLOSED.includes(c) ? 'round' : cap });
    x.restore();
    at += w[i];
  });
  return (total + weight) * h;
}

/** A smooth run through points (Catmull-Rom), its ends included. */
function smooth(p, n = 5) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

// MPH in thin slab-serif capitals, each about its own middle: [clock angle, pen lines, thin serif lines]
const MPH = [
  [-3.75, [[[-0.38, 0.47], [-0.38, -0.47]], [[-0.36, 0.45], [0, -0.36], [0.36, 0.45]], [[0.385, 0.47], [0.385, -0.47]]],
    [[-0.5, 0.475, -0.3], [0.3, 0.475, 0.5], [-0.5, -0.475, -0.26], [0.265, -0.475, 0.505]]],
  [0.68, [[[-0.26, 0.47], [-0.26, -0.47]], [[-0.26, 0.45], [0.31, 0.45, 0.23], [0.31, -0.02, 0.23], [-0.26, -0.02]]],
    [[-0.375, 0.475, -0.2], [-0.375, -0.475, -0.145]]],
  [4.3, [[[-0.265, 0.47], [-0.265, -0.47]], [[0.25, 0.47], [0.25, -0.47]], [[-0.265, -0.01], [0.25, -0.01]]],
    [[-0.385, 0.475, -0.145], [0.13, 0.475, 0.37], [-0.385, -0.475, -0.145], [0.13, -0.475, 0.37]]],
];

// ------------------------------------------------------------------------------------------------ the painter

const mark = (x, deg, r0, r1, w, cap = 'butt') => {
  x.lineWidth = w; x.lineCap = cap;
  x.beginPath(); x.moveTo(...polar(r0, deg)); x.lineTo(...polar(r1, deg)); x.stroke();
};
const triangle = (x, r, deg, h, w) => onCircle(x, r, deg, () => {
  x.lineWidth = 0.05; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(0, -0.03); x.lineTo(w / 2 - 0.03, -h + 0.025); x.lineTo(-w / 2 + 0.03, -h + 0.025); x.closePath(); x.fill(); x.stroke();
});

/** The whole dial, flat. ink: { blue, silver, white, red, black }, the canvas colours of this run. */
export function paintDial(x, ink) {
  const use = (c) => { x.fillStyle = x.strokeStyle = c; };
  use(ink.blue); x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);

  // --- the scales on the blue
  use(ink.white);
  for (const { v, kind } of ruleMarks()) {
    if (v === 60 || DIAL_RED.includes(v)) continue;
    const deg = ruleAngle(v);
    if (kind === 'long') mark(x, deg, 16.6, 15.29, 0.235);
    else mark(x, deg, 16.6, (kind === 'mid' ? 15.42 : 15.58) + 0.06, 0.13, 'round');
  }
  for (const [v, str] of DIAL_NUMBERS) {
    use(v === 10 ? ink.red : ink.white);
    onCircle(x, 14.81, ruleAngle(v), () => label(x, str, 0.695, { bend: 14.81, set: SLIDE_SET[str] }));
  }
  use(ink.white);
  onCircle(x, 14.695, 264.75, () => label(x, 'NAUT.', 0.61, { bend: 14.695, weight: 0.22, all: 1.05, gap: 0.095 }));
  onCircle(x, 14.7, 286.8, () => label(x, 'STAT.', 0.61, { bend: 14.7, weight: 0.22, all: 1.05, gap: -0.02 }));
  use(ink.red);
  onCircle(x, 14.795, 5.42, () => label(x, 'KM', 0.61, { bend: 14.795, weight: 0.26, all: 1.1, gap: 0.095, cap: 'round' }));
  for (const v of DIAL_RED) triangle(x, 16.1, ruleAngle(v), 0.71, 0.685);

  use(ink.white);
  x.lineWidth = 0.15; x.beginPath(); x.arc(0, 0, D.ringR, 0, TAU); x.stroke();
  for (const v of HOUR_THIN) mark(x, ruleAngle(v), 14.19, 13.92, 0.145, 'round');
  for (const v of HOUR_THICK) mark(x, ruleAngle(v), 14.19, 13.71, 0.245);
  for (const [v, str] of HOURS) {
    triangle(x, 14.23, ruleAngle(v), 0.46, 0.53);
    onCircle(x, 13.25, ruleAngle(v), () => label(x, str, 0.71, { bend: 13.25, set: HOUR_SET[str] }));
  }

  // the seconds: four steps to the second (the marks are 1.5 degrees apart), clear of the sub-dials, the bars and MPH
  x.save();
  x.beginPath(); x.rect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  for (const [, cx, cy] of SUBS) { x.moveTo(cx + D.subR + 0.06, cy); x.arc(cx, cy, D.subR + 0.06, 0, TAU); }
  x.clip('evenodd');
  for (let i = 0; i < 240; i++) {
    const deg = i * 1.5, bar = Math.abs(((deg + 15) % 30) - 15);
    if (deg < 7 || deg > 353) continue;
    if (bar < 2) { if (deg === 180) mark(x, deg, 12.7, 12.3, 0.74); continue; }   // at 6 a sliver shows over the sub-dial
    if (i % 4 && SUBS.some(([, cx, cy]) => { const [px, py] = polar(12.7, deg); return Math.hypot(px - cx, py - cy) < D.subR + 0.17; })) continue;   // all but covered
    if (i % 4) mark(x, deg, 12.63, 12.4, 0.145, 'round'); else mark(x, deg, 12.7, 11.67, 0.245);
  }
  x.restore();

  // the pointer at 12, and MPH in its box open at the top
  const side = smooth([[0.012, 16.09], [0.045, 15.85], [0.083, 15.5], [0.128, 15], [0.18, 14.5], [0.285, 14], [0.4875, 13.5], [0.69, 13.03]], 6);
  x.beginPath();
  side.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.lineTo(0.71, 12.975); x.lineTo(0.69, 12.95); x.lineTo(-0.69, 12.95); x.lineTo(-0.71, 12.975);
  for (const p of side.slice().reverse()) x.lineTo(-p[0], p[1]);
  x.closePath(); x.fill();
  x.lineWidth = 0.155; x.lineCap = 'butt'; x.lineJoin = 'round';
  const a = Math.asin(1.445 / 11.43);
  x.beginPath(); x.moveTo(-1.445, 12.89); x.lineTo(-1.445, 11.43 * Math.cos(a)); x.arc(0, 0, 11.43, Math.PI / 2 + a, Math.PI / 2 - a, true); x.lineTo(1.445, 12.89); x.stroke();
  for (const [deg, lines, serifs] of MPH) {
    onCircle(x, 12.2, deg, () => {
      x.lineJoin = 'round'; x.lineCap = 'butt'; x.lineWidth = 0.14;
      for (const p of lines) pen(x, p);
      x.lineWidth = 0.09; x.lineCap = 'round';
      for (const [x0, y, x1] of serifs) { x.beginPath(); x.moveTo(x0 + 0.04, y); x.lineTo(x1 - 0.04, y); x.stroke(); }
    });
  }

  // --- the sub-dials: silver, printed black
  for (const [name, cx, cy] of SUBS) {
    x.save(); x.translate(cx, cy);
    use(ink.silver); x.beginPath(); x.arc(0, 0, D.subR + 0.02, 0, TAU); x.fill();
    if (ink.groove) {          // the turned rings' own shade, which carries them from where the relief is too fine to see
      x.strokeStyle = ink.groove; x.lineWidth = GROOVE.pitch * 0.42;
      for (let r = GROOVE.pitch; r < GROOVE.r - 0.05; r += GROOVE.pitch) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
      x.lineWidth = 0.04; x.beginPath(); x.arc(0, 0, GROOVE.r, 0, TAU); x.stroke();
    }
    use(ink.black);
    const say = (str, px, py) => { x.save(); x.translate(px, py); label(x, str, 0.615, { weight: 0.245, wide: WIDE_SUB, square: true, gap: (p, q) => (p === '1' || q === '1' ? 0.3 : 0.19) }); x.restore(); };
    if (name === 'nine') {
      for (let i = 0; i < 12; i++) mark(x, i * 30, 4.09, 3.23, [0.2, 0.095, 0.2, 0.075][i % 6 > 3 ? 6 - i % 6 : i % 6]);
      say('60', 0.02, 2.57); say('20', 1.82, -1.22); say('40', -1.7, -1.22);
    } else if (name === 'three') {
      for (let i = 0; i < 30; i++) mark(x, i * 12, i % 5 ? 4.05 : 4.09, i % 5 ? 3.71 : 3.23, i % 5 ? 0.11 : 0.2);
      say('30', -0.01, 2.57); say('10', 2.07, -1.22); say('20', -1.72, -1.22);
    } else {
      for (let i = 0; i < 24; i++) mark(x, i * 15, i % 2 ? 4.06 : 4.1, i % 2 ? 3.72 : 3.23, i % 2 ? 0.1 : 0.19);
      say('12', 0.01, 2.63); say('3', 2.61, 0); say('6', 0, -2.63); say('9', -2.57, 0);
    }
    x.restore();
  }
}

// ------------------------------------------------------------------------------------------------ pictures

/** A canvas in millimetres, +Y up, drawn in memory: a 4096 canvas drawn on the graphics card can come out blank. */
function softCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

function canvasTexture(c, aniso, colour) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

function dataTexture(data, size, channel = 0) {
  const t = new THREE.DataTexture(data, size, size);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.channel = channel; t.needsUpdate = true;
  return t;
}

/**
 * The blue plate's brushing. Red and green: the direction across it, each ray leaning a little its own way; blue: how
 * strongly it is brushed (nothing at the very middle); alpha: each ray's own brightness. The rays are 0.03 to 0.2 mm
 * wide at every distance from the centre: their number doubles with the radius, blended so that no ring shows.
 */
export function brushMap(size) {
  const N = 1 << 15, M = N - 1, rand = rng(903), a = new Float32Array(N), b = new Float32Array(N);
  for (let i = 0; i < N; i++) { a[i] = rand() + rand() - 1; b[i] = rand() + rand() - 1; }
  const data = new Uint8Array(size * size * 4), step = 2 * HALF / size, end = HALF * HALF;
  const LAYER = [[0.03, 0.55, 1 / 3], [0.17, 0.2, 1 / 7]].map(([w, s, per]) => [Math.log2(TAU / w), s, per]);
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const x = (i + 0.5) * step - HALF, y = (j + 0.5) * step - HALF, rr = x * x + y * y;
    if (rr > end) { data[o] = data[o + 1] = data[o + 3] = 128; data[o + 2] = 255; continue; }
    const r = Math.sqrt(rr) || 1e-3, t = Math.atan2(y, x) / TAU + 0.5, log = Math.log2(r > 0.6 ? r : 0.6);
    let lean = 0, tone = 0;
    for (let q = 0; q < 2; q++) {
      const lg = log + LAYER[q][0], l0 = lg | 0, f = lg - l0, len = r * LAYER[q][2] + q * 3.7, c0 = len | 0, s = len - c0;
      for (let u = 0; u < 2; u++) {
        const p = t * (1 << (l0 + u)), i0 = p | 0, fp = p - i0, w = (u ? f : 1 - f) * LAYER[q][1], last = (1 << (l0 + u)) - 1;
        const key = c0 * 7919 + (l0 + u) * 5231 + q * 3571, h0 = (i0 & last) + key, h1 = (i0 + 1 & last) + key;
        const e = (1 - fp) * w, g = fp * w, s0 = 1 - s;
        lean += s0 * (a[h0 & M] * e + a[h1 & M] * g) + s * (a[h0 + 7919 & M] * e + a[h1 + 7919 & M] * g);
        tone += s0 * (b[h0 & M] * e + b[h1 & M] * g) + s * (b[h0 + 7919 & M] * e + b[h1 + 7919 & M] * g);
      }
    }
    const g = lean * 0.15, tx = -y / r, ty = x / r, grain = a[(i * 131 + j * 7177) & M];
    data[o] = 127.5 + 125 * (tx - ty * g);
    data[o + 1] = 127.5 + 125 * (tx * g + ty);
    data[o + 2] = r < 1 ? 255 * r : 255;
    data[o + 3] = Math.max(0, Math.min(255, 127.5 + 150 * tone + 20 * grain));
  }
  return dataTexture(data, size);
}

/** A sub-dial's turned rings as slopes, and the small step where they end. It covers +-HALF_SUB about the sub-dial. */
const HALF_SUB = 4.4;
function grooveMap(size) {
  const data = new Uint8Array(size * size * 4), step = 2 * HALF_SUB / size, rand = rng(31);
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const x = (i + 0.5) * step - HALF_SUB, y = (j + 0.5) * step - HALF_SUB, r = Math.hypot(x, y) || 1e-3;
    let fall = 0;
    if (r < GROOVE.r - 0.05) fall = 0.34 * Math.sin(TAU * r / GROOVE.pitch);
    else if (r < GROOVE.r + 0.03) fall = 0.6;                     // the turned middle stands a hair proud
    else fall = 0.05 * (rand() - 0.5);
    const l = Math.hypot(1, fall);
    data[o] = 127.5 + 127.5 * fall * x / r / l; data[o + 1] = 127.5 + 127.5 * fall * y / r / l; data[o + 2] = 127.5 + 127.5 / l; data[o + 3] = 255;
  }
  return dataTexture(data, size, 1);
}

/** The direction across a turned surface (outwards), for the sub-dials. */
function turnedMap(size) {
  const data = new Uint8Array(size * size * 4), rand = rng(77), N = 700, ring = Array.from({ length: N }, () => rand());
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const x = i + 0.5 - size / 2, y = j + 0.5 - size / 2, r = Math.hypot(x, y) || 1e-3;
    data[o] = 127.5 + 125 * x / r; data[o + 1] = 127.5 + 125 * y / r; data[o + 2] = 255 * Math.min(1, r / (size * 0.04));
    data[o + 3] = 95 + 65 * ring[(r / size * 1.2 * N | 0) % N];
  }
  return dataTexture(data, size, 1);
}

// ------------------------------------------------------------------------------------------------ brushed metal

// Where three.js takes the room's reflection for a brushed metal. buildDial() warns if the line is gone.
const HOOK = /vec3 iblRadiance = getIBLAnisotropyRadiance\([^;]*;/;

/**
 * Makes a metal that is brushed one way at each spot mirror the room as a fan across its brushing. The kit's own way
 * bends one reflection towards it, which seen square on is the same all round, so no bow tie shows (as found on the
 * Datejust's dial). Printed spots are not metal, so nothing of this reaches them.
 *   fan      how far the fan opens (the tangent of the half angle); grain: how much single rays differ in brightness
 *   finish   last words on the metal's light, GLSL that changes `metalLight`
 *   crisp    how many mip levels sharper than usual the print is read, for small print seen from the page's distance
 */
function brushed(m, { fan, grain, finish = '', crisp = 0, key }) {
  m.onBeforeCompile = (s) => {
    const sharp = (chunk, read) => THREE.ShaderChunk[chunk].replace(`texture2D( ${read} )`, `texture2D( ${read}, -${crisp.toFixed(2)} )`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', sharp('map_fragment', 'map, vMapUv'))
      .replace('#include <metalnessmap_fragment>', `${sharp('metalnessmap_fragment', 'metalnessMap, vMetalnessMapUv')}
        vec4 ray = texture2D( anisotropyMap, vAnisotropyMapUv );
        float metalShare = smoothstep( 0.2, 0.8, metalnessFactor );
        diffuseColor.rgb *= 1.0 + metalShare * ${grain.toFixed(3)} * ( ray.a - 0.5 );`)
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(HOOK, `
        vec3 iblRadiance = vec3( 0.0 );
        {
          float sum = 0.0;
          for ( int i = -6; i <= 6; i ++ ) {
            float t = float( i ) / 6.0, k = t * ${fan.toFixed(3)} * ray.b * metalShare, w = 1.0 / ( 1.0 + 5.0 * t * t );
            iblRadiance += w * getIBLRadiance( geometryViewDir, normalize( geometryNormal + material.anisotropyT * k ), material.roughness );
            sum += w;
          }
          iblRadiance /= sum;
        }`))
      .replace('#include <opaque_fragment>', `
        { vec3 metalLight = outgoingLight; ${finish}
          outgoingLight = mix( outgoingLight, metalLight, metalShare ); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sinn-903 ${key}`;
  return m;
}

// The room decides how bright each ray is; how blue it looks at that brightness is read off Sinn's picture (before the
// stage's tone curve, which takes most from the weakest colour): (47,64,94) and (52,69,100) in the dark sectors, (61,85,126)
// between them, (80,115,162) to (93,133,176) in the bow tie. The sheen levels off there, so no tilt washes it out, and the
// sectors that mirror the studio's dark walls are lifted a little; the lift fades with the light, so at night it is dark.
// Seen from below (the plate leans back in the picture: normal.y over 0) it mirrors the lamps overhead all over at once, and
// without any dark sector beside them the blue would look pale: there the sheen above the dark sectors' level is cut.
const BLUE_FINISH = `
  float b = max( metalLight.b, 1e-5 );
  b *= 1.25 * ( 1.0 + 1.4 * ( 1.0 - smoothstep( 0.02, 0.13, b ) ) * smoothstep( 0.004, 0.02, b ) );
  if ( b > 0.36 ) b = 0.36 + 0.13 * ( 1.0 - exp( ( 0.36 - b ) / 0.13 ) );
  if ( b > 0.16 ) b = 0.16 + ( b - 0.16 ) * ( 1.0 - 0.6 * smoothstep( 0.0, 0.7, normal.y ) );
  metalLight = b * vec3( 0.44 - 0.14 * smoothstep( 0.14, 0.34, b ), 0.6 - 0.075 * smoothstep( 0.15, 0.28, b ), 1.0 );`;
// The silver's sectors run from (125,123,121) to (245,238,232) there: darker darks, no burnt-out lights, and less of the lamps' yellow.
// `bare` is the share of silver that the print leaves in a pixel: set aside first, so that the lift for dark sectors does not
// lift the edges of the black print with them, which from the page's distance is most of a figure.
const silverFinish = (full) => `
  float bare = clamp( max( diffuseColor.r, diffuseColor.g ) / ${full.toFixed(4)} * metalnessFactor, 0.02, 1.2 );
  metalLight /= bare;
  float l = max( max( metalLight.r, metalLight.g ), max( metalLight.b, 1e-5 ) );
  float low = 0.2 * smoothstep( 0.004, 0.04, l ), up = pow( pow( l, 4.0 ) + pow( low, 4.0 ), 0.25 );   // tipped, it stays silver behind its black print
  metalLight *= up / l; l = up;
  metalLight *= l < 0.6 ? max( 0.8, sqrt( l / 0.6 ) ) : ( 0.6 + 0.5 * ( 1.0 - exp( ( 0.6 - l ) / 0.5 ) ) ) / l;
  metalLight = mix( vec3( max( metalLight.r, max( metalLight.g, metalLight.b ) ) ) * vec3( 1.0, 0.965, 0.93 ), metalLight, 0.45 ) * bare;`;

// ------------------------------------------------------------------------------------------------ shapes

const circle = (r, n, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => new THREE.Vector2(cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)));
const HOLE = D.subR + 0.02;

function plateGeometry() {
  const shape = new THREE.Shape(circle(D.dialR, 360));
  for (const [, cx, cy] of SUBS) shape.holes.push(new THREE.Path(circle(HOLE, 192, cx, cy).reverse()));
  return planarUV(xform(new THREE.ShapeGeometry(shape), { t: [0, 0, D.dialZ] }), HALF);
}

/** The three silver discs in one: uv reads the dial's print, uv1 the sub-dial's own rings. */
function subGeometry() {
  return merge(SUBS.map(([, cx, cy]) => {
    const g = xform(flatRing(0, HOLE + 0.02, D.dialZ - D.subDrop, { segs: 160 }), { t: [cx, cy, 0] });
    planarUV(g, HALF_SUB, cx, cy); g.setAttribute('uv1', g.attributes.uv);
    return planarUV(g, HALF);
  }));
}

/** The holes' edges: a small bright chamfer where the blue ends, and the short wall down to the silver. */
const wallGeometry = () => merge(SUBS.map(([, cx, cy]) => xform(lathe([
  [[HOLE, D.dialZ], [HOLE - 0.045, D.dialZ - 0.045]], [[HOLE - 0.045, D.dialZ - 0.045], [HOLE - 0.045, D.dialZ - D.subDrop - 0.03]],
], { segs: 160 }), { t: [cx, cy, 0] })));

// The 12, read off the picture enlarged to 200 px/mm (x = px / 200 - 2, y = 16.4 - py / 200): a plain upright for the 1,
// and the 2 as runs between its corners.
const TWO = [
  [[258, 1212], [256, 1202], [262, 1165], [285, 1120], [330, 1088], [400, 1067], [480, 1058], [555, 1064], [620, 1088], [665, 1130], [687, 1180], [690, 1230], [679, 1280], [650, 1325], [600, 1360], [540, 1383], [475, 1406], [430, 1425], [402, 1453]],
  [[655, 1448], [665, 1452], [669, 1462]], [[668, 1534], [664, 1544], [654, 1548]], [[277, 1549], [267, 1546], [263, 1536]],
  [[263, 1495], [275, 1440], [305, 1385], [350, 1342], [400, 1313], [460, 1295], [520, 1276], [556, 1246], [566, 1215], [556, 1188], [525, 1169], [480, 1163], [435, 1166], [402, 1182], [382, 1207]],
  [[372, 1217], [364, 1219]], [[268, 1219], [262, 1217]],
];
const ONE = [-1.51, 8.65, -0.905, 11.06];       // x0, y0, x1, y1

/** A box with its corners turned through a small arc, [x, y] points anticlockwise. */
function block(x0, y0, x1, y1, r = 0.05) {
  const out = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]) {
    for (let i = 0; i <= 3; i++) { const t = (a + 30 * i) * Math.PI / 180; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  }
  return out;
}

const two = () => TWO.flatMap(run => (run.length > 3 ? smooth(run, 4) : run)).map(([a, b]) => [a / 200 - 2, 16.4 - b / 200]);
const BAR = { r0: 9.42, r1: 12.68, w: 0.72 };          // [R] the mean of the eight on the picture
const SCRIPT = { width: 6.33, x: -0.165, y: 5.95, high: 0.2, bevel: 0.022 };   // [R] from -3.33 to 3.0

function lumeGeometry() {
  const z0 = D.dialZ - 0.02, z1 = D.markerTop, e = 0.05;
  const list = [bevelPlate(two(), z0, z1, e), bevelPlate(block(...ONE), z0, z1, e)];
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) {
    list.push(xform(bevelPlate(block(-BAR.w / 2, BAR.r0, BAR.w / 2, BAR.r1), z0, z1, e), { rz: -h * 30 * Math.PI / 180 }));
  }
  return merge(list);
}

function scriptGeometry(warnings) {
  return merge(script(SCRIPT.width, { joined: true }).map((p, i) => {
    const inner = polyArea(insetPoly(p, SCRIPT.bevel));
    if (!(inner > 0 && inner < polyArea(p))) warnings.push(`dial: stroke ${i} of the applied Sinn is too thin for its bevel`);
    return bevelPlate(p.map(([a, b]) => [a + SCRIPT.x, b + SCRIPT.y]), D.dialZ - 0.02, D.dialZ + SCRIPT.high, SCRIPT.bevel);
  }));
}

// ------------------------------------------------------------------------------------------------ the part

export function buildDial({ M, F, report }) {
  const group = new THREE.Group(), warnings = report.warnings, own = [];
  group.name = 'dial';
  const t0 = performance.now();

  const hex = (m) => `#${m.color.getHexString()}`;
  const colour = softCanvas(COLOUR_PX), surface = softCanvas(SURFACE_PX);
  paintDial(colour.x, { blue: hex(F.dial), silver: hex(F.sub), white: hex(F.white), red: hex(F.red), black: hex(F.black), groove: 'rgba(70,64,58,0.36)' });
  // green: roughness, blue: metalness, as three.js reads them
  const spec = (m) => `rgb(0,${Math.round(255 * m.roughness)},${Math.round(255 * m.metalness)})`;
  paintDial(surface.x, { blue: spec(F.dial), silver: spec(F.sub), white: spec(F.white), red: spec(F.red), black: spec(F.black) });
  const aniso = M.maxAniso || 8;
  const map = canvasTexture(colour.c, aniso, true), surf = canvasTexture(surface.c, aniso, false);
  const brush = brushMap(BRUSH_PX), grooves = grooveMap(1024), turned = turnedMap(256);
  grooves.anisotropy = brush.anisotropy = aniso;
  own.push(map, surf, brush, grooves, turned);

  // The canvases carry each spot's colour, roughness and metalness, taken from the finishes themselves.
  const printed = (m) => { const c = m.clone(); c.color.set(0xffffff); c.roughness = c.metalness = 1; c.map = map; c.roughnessMap = c.metalnessMap = surf; own.push(c); return c; };
  const blue = printed(F.dial);
  blue.anisotropy = 0.8; blue.anisotropyMap = brush;
  brushed(blue, { fan: 0.7, grain: 0.35, finish: BLUE_FINISH, crisp: 0.5, key: 'blue' });
  const silver = printed(F.sub);
  silver.specularIntensity = 0.3;          // the black print's own shine: at full strength the lamps turned it grey
  silver.anisotropy = 0.6; silver.anisotropyMap = turned; silver.normalMap = grooves; silver.normalScale = new THREE.Vector2(1, 1);
  brushed(silver, { fan: 0.6, grain: 0.35, finish: silverFinish(F.sub.color.r), crisp: 0.8, key: 'silver' });
  if (!HOOK.test(THREE.ShaderChunk.lights_fragment_maps)) warnings.push('dial: three.js no longer takes the brushed reflection where the sunray looks for it');

  let triangles = 0;
  const add = (name, geometry, material, { cast = false } = {}) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true;
    triangles += (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3;
    group.add(mesh);
    return mesh;
  };
  add('dial plate', plateGeometry(), blue);
  add('sub-dials', subGeometry(), silver);
  add('sub-dial edges', wallGeometry(), F.rhodium);
  add('dial underside', merge([flatRing(0, D.dialR, D.dialZ - 0.3, { segs: 96, down: true }), lathe([[[D.dialR, D.dialZ - 0.3], [D.dialR, D.dialZ]]], { segs: 96 })]), F.dark);
  add('applied Sinn', scriptGeometry(warnings), F.script, { cast: true });
  add('lume 12 and bars', lumeGeometry(), F.lume, { cast: true });

  // --- own checks: the print is there and in its colours, and the budget holds
  const at = (r, deg) => {
    const [px, py] = polar(r, deg), d = colour.x.getImageData(Math.round(COLOUR_PX / 2 + colour.k * px), Math.round(COLOUR_PX / 2 - colour.k * py), 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const near = (c, m) => { const h = m.color.getHex(THREE.SRGBColorSpace); return Math.abs(c[0] - (h >> 16)) + Math.abs(c[1] - (h >> 8 & 255)) + Math.abs(c[2] - (h & 255)) < 40; };
  for (const [what, r, deg, m] of [['the pointer', 13.5, 0, F.white], ['the red triangle at 10', 15.6, ruleAngle(10), F.red], ['the white circle', D.ringR, 40, F.white],
    ['the second mark at 1', 12.2, 6 * 2, F.white], ['bare blue under Sinn', 5.0, 10, F.dial]]) {
    if (!near(at(r, deg), m)) warnings.push(`dial: ${what} is not where it should be (${at(r, deg)})`);
  }
  if (triangles > 40000) warnings.push(`dial: ${triangles} triangles, over 40,000`);
  report.dial = { triangles, pxPerMm: +colour.k.toFixed(1), built: `${Math.round(performance.now() - t0)} ms` };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}

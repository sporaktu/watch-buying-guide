// What is printed on the Explorer's dial, and the letters engraved in its rehaut: drawn in code, in the dial's own millimetres, +Y up.
// Every edge was measured on N, Rolex's bare dial (32.4 px a mm on the 36, 29.3 on the 40), letter by letter; the thickness of the strokes lies between
// N, which has them a little fat, and F, Rolex's front, which draws a relief on them. The figures written here are the 36's; the 40's stand in its folder.
// The coronet is PRINTED like the letters: on the photographs of the 224270 it is flat and white, with no wall, glint or shadow, beside markers that
// have all three. The relief on it in F is drawn on, as it is on the letters. The print of the 124273 is the same white: only the frames are gold [R].
import { TAU, DEG } from '../../kit/geo.js';

/** A canvas in mm with +Y up, drawn in memory: large even-odd fills have come out blank on the graphics card. (x0, y0): its lower left corner. */
export function sheet(w, h, k, x0 = -w / 2, y0 = -h / 2) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(k, 0, 0, -k, -x0 * k, (y0 + h) * k);
  return { c, x };
}

// ROLEX in units of its cap height, each letter [width, draw]: heavy stems with thin slabs, round ends. `b` is a stem's width.
const SLAB = 0.125, LOW = SLAB / 2, HIGH = 1 - SLAB / 2;
function rule(x, w, ...pts) { x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }
const slab = (x, a, b, y) => rule(x, SLAB, [a + SLAB / 2, y], [b - SLAB / 2, y]);
/** A stem with the small hollows where it runs into its slabs. */
function stem(x, mid, b) {
  const l = mid - b / 2, r = mid + b / 2, q = 0.05;
  x.beginPath(); x.moveTo(l - q, HIGH); x.quadraticCurveTo(l, HIGH - 0.03, l, HIGH - 0.12); x.lineTo(l, LOW + 0.12); x.quadraticCurveTo(l, LOW + 0.03, l - q, LOW);
  x.lineTo(r + q, LOW); x.quadraticCurveTo(r, LOW + 0.03, r, LOW + 0.12); x.lineTo(r, HIGH - 0.12); x.quadraticCurveTo(r, HIGH - 0.03, r + q, HIGH); x.closePath(); x.fill();
}
/** The pointed serif at the end of an arm: from the arm at height y, `up` tall, its outer edge at `right`. */
function beak(x, right, y, up) {
  x.lineWidth = 0.07; x.beginPath();
  x.moveTo(right - 0.32, y); x.quadraticCurveTo(right - 0.16, y + up * 0.25, right - 0.115, y + up * 0.86);
  x.lineTo(right - 0.035, y + up * 0.86); x.lineTo(right - 0.035, y); x.closePath(); x.fill(); x.stroke();
}
const SERIF = {
  R: [1.17, (x, b) => {
    const r = 1.1, e = r - b * 0.92;
    x.beginPath();
    x.moveTo(0.2, 1); x.lineTo(0.72, 1); x.bezierCurveTo(1.0, 1, r, 0.88, r, 0.7); x.bezierCurveTo(r, 0.51, 0.98, 0.4, 0.72, 0.4); x.lineTo(0.2, 0.4); x.closePath();
    x.moveTo(0.3, 0.87); x.lineTo(0.66, 0.87); x.bezierCurveTo(e - 0.04, 0.87, e, 0.8, e, 0.7); x.bezierCurveTo(e, 0.6, e - 0.04, 0.525, 0.66, 0.525); x.lineTo(0.3, 0.525); x.closePath();
    x.fill('evenodd');
    stem(x, 0.24, b); slab(x, 0, 0.5, HIGH); slab(x, 0, 0.5, LOW); slab(x, 0.78, 1.17, LOW);
    x.beginPath(); x.moveTo(0.56, 0.44); x.lineTo(0.86, 0.44); x.quadraticCurveTo(0.95, 0.24, 1.12, 0.09); x.lineTo(0.8, 0.02); x.quadraticCurveTo(0.7, 0.2, 0.56, 0.44); x.closePath(); x.fill();
  }],
  O: [1.13, (x, b) => { x.beginPath(); x.ellipse(0.565, 0.5, 0.565, 0.515, 0, 0, TAU); x.ellipse(0.565, 0.5, 0.565 - b * 0.9, 0.41, 0, 0, TAU); x.fill('evenodd'); }],
  L: [0.99, (x, b) => { stem(x, 0.25, b); slab(x, 0, 0.5, HIGH); slab(x, 0, 0.96, LOW); beak(x, 0.99, LOW, 0.33); }],
  E: [1.08, (x, b) => {
    stem(x, 0.23, b); slab(x, 0, 1.03, HIGH); slab(x, 0, 1.05, LOW); beak(x, 1.08, LOW, 0.31); beak(x, 1.05, HIGH, -0.3);
    rule(x, 0.125, [0.25, 0.51], [0.68, 0.51]);
    x.lineWidth = 0.07; x.beginPath(); x.moveTo(0.58, 0.51); x.quadraticCurveTo(0.69, 0.55, 0.71, 0.63); x.lineTo(0.745, 0.63); x.lineTo(0.745, 0.39); x.lineTo(0.71, 0.39); x.quadraticCurveTo(0.69, 0.47, 0.58, 0.51); x.closePath(); x.fill(); x.stroke();
  }],
  X: [1.21, (x, b) => {
    slab(x, 0, 0.5, HIGH); slab(x, 0.78, 1.18, HIGH); slab(x, 0, 0.44, LOW); slab(x, 0.71, 1.21, LOW);
    x.lineCap = 'butt'; rule(x, b * 0.92, [0.255, 0.92], [0.945, 0.08]); rule(x, b * 0.56, [0.23, 0.08], [0.96, 0.92]); x.lineCap = 'round';
  }],
};
/** One letter of the wordmark between x0 and x1, its foot at y0, `cap` tall, its stems `bold` wide (mm). */
function serif(x, ch, x0, x1, y0, cap, bold) {
  const [w, draw] = SERIF[ch], sx = (x1 - x0) / w;
  x.save();
  x.translate(x0, y0); x.scale(sx, cap);
  x.strokeStyle = x.fillStyle; x.lineCap = x.lineJoin = 'round';
  draw(x, bold / sx);
  x.restore();
}

// The plain letters as pen lines in a box 1 by 1, from the middle of the pen at one edge to its middle at the other: a letter set to its measured
// width keeps the weight of its line.
const SANS = {
  A: 'M0 0L.44 1L.56 1L1 0M.16 .29L.84 .29',
  C: 'M.98 .77C.92 .93 .76 1 .54 1C.18 1 0 .82 0 .55L0 .45C0 .18 .18 0 .54 0C.76 0 .92 .07 .98 .23',
  D: 'M0 0L0 1L.42 1C.8 1 1 .82 1 .5C1 .18 .8 0 .42 0Z',
  E: 'M.97 1L0 1L0 0L1 0M0 .52L.88 .52',
  F: 'M1 1L0 1L0 0M0 .5L.88 .5',
  H: 'M0 0L0 1M1 0L1 1M0 .52L1 .52',
  I: 'M.5 0L.5 1',
  L: 'M0 1L0 0L1 0',
  M: 'M0 0L0 1L.5 .25L1 1L1 0',
  N: 'M0 0L0 1L1 0L1 1',
  O: 'M.5 1C.84 1 1 .84 1 .56L1 .44C1 .16 .84 0 .5 0C.16 0 0 .16 0 .44L0 .56C0 .84 .16 1 .5 1Z',
  P: 'M0 0L0 1L.62 1C.88 1 1 .89 1 .71C1 .53 .88 .42 .62 .42L0 .42',
  R: 'M0 0L0 1L.62 1C.87 1 .98 .89 .98 .72C.98 .54 .87 .44 .62 .44L0 .44M.52 .44L1 0',
  S: 'M.95 .79C.87 .94 .71 1 .5 1C.21 1 .04 .9 .04 .75C.04 .58 .24 .55 .5 .51C.79 .465 1 .42 1 .255C1 .09 .78 0 .5 0C.25 0 .07 .07 0 .22',
  T: 'M0 1L1 1M.5 1L.5 0',
  U: 'M0 1L0 .37C0 .12 .2 0 .5 0C.8 0 1 .12 1 .37L1 1',
  V: 'M0 1L.5 0L1 1',
  W: 'M0 1L.25 0L.5 .95L.75 0L1 1',
  X: 'M0 1L1 0M1 1L0 0',
  Y: 'M0 1L.5 .45L1 1M.5 .45L.5 0',
};
/** Pen lines in the box x0 to x1 by y0 to y1, the pen `pv` wide in upright strokes and `ph` tall in level ones. */
function pen(x, lines, x0, x1, y0, y1, pv, ph) {
  const p = new Path2D(), a = (x1 - x0 - pv) / pv, d = (y1 - y0 - ph) / ph;
  p.addPath(new Path2D(lines), { a, b: 0, c: 0, d, e: x0 / pv + 0.5, f: y0 / ph + 0.5 });
  x.save();
  x.scale(pv, ph);
  x.strokeStyle = x.fillStyle; x.lineWidth = 1; x.lineCap = 'round'; x.lineJoin = 'round';
  x.stroke(p);
  x.restore();
}

// The printed coronet, in shares of its height from the middle of its foot [R] N and F: narrower than the Datejust's applied one, with small balls.
const CREST = {
  balls: [[0, 0.952], [0.205, 0.9], [0.362, 0.752]], r: 0.049, neck: 0.021,
  valleys: [[0.055, 0.29], [0.155, 0.275]], base: [0.187, 0.118], lens: { x: 0.142, y: 0.105, up: 0.158, low: 0.05 },
};
export function drawCrest(x, cx, foot, h, w = null, fat = 0) {
  const { balls, valleys, base, lens } = CREST, all = [...balls.slice(1).reverse().map(([a, b]) => [-a, b]), ...balls];
  const low = [[-base[0], base[1]], [-valleys[1][0], valleys[1][1]], [-valleys[0][0], valleys[0][1]], valleys[0], valleys[1], base], k = w ? w / (0.82 * h) : 1, r = CREST.r + fat / 2, neck = CREST.neck + fat;
  x.save(); x.translate(cx, foot); x.scale(h * k, h);
  x.beginPath();
  x.moveTo(...low[0]);
  all.forEach(([bx, by], i) => { x.lineTo(bx - neck, by); x.lineTo(bx + neck, by); x.lineTo(...low[i + 1]); });
  x.quadraticCurveTo(base[0] - 0.015, 0.055, 0.11, 0.022); x.quadraticCurveTo(0, -0.022, -0.11, 0.022); x.quadraticCurveTo(-base[0] + 0.015, 0.055, ...low[0]);
  x.closePath(); x.fill();
  for (const [bx, by] of all) { x.beginPath(); x.ellipse(bx, by, r / k, r, 0, 0, TAU); x.fill(); }
  x.globalCompositeOperation = 'destination-out';
  x.beginPath(); x.moveTo(-lens.x, lens.y); x.quadraticCurveTo(0, 2 * lens.up - lens.y, lens.x, lens.y); x.quadraticCurveTo(0, 2 * lens.low - lens.y, -lens.x, lens.y); x.closePath(); x.fill();
  x.restore();
}

export default (size) => {
  const { D } = size, own = (name, value) => size.own('dial', name, value);
  // left and right edge of each letter, mm; the foot of the line and its height
  const ROLEX = own('ROLEX', { foot: 4.835, cap: 0.965, bold: 0.255, at: [-3.11, -2.005, -1.74, -0.67, -0.38, 0.54, 0.755, 1.775, 1.95, 3.1] });
  const LINES = own('LINES', [
    { text: 'OYSTERPERPETUAL', y: [4.055, 4.695], pv: 0.135, ph: 0.108, at: [-5.065, -4.49, -4.46, -3.87, -3.765, -3.2, -3.09, -2.55, -2.44, -1.915, -1.79, -1.19, -0.795, -0.175, -0.125, 0.4,
      0.53, 1.125, 1.215, 1.835, 1.885, 2.405, 2.505, 3.04, 3.13, 3.725, 3.805, 4.48, 4.59, 5.06] },
    { text: 'EXPLORER', y: [3.145, 3.895], pv: 0.132, ph: 0.122, at: [-3.075, -2.425, -2.32, -1.615, -1.515, -0.79, -0.72, -0.11, -0.12, 0.61, 0.67, 1.42, 1.535, 2.18, 2.27, 3.03] },
    { text: 'SUPERLATIVECHRONOMETER', y: [-5.25, -4.65], pv: 0.088, ph: 0.092, at: [-4.76, -4.405, -4.345, -3.97, -3.895, -3.52, -3.45, -3.12, -3.01, -2.645, -2.565, -2.27, -2.215, -1.8, -1.79, -1.455,
      -1.38, -1.28, -1.215, -0.81, -0.745, -0.415, -0.105, 0.25, 0.335, 0.72, 0.805, 1.17, 1.23, 1.6, 1.7, 2.08, 2.165, 2.535, 2.62, 3.055, 3.14, 3.47, 3.555, 3.885, 3.96, 4.295, 4.395, 4.755] },
    { text: 'OFFICIALLYCERTIFIED', y: [-6.158, -5.558], pv: 0.088, ph: 0.092, at: [-3.665, -3.3, -3.215, -2.89, -2.785, -2.47, -2.36, -2.26, -2.18, -1.825, -1.735, -1.635, -1.55, -1.13, -1.06, -0.765, -0.675, -0.39,
      -0.34, 0.03, 0.305, 0.66, 0.75, 1.075, 1.185, 1.555, 1.605, 1.94, 2.02, 2.12, 2.22, 2.54, 2.645, 2.745, 2.85, 3.18, 3.29, 3.66] },
  ]);
  const CORONET = own('CORONET', { foot: 5.945, h: 1.95 });
  // SWISS and MADE stand on the circle `foot` with their feet outward: x of each letter's edges.
  const EDGE = own('EDGE', { text: 'SWISSMADE', foot: 13.665, cap: 0.35, pv: 0.078, ph: 0.07,
    at: [-2.53, -2.14, -2.1, -1.585, -1.572, -1.462, -1.425, -1.035, -0.99, -0.61, 0.61, 1.115, 1.17, 1.645, 1.665, 2.115, 2.145, 2.55] });
  const EDGE_CORONET = own('EDGE_CORONET', { x: 0.012, foot: -13.655, h: 0.68, w: 0.7 });
  const TICK = own('TICK', { w: 0.108, five: 0.188, cut: 13.12 });      // widths of the minute and the hour marks, and where the marks 29 and 31 stop
  // The letters of the rehaut: how far up the wall and how wide against the wordmark's cap heights, mm, and the coronet at 12 [R] F.
  const RING = own('RING', { cap: 0.84, wide: 0.77, bold: 0.125, crest: [0.89, 1.02] });
  const TICKS = Array.from({ length: 60 }, (_, i) => i).filter((i) => i !== 30);

  /** All of the print, in the fill colour that is set. */
  function paintPrint(x) {
    for (const i of TICKS) {
      const w = i % 5 ? TICK.w : TICK.five, r1 = i === 29 || i === 31 ? TICK.cut : D.trackR1;
      x.save(); x.rotate(-i * 6 * DEG); x.beginPath(); x.roundRect(-w / 2, D.trackR0, w, r1 - D.trackR0, 0.03); x.fill(); x.restore();
    }
    [...'ROLEX'].forEach((ch, i) => serif(x, ch, ROLEX.at[2 * i], ROLEX.at[2 * i + 1], ROLEX.foot, ROLEX.cap, ROLEX.bold));
    for (const L of LINES) [...L.text].forEach((ch, i) => pen(x, SANS[ch], L.at[2 * i], L.at[2 * i + 1], L.y[0], L.y[1], L.pv, L.ph));
    [...EDGE.text].forEach((ch, i) => {
      const a = EDGE.at[2 * i], b = EDGE.at[2 * i + 1], half = (b - a) / 2;
      x.save(); x.rotate(Math.asin((a + b) / 2 / (EDGE.foot - EDGE.cap / 2))); x.translate(0, -EDGE.foot); pen(x, SANS[ch], -half, half, 0, EDGE.cap, EDGE.pv, EDGE.ph); x.restore();
    });
    drawCrest(x, 0, CORONET.foot, CORONET.h);
    drawCrest(x, EDGE_CORONET.x, EDGE_CORONET.foot, EDGE_CORONET.h, EDGE_CORONET.w, 0.014);      // so small, its prongs are thicker [R] N
  }
  /** One character of the rehaut, round the origin; '*' is the coronet. */
  function ringLetter(x, ch) {
    if (ch === '*') { const [w, h] = RING.crest; drawCrest(x, 0, -h / 2, h, w); return; }
    const half = SERIF[ch][0] * RING.wide / 2;
    serif(x, ch, -half, half, -RING.cap / 2, RING.cap, RING.bold);
  }
  return { paintPrint, ringLetter, ticks: TICKS.length };
};

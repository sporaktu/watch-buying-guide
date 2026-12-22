// The marks this watch carries in more than one place, each drawn by eye from the maker's pictures (no picture, font file
// or traced outline is used): the omega, the wordmark as one joined piece (the dial) and as separate letters (clasp,
// crown side, movement), and the Seamaster script as a pen line. Pure figures, no three.js.
//
// A shape is { outline: [[x, y], ...], holes: [[[x, y], ...], ...] }, anticlockwise outline, millimetres at the size
// the dial carries it. Scale it with scaled(). All y are measured up from the mark's own baseline, x from its middle.

const TAU = Math.PI * 2;
const ring = (cx, cy, r, n = 48, ry = r) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(TAU * i / n), cy + ry * Math.sin(TAU * i / n)]);
const arcPts = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * TAU / 360; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

/** A smooth curve through points (centripetal in feel, uniform Catmull-Rom), `n` steps a span. */
export function smoothLine(pts, n = 6) {
  const out = [], at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  out.push(at(pts.length - 1).slice());
  return out;
}

// --- the omega: 2.06 wide over its feet, 1.69 high. A bow of two part-ellipses (thick at the sides, thin at the top)
// that sweeps in to two slanting feet ---
const bez = (p, q, r, t, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [0, 1].map(j => v * v * v * p[j] + 3 * v * v * u * q[j] + 3 * v * u * u * r[j] + u * u * u * t[j]); });
export const OMEGA = (() => {
  const quarter = (rx, ry, n) => Array.from({ length: n + 1 }, (_, i) => [rx * Math.cos(TAU / 4 * i / n), 0.93 + ry * Math.sin(TAU / 4 * i / n)]);
  const right = [[0.19, 0], [0.915, 0], [1.03, 0.255], [0.74, 0.262], ...bez([0.727, 0.29], [0.88, 0.47], [0.995, 0.7], [0.995, 0.93], 10), ...quarter(0.995, 0.76, 18).slice(1)];
  const rightIn = [...quarter(0.616, 0.55, 16).reverse(), ...bez([0.616, 0.93], [0.616, 0.62], [0.42, 0.34], [0.185, 0.15], 10).slice(1)];
  const flip = (l) => l.map(([x, y]) => [-x, y]).reverse();
  return { outline: [...right, ...flip(right).slice(1), ...flip(rightIn), ...rightIn.slice(1)], holes: [] };
})();
export const OMEGA_SIZE = { width: 2.06, height: 1.69 };

// --- the wordmark. Letters stand on y = 0 and are 1.09 high (the points of M and A) or 1.02 (E); O and G 1.08 ---
const px = (list) => list.map(([x, y]) => [(x - 748) / 216, (725 - y) / 216]);   // the grid the letters were drawn on
const O = { outline: ring(-2.199, 0.509, 0.542, 56), holes: [ring(-2.199, 0.509, 0.331, 44)] };
const M_SEP = { outline: px([[400, 725], [485, 491], [500, 491], [542, 597], [584, 491], [599, 491], [684, 725], [646, 725], [592, 578], [552, 680], [532, 680], [492, 578], [438, 725]]).reverse(), holes: [] };
const E_SEP = { outline: px([[712, 725], [848, 725], [848, 680], [757, 680], [757, 637], [838, 637], [838, 592], [757, 592], [757, 548], [848, 548], [848, 505], [712, 505]]), holes: [] };
const G_SHAPE = (() => {
  const cx = 1.176, cy = 0.509, ro = 0.542, ri = 0.331;
  const outer = arcPts(cx, cy, ro, 38, 348, 44), inner = arcPts(cx, cy, ri, 336, 38, 36);
  return { outline: [...outer, [cx + 0.542, 0.58], [cx - 0.01, 0.58], [cx - 0.01, 0.372], ...inner.slice(0)], holes: [] };
})();
const A_SHAPE = { outline: px([[1125, 725], [1160, 725], [1180, 680], [1315, 680], [1336, 725], [1378, 725], [1256, 491], [1239, 491]]), holes: [px([[1247, 582], [1222, 637], [1272, 637]])] };
const bar = (x0, y0, x1, y1) => ({ outline: px([[x0, y1], [x1, y1], [x1, y0], [x0, y0]]), holes: [] });
// joined: the dial's applied piece. Its M runs into the foot of the E, and thin bars tie O to M, E to G and G to A
const ME = { outline: px([[400, 725], [435, 725], [492, 608], [533, 725], [551, 725], [597, 608], [640, 725], [848, 725], [848, 680], [757, 680], [757, 637], [890, 637], [890, 592], [757, 592], [757, 548], [848, 548], [848, 505], [712, 505], [712, 680], [672, 680], [604, 491], [590, 491], [542, 597], [500, 491], [485, 491]]), holes: [] };
export const WORDMARK_JOINED = [O, bar(384, 592, 446, 637), ME, G_SHAPE, bar(1112, 600, 1190, 645), A_SHAPE];
export const WORDMARK_SIZE = { width: 5.66, height: 1.09 };

/** The five letters apart, each with its own left and right edge, for engraving: [{ shape, x0, x1 }]. */
export const LETTERS = [O, M_SEP, E_SEP, G_SHAPE, A_SHAPE].map(shape => { const xs = shape.outline.map(p => p[0]); return { shape, x0: Math.min(...xs), x1: Math.max(...xs) }; });

/** OMEGA in separate letters, `width` wide over all with even gaps, on the baseline, centred: a list of shapes. */
export function wordmarkSpaced(width, gapShare = 0.06) {
  const solid = LETTERS.reduce((s, l) => s + l.x1 - l.x0, 0), k = width * (1 - 4 * gapShare) / solid, gap = width * gapShare;
  let x = -width / 2;
  return LETTERS.map(l => { const dx = x - l.x0 * k; x += (l.x1 - l.x0) * k + gap; return scaled(l.shape, k, dx, 0); });
}

/** A shape scaled by k (and kx across, if given) and moved. */
export function scaled(shape, k, dx = 0, dy = 0, kx = k) {
  const f = (l) => l.map(([x, y]) => [x * kx + dx, y * k + dy]);
  return { outline: f(shape.outline), holes: shape.holes.map(f) };
}

/** Fill shapes on a canvas whose units are mm with +Y up (kit/type.js's mmCanvas). */
export function fillShapes(ctx, shapes) {
  ctx.beginPath();
  for (const s of shapes) for (const l of [s.outline, ...s.holes]) { l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
  ctx.fill('evenodd');
}

// --- the Seamaster script: pen strokes, 0.1 wide with round ends, 6.75 long over all, as it lies on the dial ---
const sp = (list) => list.map(([x, y]) => [(x - 955) / 258, 5 - (y - 80) / 257]);   // the grid it was drawn on: dial millimetres
const STROKES = [
  // S
  [[407, 182], [407, 150], [388, 118], [345, 96], [285, 90], [225, 103], [184, 130], [167, 166], [180, 202], [218, 228], [265, 241], [306, 256], [332, 284], [334, 314], [312, 345], [270, 366], [212, 373], [152, 362], [112, 334], [94, 300], [98, 268]],
  // e, running on into a
  [[382, 298], [428, 274], [500, 242], [552, 220], [574, 200], [560, 178], [520, 170], [480, 184], [452, 216], [441, 254], [452, 292], [480, 313], [515, 315], [556, 299], [604, 268]],
  // a: the bowl, then the stem and its tail into m
  [[740, 196], [712, 174], [680, 172], [645, 196], [619, 236], [609, 276], [624, 308], [658, 318], [692, 298], [726, 248], [766, 172]],
  [[766, 172], [735, 226], [711, 278], [710, 308], [734, 317], [764, 300], [800, 262]],
  // m
  [[779, 316], [812, 254], [858, 172]],
  [[800, 262], [848, 216], [892, 180], [926, 171], [940, 186], [928, 218], [868, 316]],
  [[916, 238], [968, 190], [1010, 171], [1032, 184], [1020, 222], [990, 272], [984, 302], [1004, 318], [1040, 300], [1088, 268]],
  // a
  [[1212, 196], [1186, 174], [1154, 172], [1120, 196], [1094, 236], [1084, 276], [1099, 308], [1132, 318], [1166, 298], [1200, 248], [1239, 172]],
  [[1239, 172], [1206, 234], [1180, 288], [1184, 316], [1210, 304], [1246, 266], [1302, 206], [1366, 142]],
  // s, and across into t
  [[1337, 174], [1352, 208], [1376, 240], [1378, 278], [1350, 308], [1306, 318], [1262, 298]],
  [[1376, 262], [1404, 258], [1430, 234]],
  // t and its bar
  [[1528, 72], [1490, 150], [1442, 224], [1408, 280], [1404, 308], [1426, 320], [1462, 304], [1520, 270]],
  [[1434, 138], [1552, 138]],
  // e, running up into r
  [[1520, 270], [1562, 254], [1622, 226], [1660, 204], [1654, 180], [1614, 169], [1570, 182], [1538, 216], [1524, 256], [1536, 296], [1572, 316], [1622, 312], [1668, 296], [1704, 262], [1736, 208], [1776, 134]],
  [[1754, 174], [1790, 194], [1813, 210], [1796, 246], [1770, 288], [1776, 314], [1800, 318], [1828, 296], [1860, 268]],
];
export const SCRIPT_PEN = 0.1;
export const SCRIPT = STROKES.map(s => smoothLine(sp(s), 6));

/** Draw the script on a canvas in dial millimetres (+Y up), in the current strokeStyle. */
export function strokeScript(ctx, pen = SCRIPT_PEN) {
  ctx.save(); ctx.lineWidth = pen; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of SCRIPT) { ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
  ctx.restore();
}

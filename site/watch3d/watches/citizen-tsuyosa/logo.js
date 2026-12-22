// CITIZEN, the maker's name in its own serif letters, as outlines: for the dial, the back's ring, the rotor and the clasp. Plain
// data and maths. Traced off the straightened front picture at 170 px/mm (ref/crops/logo-a.png); corners carry a radius where the
// serifs run into the stems.
import { roundPoly } from '../../kit/geo.js';

const X0 = 775, FOOT = 322, CAP = 233;      // the picture's pixels: the name's middle, its baseline and its capitals' height
const S = 6, B = 18;                        // corner radii: serif ends, brackets
const I = (a, b, l, r) => [[a, 89], [a, 111], [l, 111, B], [l, 300, B], [a, 300], [a, 322], [b, 322], [b, 300], [r, 300, B], [r, 111, B], [b, 111], [b, 89]];
const POLY = [
  I(321, 427, 354, 394),
  [[448, 89], [450, 153], [471, 153], [480, 112, 22], [528, 112], [528, 300, B], [493, 300], [493, 322], [606, 322], [606, 300], [571, 300, B], [571, 112], [618, 112, 22], [627, 153], [648, 153], [650, 89]],
  I(670, 775, 705, 744),
  [[810, 89], [811, 153], [830, 153], [842, 112, 24], [936, 112, 2], [804, 308], [804, 322], [983, 322], [990, 257], [969, 257], [957, 300, 24], [861, 300, 2], [987, 106], [985, 89]],
  [[1015, 89], [1015, 111], [1044, 111, 16], [1044, 300, 16], [1015, 300], [1015, 322], [1203, 322], [1208, 257], [1187, 257], [1174, 300, 24], [1084, 300, 3], [1084, 213, 3], [1138, 213, 18],
    [1145, 243], [1165, 243], [1165, 157], [1145, 157], [1138, 187, 18], [1084, 187, 3], [1084, 112, 3], [1168, 112, 24], [1182, 153], [1203, 153], [1203, 89]],
  [[1237, 89], [1237, 109], [1263, 109, 16], [1263, 300, 16], [1236, 300], [1236, 322], [1320, 322], [1320, 300], [1290, 300, 16], [1290, 148, 2], [1412, 326], [1437, 326], [1437, 109, 16], [1467, 109], [1467, 89],
    [1380, 89], [1380, 109], [1411, 109, 16], [1411, 243, 2], [1302, 89]],
];
// C: a closed curve through these points; its two ends are cut square, so they are given as corners.
const C = [
  [[297, 104], [250, 88], [203, 82], [150, 93], [110, 126], [88, 170], [83, 207], [90, 250], [113, 290], [152, 318], [207, 329], [252, 322], [290, 308], [299, 272]],
  [[279, 270], [263, 293], [238, 307], [210, 311], [176, 299], [150, 270], [138, 235], [136, 200], [142, 160], [158, 128], [185, 108], [215, 104], [245, 112], [265, 130], [276, 153], [297, 153]],
];
/** A smooth line through points (Catmull-Rom), n steps between two. */
const curve = (p, n = 5) => {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  }
  return [...out, p[p.length - 1]];
};
const unit = (p) => [(p[0] - X0) / CAP, (FOOT - p[1]) / CAP];
/** The seven letters as closed outlines, x to the right and y up, in capital heights; the feet at y = 0, the name's middle at x = 0. */
export const NAME = [[...curve(C[0]), ...curve(C[1])], ...POLY.map(p => roundPoly(p, S, 3))].map(l => l.map(unit));
/** The whole name's width in capital heights. */
export const NAME_W = (1467 - 83) / CAP;

/** Fills the name on a 2D context whose y runs up: capitals `cap` tall, the middle of the name's foot at (x, y). */
export function drawName(ctx, cap, x = 0, y = 0) {
  ctx.beginPath();
  for (const l of NAME) { l.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](x + p[0] * cap, y + p[1] * cap)); ctx.closePath(); }
  ctx.fill();
}

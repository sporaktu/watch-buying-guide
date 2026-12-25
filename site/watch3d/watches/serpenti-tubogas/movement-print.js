// What is written on the automatic's back and movement, as flat shapes: no canvas, so it stays sharp. Lists of contours [{ outer, holes }]
// in mm, +Y up, made with the Octo's letters (the same maker's): its BVLGARI capitals and its one-stroke alphabet, and here the strokes that
// alphabet lacks. Everything reads the right way round looking along -Z; the back plate mirrors it (place, behind).
import { wordmark, letters, place } from '../octo-finissimo/logo.js';

const { PI, cos, sin, hypot, atan2 } = Math, DEG = PI / 180;
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * cos(a), cy + ry * sin(a)]; });

/** A line w wide through the points: a quad for each step and a round at each bend. closed: back to the first point. */
export function line(p, w, closed = false) {
  const out = [], n = p.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = p[i], b = p[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2;
    out.push({ outer: [[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]], holes: [] });
    if (closed || i < m - 1) out.push({ outer: arc(b[0], b[1], w / 2, w / 2, 0, 324, 9), holes: [] });
  }
  return out;
}
const poly = (...outer) => ({ outer, holes: [] });
const each = (c, f) => c.map(({ outer, holes }) => ({ outer: outer.map(f), holes: holes.map((h) => h.map(f)) }));
export const moved = (c, dx, dy) => each(c, ([x, y]) => [x + dx, y + dy]);

// The letters the Octo's alphabet lacks: [width, strokes], on a capital height of 1 from the foot.
const OWN = {
  N: [0.62, [[0, 0], [0, 1], [0.62, 0], [0.62, 1]]],
  U: [0.62, [[0, 1], [0, 0.31], ...arc(0.31, 0.31, 0.31, 0.31, 180, 360), [0.62, 1]]],
  K: [0.62, [[0, 0], [0, 1]], [[0.58, 1], [0, 0.4]], [[0.2, 0.6], [0.62, 0]]],
  u: [0.42, [[0, 0.72], [0, 0.22], ...arc(0.2, 0.22, 0.2, 0.22, 180, 330), [0.42, 0.3]], [[0.42, 0.72], [0.42, 0]]],
  2: [0.52, [...arc(0.26, 0.72, 0.25, 0.28, 165, -35), [0, 0], [0.53, 0]]],
  7: [0.52, [[0, 1], [0.52, 1], [0.3, 0.5], [0.17, 0]]],
};
/** One letter, centred: { contours, width }. */
function pen(ch, cap, w) {
  if (!OWN[ch]) { const l = letters(ch, cap, { w }); return { contours: l.list[0].contours, width: l.width }; }
  const [wide, ...strokes] = OWN[ch]; return { contours: strokes.flatMap((s) => line(s.map(([x, y]) => [(x - wide / 2) * cap, (y - 0.5) * cap]), w * cap)), width: wide * cap };
}
/** A word as letters with their middles along a line `wide` mm long over all: [{ at, contours }]. */
export function word(text, cap, wide, { w = 0.13, space = 0.5 } = {}) {
  const l = [...text].map((ch) => (ch === ' ' ? null : pen(ch, cap, w))), ink = l.reduce((s, q) => s + (q ? q.width : space * cap), 0), gap = (wide - ink) / (text.length - 1);
  let x = -wide / 2; const out = []; for (const q of l) { const a = q ? q.width : space * cap; if (q) out.push({ at: x + a / 2, contours: q.contours }); x += a + gap; } return out;
}
/** BVLGARI as such a word. */
export function bvlgari(cap, wide) {
  const at = [0, 1.52, 3.31, 4.6, 6.35, 8.22, 10.08, 99], k = wide / 10.5, list = at.slice(0, 7).map(() => []);           // where each letter starts, in capital heights (logo.js)
  for (const c of wordmark(cap, { width: wide })) { const x = c.outer.reduce((s, p) => s + p[0], 0) / c.outer.length / k + 5.25; list[at.findIndex((_, i) => x < at[i + 1] - 0.05)].push(c); }
  return list.map((c, i) => { const xs = c.flatMap((q) => q.outer.map((p) => p[0])), m = (Math.min(...xs) + Math.max(...xs)) / 2; return { at: m, contours: moved(c, -m, 0), i }; });
}
/** A word in a straight line round (x, y). */
export const straight = (list, x, y) => list.flatMap((l) => moved(l.contours, x + l.at, y));
/** A word round the origin on a circle of radius r, its middle `mid` degrees clockwise from 12; low: read along the bottom, tops inwards. */
export const round = (list, r, mid, low = false) => list.flatMap((l) => { const a = mid + (low ? -1 : 1) * l.at / r / DEG; return place(l.contours, { x: r * sin(a * DEG), y: r * cos(a * DEG), turn: -a + (low ? 180 : 0) }); });

// ---- the marks on the plate, drawn after the maker's picture as far as they can be read, each about 0.95 mm high round its own middle
/** The star with a P in it. */
export function star() {
  const p = Array.from({ length: 10 }, (_, i) => { const a = i * 36 * DEG, r = i % 2 ? 0.2 : 0.49; return [r * sin(a), r * cos(a) - 0.04]; });
  return [...line(p, 0.028, true), ...line([[-0.07, -0.17], [-0.03, 0.11], [0.05, 0.12], [0.1, 0.07], [0.08, 0], [0.02, -0.03], [-0.045, -0.02]], 0.045)];
}
/** A pair of scales in an eight-sided frame. */
export function scales() {
  const x = 0.46, y = 0.47, c = 0.24, out = line([[-x + c, y], [x - c, y], [x, y - c], [x, -y + c], [x - c, -y], [-x + c, -y], [-x, -y + c], [-x, y - c]], 0.036, true);
  out.push(...line([[-0.24, 0.36], [0.24, 0.36]], 0.03), ...line([[0, 0.22], [0, -0.36]], 0.05), ...line([[-0.2, -0.32], [0.2, -0.32]], 0.03), ...line([[-0.17, -0.4], [0.17, -0.4]], 0.05), ...line([[-0.38, 0.17], [-0.2, 0.27], [0, 0.24], [0.2, 0.27], [0.38, 0.17]], 0.045));
  for (const s of [-1, 1]) {
    out.push(...line([[s * 0.24, 0.24], [s * 0.37, -0.12]], 0.03), ...line([[s * 0.24, 0.24], [s * 0.14, -0.12]], 0.03), poly(...(s > 0 ? (l) => l : (l) => l.reverse())([[s * 0.38, -0.12], [s * 0.13, -0.12], [s * 0.18, -0.21], [s * 0.33, -0.21]])));
    for (let i = 0; i < 4; i++) out.push(...line([[s * 0.46, 0.14 - i * 0.12], [s * 0.38, 0.14 - i * 0.12]], 0.035));
  }
  return out;
}
/** A dog's head looking left, in a six-sided frame. */
export function dog() {
  const out = line([[-0.29, 0.46], [0.21, 0.445], [0.56, -0.015], [0.21, -0.446], [-0.04, -0.46], [-0.515, -0.17], [-0.53, 0.19]], 0.036, true);
  out.push({ outer: [[-0.46, 0.13], [-0.36, 0.2], [-0.3, 0.12], [-0.2, 0.06], [-0.28, -0.02], [-0.38, 0]], holes: [] });                                                        // brow and nose
  out.push({ outer: [[-0.42, -0.06], [-0.3, -0.05], [-0.16, -0.1], [-0.05, -0.03], [0.02, -0.16], [0.12, -0.18], [0.16, -0.3], [0.05, -0.38], [-0.04, -0.33], [-0.12, -0.2], [-0.27, -0.16]], holes: [] });      // the muzzle's underside
  out.push(...line([[-0.3, 0.2], [-0.16, 0.32], [0.04, 0.35], [0.2, 0.28], [0.32, 0.12], [0.38, -0.02]], 0.05), ...line([[-0.2, 0.26], [-0.1, 0.1]], 0.05), ...line([[-0.06, 0.31], [-0.02, 0.1], [0.04, 0]], 0.045), ...line([[0.06, 0.32], [0.09, 0.14]], 0.045), ...line([[0.16, 0.28], [0.18, 0.12], [0.14, 0.02]], 0.045));
  for (let i = 0; i < 4; i++) out.push(...line([[0.4 - i * 0.075, -0.06 - i * 0.09], [0.29 - i * 0.05, 0.0 - i * 0.085]], 0.045));
  return out;
}
// The square of dots as the picture shows it, fourteen by fourteen; it is there as a pattern.
const DOTS = ['#.#.#...#.#.#.', '#.##.....#####', '#.#..#..####..', '###..#.#.#...#', '#..#.###......', '##..#####....#', '#...##.##..##.', '#...##....#.##', '#.###...#.....', '#####..#..#.##', '#####.###.#.#.', '####.#..#..#.#', '#..#.#....##..', '##############'];
/** The square, `size` mm wide, round its own middle: one bar for each run of dots. */
export function dots(size) {
  const n = DOTS.length, k = size / n, out = [];
  DOTS.forEach((row, j) => { for (let i = 0; i < n; i++) if (row[i] === '#') { let e = i; while (row[e + 1] === '#') e++; const x0 = i * k - size / 2, x1 = (e + 1) * k - size / 2, y1 = size / 2 - j * k, y0 = y1 - k; out.push(poly([x0, y0 - 0.002], [x1, y0 - 0.002], [x1, y1 + 0.002], [x0, y1 + 0.002])); i = e; } });
  return out;
}
export const angleOf = (x, y) => atan2(x, y) / DEG;

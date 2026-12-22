// The lettering of the GM-2110D as outlines: one squared, wide alphabet drawn for this watch from Casio's front picture and the case
// back (the G-SHOCK mark, CASIO and every other word on it are of that family). The same outlines are cut into steel (bezel,
// back, clasp) and filled on canvases (the dial), so a word is the same wherever it stands. No three.js here.
//
//   word(text, { cap, w, t, r, gap, fit }) -> [{ outer, holes }]  outlines in mm, centred on the origin, reading along +X
//     cap  height of the capitals, mm;  w  width of a full letter, t  thickness of a stroke, r  outer corner radius, gap  between
//     letters: all four as shares of cap;  fit  a total width in mm: the gaps are changed to meet it
//   curve(list, R, deg, inward) -> the same, bent round a circle about the origin: standing on it at clock angle deg (0 at 12),
//     tops outwards, or inwards when inward is set (for words along the bottom)
//   move(list, x, y, deg)   turned clockwise by deg, then moved
//   fillWord(ctx, list)     fills them on a canvas whose units are mm (kit/type.js mmCanvas)
//   STYLE                   the proportions measured for each word on the watch
import { roundPoly } from '../../kit/geo.js';

export const STYLE = {   // [R] FRONT and the case-back pictures
  mark: { w: 1.22, t: 0.24, r: 0.3, gap: 0.12 },         // G-SHOCK and PROTECTION on the bezel, G-SHOCK on the dial and the clasp
  casio: { w: 1.06, t: 0.165, r: 0.26, gap: 0.12 },      // CASIO
  button: { w: 0.98, t: 0.16, r: 0.26, gap: 0.17 },      // ADJUST, LIGHT, MODE, START
  small: { w: 0.8, t: 0.165, r: 0.2, gap: 0.16 },        // WR 20BAR, DST, HND, MUTE, ALM, SIG, the days
  back: { w: 0.68, t: 0.12, r: 0.2, gap: 0.2 },          // the rings of the case back
  shield: { w: 1.02, t: 0.19, r: 0.26, gap: 0.12 },      // SHOCK RESIST in the shield
};

const box = (x0, y0, x1, y1, r = 0) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];
/** Outline of one letter, cap height 1, left edge at 0: { a: advance, o: outer, h: holes }; points [x, y, corner radius]. */
function glyph(ch, W, t, R) {
  const m = 0.5, i = Math.max(0.03, R - t), n = 0.012, lo = m - t / 2, hi = m + t / 2, q = 0.33;
  switch (ch) {
    case ' ': return { a: 0.45 * W, o: null, h: [] };
    case '-': return { a: 0.66 * W, o: box(0.05, lo, 0.61 * W, hi, n), h: [] };
    case '.': return { a: t * 1.05, o: box(0, 0, t * 1.05, t * 1.05, n), h: [] };
    case "'": return { a: t, o: box(0, 0.68, t, 1, n), h: [] };
    case 'O': case '0': return { a: W, o: box(0, 0, W, 1, R), h: [box(t, t, W - t, 1 - t, i)] };
    case 'D': return { a: W, o: [[0, 0, n], [W, 0, R], [W, 1, R], [0, 1, n]], h: [[[t, t, n], [W - t, t, i], [W - t, 1 - t, i], [t, 1 - t, n]]] };
    case 'C': return { a: W, o: [[W, 0.66, n], [W, 1, R], [0, 1, R], [0, 0, R], [W, 0, R], [W, 0.34, n], [W - t, 0.34, n], [W - t, t, i], [t, t, i], [t, 1 - t, i], [W - t, 1 - t, i], [W - t, 0.66, n]], h: [] };
    case 'G': return { a: W, o: [[W, 0.69, n], [W, 1, R], [0, 1, R], [0, 0, R], [W, 0, R], [W, 0.56, n], [W * 0.5, 0.56, n], [W * 0.5, 0.56 - t * 0.92, n], [W - t, 0.56 - t * 0.92, n], [W - t, t, i], [t, t, i], [t, 1 - t, i], [W - t, 1 - t, i], [W - t, 0.69, n]], h: [] };
    case 'S': return { a: W, o: [[W, 0.7, n], [W, 1, R], [0, 1, R], [0, lo, R], [W - t, lo, i], [W - t, t, i], [t, t, i], [t, 0.3, n], [0, 0.3, n], [0, 0, R], [W, 0, R], [W, hi, R], [t, hi, i], [t, 1 - t, i], [W - t, 1 - t, i], [W - t, 0.7, n]], h: [] };
    case '5': return { a: W, o: [[W, 1 - t, n], [W, 1, n], [0, 1, n], [0, lo, n], [W - t, lo, i], [W - t, t, i], [t, t, i], [t, 0.27, n], [0, 0.27, n], [0, 0, R], [W, 0, R], [W, hi, R], [t, hi, n], [t, 1 - t, n]], h: [] };
    case '2': return { a: W, o: [[0, 0.7, n], [t, 0.7, n], [t, 1 - t, i], [W - t, 1 - t, i], [W - t, hi, i], [0, hi, R], [0, 0, n], [W, 0, n], [W, t, n], [t, t, n], [t, lo, i], [W, lo, R], [W, 1, R], [0, 1, R]], h: [] };
    case '6': return { a: W, o: [[W, 0.74, n], [W, 1, R], [0, 1, R], [0, 0, R], [W, 0, R], [W, hi, R], [t, hi, n], [t, 1 - t, i], [W - t, 1 - t, i], [W - t, 0.74, n]], h: [box(t, t, W - t, lo, i)] };
    case '1': return { a: 0.24 + t, o: [[0.24, 0, n], [0.24 + t, 0, n], [0.24 + t, 1, n], [0.2, 1, n], [0, 0.8, n], [0, 0.8 - t * 1.05, n], [0.24, 0.93 - t * 0.6, n]], h: [] };
    case 'I': return { a: t, o: box(0, 0, t, 1, n), h: [] };
    case 'H': return { a: W, o: [[0, 0, n], [t, 0, n], [t, lo, n], [W - t, lo, n], [W - t, 0, n], [W, 0, n], [W, 1, n], [W - t, 1, n], [W - t, hi, n], [t, hi, n], [t, 1, n], [0, 1, n]], h: [] };
    case 'K': return { a: W * 1.02, o: [[0, 0, n], [t, 0, n], [t, 0.5 - t * 0.56, n], [0.3 * W + t * 0.2, 0.5 - t * 0.56, n], [W - 1.28 * t, 0, n], [W * 1.02, 0, n], [0.3 * W + t * 1.25, 0.51, n], [W, 1, n], [W - 1.28 * t, 1, n], [0.3 * W + t * 0.2, 0.5 + t * 0.56, n], [t, 0.5 + t * 0.56, n], [t, 1, n], [0, 1, n]], h: [] };
    case 'L': return { a: W * 0.86, o: [[0, 0, n], [W * 0.86, 0, n], [W * 0.86, t, n], [t, t, n], [t, 1, n], [0, 1, n]], h: [] };
    case 'T': return { a: W * 0.96, o: [[W * 0.48 - t / 2, 0, n], [W * 0.48 + t / 2, 0, n], [W * 0.48 + t / 2, 1 - t, n], [W * 0.96, 1 - t, n], [W * 0.96, 1, n], [0, 1, n], [0, 1 - t, n], [W * 0.48 - t / 2, 1 - t, n]], h: [] };
    case 'E': return { a: W * 0.92, o: [[0, 0, n], [W * 0.92, 0, n], [W * 0.92, t, n], [t, t, n], [t, lo, n], [W * 0.86, lo, n], [W * 0.86, hi, n], [t, hi, n], [t, 1 - t, n], [W * 0.92, 1 - t, n], [W * 0.92, 1, n], [0, 1, n]], h: [] };
    case 'F': return { a: W * 0.88, o: [[0, 0, n], [t, 0, n], [t, lo, n], [W * 0.8, lo, n], [W * 0.8, hi, n], [t, hi, n], [t, 1 - t, n], [W * 0.88, 1 - t, n], [W * 0.88, 1, n], [0, 1, n]], h: [] };
    case 'P': return { a: W * 0.97, o: [[0, 0, n], [t, 0, n], [t, q, n], [W * 0.97, q, R], [W * 0.97, 1, R], [0, 1, n]], h: [[[t, q + t, n], [W * 0.97 - t, q + t, i], [W * 0.97 - t, 1 - t, i], [t, 1 - t, n]]] };
    case 'R': return { a: W, o: [[0, 0, n], [t, 0, n], [t, q, n], [W - t * 1.02, q, i], [W - t * 1.02, 0, n], [W, 0, n], [W, q + t * 0.3, R * 0.4], [W - t * 0.3, q + t * 0.55, n], [W, q + t * 0.85, R * 0.4], [W, 1, R], [0, 1, n]], h: [[[t, q + t, n], [W - t, q + t, i], [W - t, 1 - t, i], [t, 1 - t, n]]] };
    case 'B': return { a: W, o: [[0, 0, n], [W, 0, R], [W, m, R * 0.7], [W - t * 0.42, m + 0.02, n], [W - 0.03, m + 0.05, R * 0.6], [W - 0.03, 1, R], [0, 1, n]], h: [[[t, t, n], [W - t, t, i], [W - t, lo, i], [t, lo, n]], [[t, hi, n], [W - 0.03 - t, hi, i], [W - 0.03 - t, 1 - t, i], [t, 1 - t, n]]] };
    case 'U': return { a: W, o: [[0, 1, n], [0, 0, R], [W, 0, R], [W, 1, n], [W - t, 1, n], [W - t, t, i], [t, t, i], [t, 1, n]], h: [] };
    case 'J': return { a: W * 0.86, o: [[W * 0.86, 1, n], [W * 0.86 - t, 1, n], [W * 0.86 - t, t, i], [t, t, i], [t, 0.34, n], [0, 0.34, n], [0, 0, R], [W * 0.86, 0, R]], h: [] };
    case 'N': return { a: W, o: [[0, 0, n], [t, 0, n], [t, 0.74, n], [W - t * 1.1, 0, n], [W, 0, n], [W, 1, n], [W - t, 1, n], [W - t, 0.26, n], [t * 1.1, 1, n], [0, 1, n]], h: [] };
    case 'M': { const w = W * 1.14, c = w / 2; return { a: w, o: [[0, 0, n], [t, 0, n], [t, 0.72, n], [c - t * 0.45, 0.06, n], [c + t * 0.45, 0.06, n], [w - t, 0.72, n], [w - t, 0, n], [w, 0, n], [w, 1, n], [w - t * 1.25, 1, n], [c, 0.32, n], [t * 1.25, 1, n], [0, 1, n]], h: [] }; }
    case 'V': return { a: W, o: [[W / 2 - t * 0.6, 0, n], [W / 2 + t * 0.6, 0, n], [W, 1, n], [W - t * 1.12, 1, n], [W / 2, 0.24, n], [t * 1.12, 1, n], [0, 1, n]], h: [] };
    case 'W': { const w = W * 1.42, c = w / 2, b = w * 0.27; return { a: w, o: [[b - t * 0.55, 0, n], [b + t * 0.55, 0, n], [c, 0.72, n], [w - b - t * 0.55, 0, n], [w - b + t * 0.55, 0, n], [w, 1, n], [w - t * 1.05, 1, n], [w - b, 0.27, n], [c + t * 0.5, 1, n], [c - t * 0.5, 1, n], [b, 0.27, n], [t * 1.05, 1, n], [0, 1, n]], h: [] }; }
    case 'A': {
      const a = t * 1.16, s = W / 2 - t * 0.62, y0 = 0.19, y1 = y0 + t * 0.95, inner = (y) => a + (W / 2 - a) * y / 0.86;   // the inside edge of a leg meets the other at 0.86
      return { a: W, o: [[0, 0, n], [a, 0, n], [inner(y0), y0, n], [W - inner(y0), y0, n], [W - a, 0, n], [W, 0, n], [W - s, 1, n], [s, 1, n]], h: [[[inner(y1), y1, n], [W - inner(y1), y1, n], [W / 2, 0.86, n]]] };
    }
    default: throw new Error(`letters: no "${ch}" in this alphabet`);
  }
}

const dense = (p, scale, steps) => roundPoly(p.map(([x, y, r = 0]) => [x * scale, y * scale, r * scale]), 0, steps);
export function word(text, { cap = 1, w = 1, t = 0.17, r = 0.24, gap = 0.16, fit = 0, steps = 6 } = {}) {
  const list = [...text].map(ch => glyph(ch, w, t, r)), sum = list.reduce((a, g) => a + g.a, 0), n = list.length - 1;
  const g = fit && n > 0 ? (fit / cap - sum) / n : gap, total = sum + g * n, out = [];
  let x = -total / 2;
  for (const l of list) {
    const at = (p) => dense(p, cap, steps).map(([a, b]) => [a + x * cap, b - cap / 2]);
    if (l.o) out.push({ outer: at(l.o), holes: l.h.map(at) });
    x += l.a + g;
  }
  return out;
}
const each = (list, f) => list.map(({ outer, holes }) => ({ outer: outer.map(f), holes: holes.map(h => h.map(f)) }));
/** Long straight edges are cut up first, so that a wide word bends smoothly. */
const cut = (p, max) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / max)); return Array.from({ length: k }, (_, j) => [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); });
export function curve(list, R, deg = 0, inward = false, max = 0.3) {
  const d = deg * Math.PI / 180, s = inward ? -1 : 1;
  return each(list.map(({ outer, holes }) => ({ outer: cut(outer, max), holes: holes.map(h => cut(h, max)) })), ([x, y]) => { const a = d + s * x / R, r = R + s * y; return [r * Math.sin(a), r * Math.cos(a)]; });
}
export function move(list, x, y, deg = 0) {
  const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
  return each(list, ([a, b]) => [x + a * c + b * s, y - a * s + b * c]);
}
export function fillWord(ctx, list) {
  ctx.beginPath();
  for (const { outer, holes } of list) for (const p of [outer, ...holes]) { p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
  ctx.fill('evenodd');
}

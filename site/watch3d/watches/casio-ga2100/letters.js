// The watch's lettering as outlines: the square, wide capitals G-Shock, Casio and the case back use, drawn for this watch from
// Casio's pictures (the page carries only Jost, which is round). One set of shapes, set by weight and width, serves the words cut
// into the bezel (as geometry), the print on the dial (on a canvas) and the engraving on the back.
//
// A letter is [outline, ...holes] in units of the cap height, standing on y = 0 from x = 0; outlines run anticlockwise, holes
// clockwise. No three.js here.
import { roundPoly } from '../../kit/geo.js';

// v and t: thickness of the uprights and of the level strokes; r: the outer corners' radius; wide: a factor on every width.
export const STYLE = {
  logo: { v: 0.30, t: 0.22, r: 0.24, wide: 1.42 },      // G-SHOCK, PROTECTION [R]
  button: { v: 0.20, t: 0.17, r: 0.20, wide: 1.12 },    // ADJUST, LIGHT, MODE, START on the bezel [R]
  casio: { v: 0.15, t: 0.13, r: 0.22, wide: 1.22 },     // CASIO on the dial [R]
  print: { v: 0.17, t: 0.14, r: 0.20, wide: 1.02 },     // WR 20BAR, DST, HND, MUTE ALM SIG, the days [R]
  back: { v: 0.13, t: 0.12, r: 0.20, wide: 0.74 },      // the small lines on the back [R]
  guard: { v: 0.22, t: 0.19, r: 0.20, wide: 0.98 },     // CARBON CORE GUARD [R]
};
const WIDTH = { I: 0, '-': 0.5, '.': 0, "'": 0, ' ': 0.42, M: 0.98, W: 1.12, 1: 0.42, J: 0.66, L: 0.68, T: 0.8, E: 0.72, F: 0.7, A: 0.92, K: 0.86, V: 0.86, Y: 0.84 };

/** One letter: { w, shape: [outline, ...holes] } (shape null for a space). */
export function glyph(ch, style) {
  const { v, t, r: R, wide } = STYLE[style] || style, ri = Math.max(0.03, R - Math.min(v, t) * 0.85), a = 0.35;
  const w = 'I.\''.includes(ch) ? v : ch === '1' ? WIDTH[1] * Math.max(1, wide * 0.8) : (WIDTH[ch] ?? 0.8) * wide;
  const box = (x0, y0, x1, y1, q = ri) => [[x0, y0, q], [x0, y1, q], [x1, y1, q], [x1, y0, q]];      // a hole, clockwise
  const S = {
    O: () => [[[0, 0, R], [w, 0, R], [w, 1, R], [0, 1, R]], box(v, t, w - v, 1 - t)],
    D: () => [[[0, 0], [w, 0, R], [w, 1, R], [0, 1]], [[v, t], [v, 1 - t], [w - v, 1 - t, ri], [w - v, t, ri]]],
    C: () => [[[0, 0, R], [w, 0, R], [w, a], [w - v, a], [w - v, t, ri], [v, t, ri], [v, 1 - t, ri], [w - v, 1 - t, ri], [w - v, 1 - a], [w, 1 - a], [w, 1, R], [0, 1, R]]],
    G: () => [[[0, 0, R], [w, 0, R], [w, 0.55], [w * 0.5, 0.55], [w * 0.5, 0.55 - t], [w - v, 0.55 - t], [w - v, t, ri], [v, t, ri], [v, 1 - t, ri], [w - v, 1 - t, ri], [w - v, 0.72], [w, 0.72], [w, 1, R], [0, 1, R]]],
    S: () => [[[0, 0, R], [w, 0, R], [w, 0.5 + t / 2, R], [v, 0.5 + t / 2, ri * 0.6], [v, 1 - t, ri], [w - v, 1 - t, ri], [w - v, 0.72], [w, 0.72], [w, 1, R], [0, 1, R], [0, 0.5 - t / 2, R], [w - v, 0.5 - t / 2, ri * 0.6], [w - v, t, ri], [v, t, ri], [v, 0.28], [0, 0.28]]],
    H: () => [[[0, 0], [v, 0], [v, 0.5 - t / 2], [w - v, 0.5 - t / 2], [w - v, 0], [w, 0], [w, 1], [w - v, 1], [w - v, 0.5 + t / 2], [v, 0.5 + t / 2], [v, 1], [0, 1]]],
    K: () => [[[0, 0], [v, 0], [v, 0.36], [v + 0.13 * w, 0.36], [w - v * 1.3, 0], [w + 0.03, 0], [0.62 * w, 0.52], [w, 1], [w - v * 1.3, 1], [v + 0.13 * w, 0.62], [v, 0.62], [v, 1], [0, 1]]],
    P: () => [[[0, 0], [v, 0], [v, 0.33], [w, 0.33, R], [w, 1, R], [0, 1]], [[v, 0.33 + t], [v, 1 - t], [w - v, 1 - t, ri], [w - v, 0.33 + t, ri]]],
    R: () => [[[0, 0], [v, 0], [v, 0.33], [w - v, 0.33, ri], [w - v, 0], [w, 0], [w, 0.33 + t * 0.35, R * 0.5], [w - v * 0.3, 0.33 + t * 0.5], [w, 0.33 + t * 0.65, R * 0.5], [w, 1, R], [0, 1]], [[v, 0.33 + t], [v, 1 - t], [w - v, 1 - t, ri], [w - v, 0.33 + t, ri]]],
    B: () => [[[0, 0], [w, 0, R], [w, 0.5, R * 0.5], [w - v * 0.35, 0.52], [w * 0.96, 0.54, R * 0.5], [w * 0.96, 1, R], [0, 1]], [[v, t], [v, 0.51 - t / 2], [w - v, 0.51 - t / 2, ri * 0.8], [w - v, t, ri]], [[v, 0.51 + t / 2], [v, 1 - t], [w * 0.96 - v, 1 - t, ri], [w * 0.96 - v, 0.51 + t / 2, ri * 0.8]]],
    T: () => [[[(w - v) / 2, 0], [(w + v) / 2, 0], [(w + v) / 2, 1 - t], [w, 1 - t], [w, 1], [0, 1], [0, 1 - t], [(w - v) / 2, 1 - t]]],
    E: () => [[[0, 0], [w, 0], [w, t], [v, t], [v, 0.5 - t / 2], [w * 0.94, 0.5 - t / 2], [w * 0.94, 0.5 + t / 2], [v, 0.5 + t / 2], [v, 1 - t], [w, 1 - t], [w, 1], [0, 1]]],
    F: () => [[[0, 0], [v, 0], [v, 0.46 - t / 2], [w * 0.92, 0.46 - t / 2], [w * 0.92, 0.46 + t / 2], [v, 0.46 + t / 2], [v, 1 - t], [w, 1 - t], [w, 1], [0, 1]]],
    L: () => [[[0, 0], [w, 0], [w, t], [v, t], [v, 1], [0, 1]]],
    I: () => [[[0, 0], [v, 0], [v, 1], [0, 1]]],
    N: () => [[[0, 0], [v, 0], [v, 0.68], [w - v * 1.25, 0], [w, 0], [w, 1], [w - v, 1], [w - v, 0.32], [v * 1.25, 1], [0, 1]]],
    A: () => [[[0, 0], [v * 1.1, 0], [v * 1.1 + 0.075 * w, 0.2], [w - v * 1.1 - 0.075 * w, 0.2], [w - v * 1.1, 0], [w, 0], [w / 2 + v * 0.66, 1], [w / 2 - v * 0.66, 1]], [[w * 0.24 + v * 0.55, 0.2 + t], [w / 2, 1 - t * 1.1], [w * 0.76 - v * 0.55, 0.2 + t]]],
    J: () => [[[0, 0, R], [w, 0, R], [w, 1], [w - v, 1], [w - v, t, ri], [v, t, ri], [v, 0.3], [0, 0.3]]],
    U: () => [[[0, 0, R], [w, 0, R], [w, 1], [w - v, 1], [w - v, t, ri], [v, t, ri], [v, 1], [0, 1]]],
    M: () => [[[0, 0], [v, 0], [v, 0.66], [w / 2 - v * 0.45, 0.03], [w / 2 + v * 0.45, 0.03], [w - v, 0.66], [w - v, 0], [w, 0], [w, 1], [w - v * 1.3, 1], [w / 2, 0.36], [v * 1.3, 1], [0, 1]]],
    W: () => [[[0.15 * w, 0], [0.15 * w + v * 1.25, 0], [w / 2, 0.66], [0.85 * w - v * 1.25, 0], [0.85 * w, 0], [w, 1], [w - v * 1.05, 1], [0.765 * w, 0.34], [w / 2 + v * 0.55, 1], [w / 2 - v * 0.55, 1], [0.235 * w, 0.34], [v * 1.05, 1], [0, 1]]],
    V: () => [[[w / 2 - v * 0.62, 0], [w / 2 + v * 0.62, 0], [w, 1], [w - v * 1.1, 1], [w / 2, 0.27], [v * 1.1, 1], [0, 1]]],
    Y: () => [[[(w - v) / 2, 0], [(w + v) / 2, 0], [(w + v) / 2, 0.42], [w, 1], [w - v * 1.2, 1], [w / 2, 0.56], [v * 1.2, 1], [0, 1], [(w - v) / 2, 0.42]]],
    1: () => [[[w - v, 0], [w, 0], [w, 1], [w - v * 0.9, 1], [w - v - 0.24, 0.8], [w - v - 0.24, 0.64], [w - v, 0.78]]],
    2: () => [[[0, 0], [w, 0], [w, t], [v, t], [v, 0.5 - t / 2, ri], [w, 0.5 - t / 2, R], [w, 1, R], [0, 1, R], [0, 0.7], [v, 0.7], [v, 1 - t, ri], [w - v, 1 - t, ri], [w - v, 0.5 + t / 2, ri], [0, 0.5 + t / 2, R]]],
    5: () => [[[0, 0, R], [w, 0, R], [w, 0.6, R], [v, 0.6], [v, 1 - t], [w * 0.96, 1 - t], [w * 0.96, 1], [0, 1], [0, 0.6 - t], [w - v, 0.6 - t, ri], [w - v, t, ri], [v, t, ri], [v, 0.27], [0, 0.27]]],
    6: () => [[[0, 0, R], [w, 0, R], [w, 0.6, R], [v, 0.6], [v, 1 - t, ri], [w * 0.92, 1 - t], [w * 0.92, 1], [0, 1, R]], box(v, t, w - v, 0.6 - t)],
    '-': () => [[[0, 0.5 - t / 2], [w, 0.5 - t / 2], [w, 0.5 + t / 2], [0, 0.5 + t / 2]]],
    '.': () => [[[0, 0], [v, 0], [v, v], [0, v]]],
    "'": () => [[[0, 0.72], [v * 0.7, 0.72], [v, 1], [0, 1]]],
  };
  S[0] = S.O;
  if (ch === ' ') return { w, shape: null };
  if (!S[ch]) throw new Error(`letters: no shape for "${ch}"`);
  return { w, shape: S[ch]().map((p, i) => roundPoly(p, i ? 0.012 : 0.016, 5)) };
}

/**
 * A line of words, cap mm tall, its middle at the origin: [{ x, w, shape }], x the letter's left edge, all in mm.
 * fit: the width in mm the line must have (the space between letters makes it up); else gap, a share of the cap height.
 */
export function line(text, cap, style, { fit = 0, gap = 0.2 } = {}) {
  const g = [...text].map(ch => glyph(ch, style)), sum = g.reduce((s, q) => s + q.w, 0) * cap, n = g.length - 1;
  const space = fit && n ? (fit - sum) / n : gap * cap;
  let x = -(sum + space * n) / 2;
  return g.map(q => { const o = { x, w: q.w * cap, shape: q.shape && q.shape.map(p => p.map(([a, b]) => [x + a * cap, (b - 0.5) * cap])) }; x += q.w * cap + space; return o; });
}

/** The same line bent to a circle of radius r about the dial's centre, its middle at the clock angle deg: letters turned whole.
 *  inward: tops towards the centre (words read along the bottom). Points are then in the dial's own mm. */
export function arcLine(text, cap, style, r, deg, { fit = 0, gap = 0.2, inward = false } = {}) {
  return line(text, cap, style, { fit, gap }).map(({ x, w, shape }) => {
    const m = x + w / 2, a = (deg * Math.PI / 180) + (inward ? -1 : 1) * m / r, turn = inward ? Math.PI - a : -a, c = Math.cos(turn), s = Math.sin(turn);
    const at = ([px, py]) => { const u = px - m; return [r * Math.sin(a) + u * c - py * s, r * Math.cos(a) + u * s + py * c]; };
    return { x, w, shape: shape && shape.map(p => p.map(at)) };
  });
}

/** Moves and turns a line's shapes: dx, dy in mm, turn in degrees anticlockwise. */
export function place(list, dx, dy, turn = 0) {
  const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  return list.map(q => ({ ...q, shape: q.shape && q.shape.map(p => p.map(([x, y]) => [dx + x * c - y * s, dy + x * s + y * c])) }));
}

/** Fills a line's letters on a canvas whose units are mm (kit/type.js mmCanvas). */
export function fill(ctx, list) {
  for (const { shape } of list) {
    if (!shape) continue;
    ctx.beginPath();
    for (const p of shape) { p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
    ctx.fill('evenodd');
  }
}

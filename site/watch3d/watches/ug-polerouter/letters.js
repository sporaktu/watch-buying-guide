// The two hands of lettering on the UG-110, drawn as the cutter's own strokes over Universal Genève's picture of it: narrow capitals with straight
// sides on the bridges, wide round ones on the rotor. A letter is a few paths one capital high; a narrow bowl keeps straight sides because
// its corners are as round as its width allows.
import { onCircle } from '../../kit/type.js';
import { DEG } from '../../kit/geo.js';

// how wide each letter's middle line is, in capital heights: on the bridges, and on the rotor
const NARROW = { U: 0.4, N: 0.42, I: 0, V: 0.46, E: 0.28, R: 0.37, S: 0.36, A: 0.46, L: 0.27, G: 0.39, W: 0.68, H: 0.4, T: 0.4, Y: 0.46, J: 0.3, C: 0.38, P: 0.36, 0: 0.38, 1: 0.14, 2: 0.36, 4: 0.44, 8: 0.36, '-': 0.24, '.': 0, ' ': 0.14 };
const ROUND = { U: 0.66, N: 0.66, I: 0, V: 0.76, E: 0.44, R: 0.46, S: 0.46, A: 0.78, L: 0.42, G: 0.8, ' ': 0.3 };
/** Points on a bowl's corner: from angle a to b (degrees) round (x, y). */
const bend = (x, y, r, a, b) => Array.from({ length: 13 }, (_, i) => { const t = (a + (b - a) * i / 12) * DEG; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
const SHAPE = {
  U: (w, r) => [[[0, 1], ...bend(r, r, r, 180, 270), ...bend(w - r, r, r, 270, 360), [w, 1]]],
  N: (w) => [[[0, 0], [0, 1], [w, 0], [w, 1]]],
  I: () => [[[0, 0], [0, 1]]],
  V: (w) => [[[0, 1], [w / 2, 0], [w, 1]]],
  E: (w) => [[[w, 1], [0, 1], [0, 0], [w, 0]], [[0, 0.51], [w * 0.9, 0.51]]],
  R: (w) => [[[0, 0], [0, 1], ...bend(w - Math.min(w, 0.26), 0.74, Math.min(w, 0.26), 90, -90), [0, 0.48]], [[w * 0.45, 0.48], [w, 0]]],
  P: (w) => [[[0, 0], [0, 1], ...bend(w - Math.min(w, 0.27), 0.73, Math.min(w, 0.27), 90, -90), [0, 0.46]]],
  S: (w, r) => { const q = Math.min(r, 0.25); return [[...bend(w - q, 1 - q, q, 12, 90), ...bend(q, 1 - q, q, 90, 200), [w * 0.2, 0.6], [w * 0.8, 0.4], ...bend(w - q, q, q, 20, -90), ...bend(q, q, q, 270, 168)]]; },
  A: (w) => [[[0, 0], [w / 2, 1], [w, 0]], [[w * 0.18, 0.3], [w * 0.82, 0.3]]],
  L: (w) => [[[0, 1], [0, 0], [w, 0]]],
  G: (w, r) => [[...bend(w - r, 1 - r, r, r < 0.3 ? 0 : 38, 90), ...bend(r, 1 - r, r, 90, 180), ...bend(r, r, r, 180, 270), ...bend(w - r, r, r, 270, 360), [w, 0.47], [w * 0.55, 0.47]]],
  C: (w, r) => [[...bend(w - r, 1 - r, r, 0, 90), ...bend(r, 1 - r, r, 90, 180), ...bend(r, r, r, 180, 270), ...bend(w - r, r, r, 270, 360)]],
  W: (w) => [[[0, 1], [w * 0.26, 0], [w / 2, 0.95], [w * 0.74, 0], [w, 1]]],
  H: (w) => [[[0, 0], [0, 1]], [[w, 0], [w, 1]], [[0, 0.5], [w, 0.5]]],
  T: (w) => [[[0, 1], [w, 1]], [[w / 2, 1], [w / 2, 0]]],
  Y: (w) => [[[0, 1], [w / 2, 0.45], [w, 1]], [[w / 2, 0.45], [w / 2, 0]]],
  J: (w, r) => [[[w, 1], ...bend(w - r, r, r, 0, -90), ...bend(r, r, r, 270, 180)]],
  0: (w, r) => [[...bend(r, 1 - r, r, 90, 180), ...bend(r, r, r, 180, 270), ...bend(w - r, r, r, 270, 360), ...bend(w - r, 1 - r, r, 0, 90), [r, 1]]],
  1: (w) => [[[0, 0.84], [w, 1], [w, 0]]],
  2: (w, r) => [[...bend(r, 1 - r, r, 180, 90), ...bend(w - r, 1 - r, r, 90, -25), [0, 0], [w, 0]]],
  4: (w) => [[[w * 0.72, 0], [w * 0.72, 1], [0, 0.26], [w, 0.26]]],
  8: (w) => { const r = w / 2; return [[...bend(r, 1 - r, r, -90, 270)], [...bend(r, 0.5 - 0.02 - r + r * 0.1, r, 90, 180), ...bend(r, r, r, 180, 360), [w, 0.5 - r]], [[w, 0.5 - r], ...bend(r, 0.48 - r * 0.9, r, 0, 90)]]; },
  '-': (w) => [[[0, 0.42], [w, 0.42]]], '.': () => [[[0, -0.01], [0, 0.13]]], ' ': () => [],
};
/** One letter, its lower left corner at the origin, `cap` high. line: the stroke's width, in capital heights. */
function glyph(x, ch, w, cap, line) {
  x.lineWidth = line * cap; x.lineJoin = 'miter'; x.miterLimit = 2.2;
  const k = cap * (1 - line), o = line * cap / 2;                 // strokes run along the middle, so the letter itself stands `cap` high
  for (const path of SHAPE[ch](w, Math.min(w / 2, 0.42))) { x.beginPath(); path.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * cap, o + b * k)); x.stroke(); }
}
function spaced(str, style, cap, wide, line) {
  const w = [...str].map((c) => (style === 'round' ? ROUND : NARROW)[c]), full = w.map((v) => (v + line) * cap), gap = (wide - full.reduce((a, b) => a + b, 0)) / (str.length - 1);
  let at = -wide / 2; return [...str].map((ch, i) => { const r = { ch, w: w[i], at, full: full[i] }; at += full[i] + gap; return r; });
}
/** A straight word, `wide` mm long, its middle at a point; turn in degrees. */
export function word(x, str, at, cap, wide, { turn = 0, line = 0.19 } = {}) {
  x.save(); x.translate(at[0], at[1]); x.rotate(turn * DEG);
  for (const g of spaced(str, 'narrow', cap, wide, line)) { x.save(); x.translate(g.at + line * cap / 2, -cap / 2); glyph(x, g.ch, g.w, cap, line); x.restore(); }
  x.restore();
}
/** A word round a circle, its middle at `deg` clockwise from 12. inward: the capitals' tops point to the circle's middle. */
export function wordRound(x, str, r, deg, cap, wide, { inward = false, line = 0.19, style = 'narrow' } = {}) {
  for (const g of spaced(str, style, cap, wide, line)) onCircle(x, r, deg + (inward ? -1 : 1) * (g.at + g.full / 2) / r / DEG, () => { x.translate(-g.full / 2 + line * cap / 2, -cap / 2); glyph(x, g.ch, g.w, cap, line); }, inward);
}

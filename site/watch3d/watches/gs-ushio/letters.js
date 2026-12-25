// The plain sans letters and figures on this watch (dial print, the back's engraving), drawn as strokes: they are a
// Helvetica-like face, and the site's one bundled font (Jost) has the wrong letter shapes. The alphabet began as the
// gs-lake-suwa's, the same maker's print; the letters only this watch has (C, F, H, O, small m, the apostrophe) are read off
// Monochrome's macro of its dial. Canvas units are millimeters with y up (kit/type.js mmCanvas).
// Each glyph is a function of its width w and stroke t in cap heights; everything outside the cap height is cut off, so
// that upright and slanting strokes end flat.
import { onCircle } from '../../kit/type.js';

const K = 0.6;   // how square the round letters are (0.55 is a circle)
/** Quarter turn from (x0, y0), leaving along x when `flat`, to (x1, y1). */
const bend = (x, x0, y0, x1, y1, flat) => (flat
  ? x.bezierCurveTo(x0 + (x1 - x0) * K, y0, x1, y1 - (y1 - y0) * K, x1, y1)
  : x.bezierCurveTo(x0, y0 + (y1 - y0) * K, x1 - (x1 - x0) * K, y1, x1, y1));
const line = (x, ...p) => { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); };
/** A bowl: from the stem out along the top, round, and back along the bottom. */
const bowl = (x, xs, xr, y1, y0) => {
  const r = Math.min(xr - xs, (y1 - y0) * 0.62), m = (y0 + y1) / 2;
  x.moveTo(xs, y1); x.lineTo(xr - r, y1); bend(x, xr - r, y1, xr, m, true); bend(x, xr, m, xr - r, y0, false); x.lineTo(xs, y0);
};
const ring = (x, l, r, b, t) => {
  const cx = (l + r) / 2, cy = (b + t) / 2;
  x.moveTo(cx, t); bend(x, cx, t, r, cy, true); bend(x, r, cy, cx, b, false); bend(x, cx, b, l, cy, true); bend(x, l, cy, cx, t, false); x.closePath();
};

// [width of the ink, space kept on its left, space on its right, draw(x, w, h)]: the first three in cap heights, a grotesque's
// usual proportions; h = half the stroke
const G = {
  A: [0.891, 0.019, 0.018, (x, w, h) => { line(x, h * 0.75, -0.06, w / 2 - h * 0.35, 1.06); line(x, w - h * 0.75, -0.06, w / 2 + h * 0.35, 1.06); line(x, w * 0.2, 0.3, w * 0.8, 0.3); }],
  B: [0.77, 0.103, 0.056, (x, w, h) => { line(x, h, -0.1, h, 1.1); bowl(x, h, w - h * 1.6, 1 - h, 0.53); bowl(x, h, w - h, 0.53, h); }],
  C: [0.887, 0.061, 0.057, (x, w, h) => {
    const cx = w / 2, cy = 0.5;
    x.moveTo(w - h * 1.1, 0.68); bend(x, w - h * 1.1, 0.68, cx, 1 - h, false); bend(x, cx, 1 - h, h, cy, true); bend(x, h, cy, cx, h, false); bend(x, cx, h, w - h * 1.1, 0.33, true);
  }],
  D: [0.826, 0.113, 0.067, (x, w, h) => { line(x, h, -0.1, h, 1.1); bowl(x, h, w - h, 1 - h, h); }],
  E: [0.738, 0.12, 0.071, (x, w, h) => { line(x, h, -0.1, h, 1.1); line(x, h, 1 - h, w, 1 - h); line(x, h, 0.53, w * 0.95, 0.53); line(x, h, h, w, h); }],
  F: [0.692, 0.12, 0.039, (x, w, h) => { line(x, h, -0.1, h, 1.1); line(x, h, 1 - h, w, 1 - h); line(x, h, 0.51, w * 0.92, 0.51); }],
  G: [0.914, 0.067, 0.103, (x, w, h) => {
    const cx = w / 2, cy = 0.5;
    x.moveTo(w - h * 1.1, 0.7); bend(x, w - h * 1.1, 0.7, cx, 1 - h, false); bend(x, cx, 1 - h, h, cy, true); bend(x, h, cy, cx, h, false);
    bend(x, cx, h, w - h * 1.6, 0.44, true); line(x, cx + 0.03, 0.44, w - h, 0.44, w - h, -0.1);
  }],
  H: [0.792, 0.107, 0.106, (x, w, h) => { line(x, h, -0.1, h, 1.1); line(x, w - h, -0.1, w - h, 1.1); line(x, h, 0.53, w - h, 0.53); }],
  I: [0.135, 0.127, 0.125, (x, w, h) => line(x, h, -0.1, h, 1.1)],
  J: [0.572, 0.024, 0.1, (x, w, h) => { x.moveTo(w - h, 1.1); x.lineTo(w - h, 0.3); bend(x, w - h, 0.3, w / 2, h, false); bend(x, w / 2, h, h, 0.33, true); }],
  K: [0.818, 0.106, 0.006, (x, w, h) => { line(x, h, -0.1, h, 1.1); line(x, w - h * 1.6, 1.1, h, 0.36); line(x, w * 0.38, 0.6, w - h, -0.08); }],
  L: [0.642, 0.106, 0.026, (x, w, h) => line(x, h, 1.1, h, h, w, h)],
  M: [0.958, 0.102, 0.1, (x, w, h) => { line(x, h, -0.1, h, 1.1); line(x, w - h, -0.1, w - h, 1.1); line(x, h * 1.3, 1.06, w / 2, -0.03); line(x, w - h * 1.3, 1.06, w / 2, -0.03); }],
  N: [0.794, 0.106, 0.106, (x, w, h) => { line(x, h, -0.1, h, 1.1); line(x, w - h, -0.1, w - h, 1.1); line(x, h * 1.2, 1.03, w - h * 1.2, -0.03); }],
  O: [0.975, 0.054, 0.054, (x, w, h) => ring(x, h, w - h, h, 1 - h)],
  P: [0.747, 0.12, 0.063, (x, w, h) => { line(x, h, -0.1, h, 1.1); bowl(x, h, w - h, 1 - h, 0.44); }],
  R: [0.83, 0.123, 0.053, (x, w, h) => { line(x, h, -0.1, h, 1.1); bowl(x, h, w - h * 1.2, 1 - h, 0.47); line(x, w * 0.56, 0.47, w - h * 1.15, 0.3, w - h, -0.1); }],
  S: [0.795, 0.068, 0.065, (x, w, h) => {
    const cx = w / 2;
    x.moveTo(w - h * 1.2, 0.7); bend(x, w - h * 1.2, 0.7, cx, 1 - h, false); bend(x, cx, 1 - h, h * 1.3, 0.745, true);
    x.bezierCurveTo(h * 1.3, 0.5, w - h, 0.58, w - h, 0.275); bend(x, w - h, 0.275, cx, h, false); bend(x, cx, h, h, 0.32, true);
  }],
  T: [0.812, 0.019, 0.019, (x, w, h) => { line(x, 0, 1 - h, w, 1 - h); line(x, w / 2, 1 - h, w / 2, -0.1); }],
  U: [0.787, 0.11, 0.109, (x, w, h) => { x.moveTo(h, 1.1); x.lineTo(h, 0.34); bend(x, h, 0.34, w / 2, h, false); bend(x, w / 2, h, w - h, 0.34, true); x.lineTo(w - h, 1.1); }],
  V: [0.873, 0.028, 0.028, (x, w, h) => { line(x, h * 0.75, 1.06, w / 2 - h * 0.35, -0.06); line(x, w - h * 0.75, 1.06, w / 2 + h * 0.35, -0.06); }],
  W: [1.27, 0.022, 0.022, (x, w, h) => { for (const s of [0, 1]) { const m = (v) => (s ? w - v : v); line(x, m(h * 0.8), 1.06, m(w * 0.27), -0.05); line(x, m(w * 0.27), -0.05, m(w * 0.49), 1.06); } }],
  Y: [0.89, 0.019, 0.019, (x, w, h) => { line(x, h * 0.75, 1.06, w / 2, 0.42); line(x, w - h * 0.75, 1.06, w / 2, 0.42); line(x, w / 2, 0.46, w / 2, -0.1); }],
  0: [0.671, 0.052, 0.052, (x, w, h) => ring(x, h, w - h, h, 1 - h)],
  1: [0.359, 0.141, 0.274, (x, w, h) => { line(x, w - h, -0.1, w - h, 1.1); x.moveTo(0, 0.76); x.bezierCurveTo(w * 0.35, 0.76, w - h * 1.3, 0.82, w - h, 1); }],
  2: [0.67, 0.036, 0.068, (x, w, h) => { x.moveTo(h, 0.66); bend(x, h, 0.66, w / 2, 1 - h, false); bend(x, w / 2, 1 - h, w - h, 0.72, true); x.bezierCurveTo(w - h, 0.45, h * 1.1, 0.42, h, h); x.lineTo(w, h); }],
  3: [0.68, 0.047, 0.047, (x, w, h) => {
    x.moveTo(h, 0.73); bend(x, h, 0.73, w / 2, 1 - h, false); bend(x, w / 2, 1 - h, w - h * 1.4, 0.745, true); bend(x, w - h * 1.4, 0.745, w * 0.42, 0.53, false);
    x.moveTo(w * 0.42, 0.53); bend(x, w * 0.42, 0.53, w - h, 0.28, true); bend(x, w - h, 0.28, w / 2, h, false); bend(x, w / 2, h, h, 0.29, true);
  }],
  4: [0.694, 0.035, 0.046, (x, w, h) => { line(x, w * 0.68, -0.1, w * 0.68, 1.1); line(x, w * 0.68, 1.0, h * 0.9, 0.24 + h, w, 0.24 + h); }],
  5: [0.671, 0.045, 0.058, (x, w, h) => { line(x, w * 0.94, 1 - h, w * 0.2, 1 - h, w * 0.13, 0.48); x.moveTo(w * 0.13, 0.48); x.bezierCurveTo(w * 0.35, 0.7, w - h, 0.66, w - h, 0.33); bend(x, w - h, 0.33, w / 2, h, false); bend(x, w / 2, h, h, 0.27, true); }],
  6: [0.669, 0.053, 0.053, (x, w, h) => { ring(x, h, w - h, h, 0.62); x.moveTo(h, 0.33); x.bezierCurveTo(h, 0.8, w * 0.28, 1 - h, w * 0.55, 1 - h); bend(x, w * 0.55, 1 - h, w - h * 1.3, 0.77, true); }],
  7: [0.677, 0.052, 0.046, (x, w, h) => { x.moveTo(0, 1 - h); x.lineTo(w - h, 1 - h); x.bezierCurveTo(w * 0.6, 0.7, w * 0.36, 0.4, w * 0.34, -0.1); }],
  8: [0.667, 0.053, 0.054, (x, w, h) => { ring(x, h * 1.5, w - h * 1.5, 0.53, 1 - h); ring(x, h, w - h, h, 0.53); }],
  9: [0.657, 0.058, 0.058, (x, w, h) => { ring(x, h, w - h, 0.38, 1 - h); x.moveTo(w - h, 0.67); x.bezierCurveTo(w - h, 0.2, w * 0.72, h, w * 0.45, h); bend(x, w * 0.45, h, h * 1.3, 0.23, true); }],
  m: [0.981, 0.091, 0.089, (x, w, h) => {                                             // small letters stand 0.74 of a capital
    const t = 0.74 - h, c = w / 2;
    line(x, h, -0.1, h, 0.74);
    for (const [l, r] of [[h, c], [c, w - h]]) { x.moveTo(l, 0.5); bend(x, l, 0.5, (l + r) / 2, t, false); bend(x, (l + r) / 2, t, r, 0.48, true); x.lineTo(r, -0.1); }
  }],
  '’': [0.145, 0.074, 0.091, (x, w, h) => { line(x, w * 0.56, 1.1, w * 0.56, 0.86); x.moveTo(w * 0.56, 0.88); x.lineTo(w * 0.1, 0.66); }],
  '·': [0.174, 0.107, 0.106, (x, w) => line(x, 0, 0.42, w, 0.42)],
  '-': [0.341, 0.061, 0.061, (x, w) => line(x, 0, 0.42, w, 0.42)],
  ' ': [0, 0.194, 0.194, () => {}],
};

const plan = (str, { weight = 0.13, wide = 1, gap = 0 } = {}) => {
  let s = 0;
  const g = [...str].map((ch, i) => {
    const [w0, l, r, draw] = G[ch], w = ch === 'I' ? weight : w0 * wide, at = s + (i ? l * wide : 0);
    s = at + w + r * wide + gap;
    return { w, draw, at, end: at + w };
  });
  return { g, total: g[g.length - 1].end };
};
function stamp(x, { w, draw }, weight) {
  x.save();
  x.beginPath(); x.rect(-0.2, 0, w + 0.4, 1); x.clip();
  x.lineWidth = weight; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  x.beginPath(); draw(x, w, weight / 2); x.stroke();
  x.restore();
}

/** Width in mm of a line set `cap` tall. */
export const sansWidth = (str, cap, opts) => plan(str, opts).total * cap;

/**
 * A straight line, centred on the origin, `cap` tall. Uses the current strokeStyle.
 *   weight - stroke, in cap heights;  wide - stretches the letters;  gap - space added between them, in cap heights;
 *   fit - total width in mm: the gaps are opened or closed to reach it
 */
export function sans(x, str, cap, opts = {}) {
  let o = opts;
  if (o.fit && str.length > 1) o = { ...o, gap: (o.gap ?? 0) + (o.fit / cap - plan(str, o).total) / (str.length - 1) };
  const { g, total } = plan(str, o), t = o.weight ?? 0.13;
  x.save();
  x.scale(cap, cap);
  x.translate(-total / 2, -0.5);
  for (const c of g) { x.save(); x.translate(c.at, 0); stamp(x, c, t); x.restore(); }
  x.restore();
  return total * cap;
}

/** The same round a circle, centred on clock angle deg; tops outward, or `inward` to read from the middle. */
export function arcSans(x, str, r, deg, cap, opts = {}) {
  let o = opts;
  if (o.fit && str.length > 1) o = { ...o, gap: (o.gap ?? 0) + (o.fit / cap - plan(str, o).total) / (str.length - 1) };
  const { g, total } = plan(str, o), t = o.weight ?? 0.13, dir = o.inward ? -1 : 1;
  for (const c of g) {
    const mid = (c.at + c.w / 2 - total / 2) * cap;
    onCircle(x, r, deg + dir * (mid / r) * 180 / Math.PI, () => { x.scale(cap, cap); x.translate(-c.w / 2, -0.5); stamp(x, c, t); }, o.inward);
  }
  return total * cap;
}

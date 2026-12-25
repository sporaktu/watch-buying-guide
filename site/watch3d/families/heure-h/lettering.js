// The words on the Heure H, drawn here: capitals with square slab feet for the name and SWISS MADE. No font file, no traced logo.
// A letter stands in a box 1 tall and w wide: heavy stems, light bars. PARIS is a plain sans and uses the site's own face (kit/type.js).
const T = 0.2, S = 0.105, FOOT = 0.11;           // [R] stem, bar, and how far a foot reaches past its stem

const box = (x, x0, y0, x1, y1) => x.rect(x0, y0, x1 - x0, y1 - y0);
const poly = (x, ...p) => { p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); };
/** An upright with its feet; ends: which of [foot, head] have them. */
const stem = (x, x0, wide, ends = [1, 1]) => { box(x, x0, 0, x0 + wide, 1); if (ends[0]) box(x, x0 - FOOT, 0, x0 + wide + FOOT, S); if (ends[1]) box(x, x0 - FOOT, 1 - S, x0 + wide + FOOT, 1); };
const E = (x) => { stem(x, FOOT, T); box(x, 0.3, 1 - S, 0.78, 1); box(x, 0.7, 0.7, 0.78, 1); box(x, 0.3, 0.47, 0.6, 0.47 + S); box(x, 0.53, 0.36, 0.6, 0.68); box(x, 0.3, 0, 0.82, S); box(x, 0.74, 0, 0.82, 0.32); };

const LETTERS = {
  H: { w: 1.04, draw(x) { stem(x, FOOT, T); stem(x, 1.04 - FOOT - T, T); box(x, FOOT + T, 0.47, 1.04 - FOOT - T, 0.47 + S); } },
  E: { w: 0.82, draw: E },
  'È': { w: 0.82, draw(x) { E(x); poly(x, [0.24, 1.3], [0.43, 1.3], [0.54, 1.1], [0.43, 1.1]); } },
  R: { w: 1.0, draw(x) { stem(x, FOOT, T); poly(x, [0.46, 0.5], [0.66, 0.5], [0.88, S], [1.0, S], [1.0, 0], [0.74, 0]); },
    ring: { out: [0.28, 0.86, 0.43, 1], in: [0.3, 0.66, 0.43 + S, 1 - S] } },
  M: { w: 1.26, draw(x) { stem(x, FOOT, 0.11, [1, 0]); stem(x, 1.26 - FOOT - T, T); box(x, 0, 1 - S, 0.32, 1); poly(x, [0.12, 1], [0.34, 1], [0.7, 0.22], [0.6, 0]); poly(x, [0.95, 1], [1.02, 1], [0.66, 0], [0.6, 0]); } },
  S: { w: 0.76, draw(x) { box(x, 0.0, 0, 0.075, 0.33); box(x, 0.63, 0.68, 0.7, 1); }, bend: true },
  W: { w: 1.4, draw(x) { poly(x, [0.1, 1], [0.32, 1], [0.54, 0.24], [0.48, 0], [0.42, 0]); poly(x, [0.68, 1], [0.76, 1], [0.5, 0], [0.44, 0]); poly(x, [0.6, 1], [0.82, 1], [1.02, 0.24], [0.98, 0], [0.92, 0]); poly(x, [1.22, 1], [1.3, 1], [1.0, 0], [0.94, 0]);
    box(x, 0, 1 - S, 0.44, 1); box(x, 0.5, 1 - S, 0.92, 1); box(x, 1.12, 1 - S, 1.4, 1); } },
  I: { w: T + 2 * FOOT, draw(x) { stem(x, FOOT, T); } },
  A: { w: 1.06, draw(x) { poly(x, [0.1, 0], [0.19, 0], [0.52, 0.88], [0.46, 1]); poly(x, [0.44, 1], [0.62, 1], [0.96, 0], [0.73, 0]); box(x, 0.27, 0.28, 0.76, 0.28 + S); box(x, 0, 0, 0.33, S); box(x, 0.62, 0, 1.06, S); } },
  D: { w: 0.98, draw(x) { stem(x, FOOT, T); }, ring: { out: [0.28, 0.98, 0, 1], in: [0.3, 0.77, S, 1 - S] } },
  ' ': { w: 0.5, draw() {} },
};
/** A half-round bowl with its flat side to the left. */
function bowl(x, { out: [a, b, c, d], in: [e, f, g, h] }, more) {
  const half = (l, r, y0, y1) => { const m = (y0 + y1) / 2, q = Math.min((y1 - y0) / 2, r - l), v = (y1 - y0) / 2; x.moveTo(l, y0); x.lineTo(r - q, y0); x.ellipse(r - q, m, q, v, 0, -Math.PI / 2, Math.PI / 2); x.lineTo(l, y1); x.closePath(); };
  x.beginPath(); half(a, b, c, d); half(e, f, g, h); x.fill('evenodd'); if (more) { x.lineWidth = more; x.stroke(); }
}
/** The two bows of an S: heavy across the middle, light at the ends. */
function bends(x, more) {
  x.beginPath(); x.lineCap = 'butt'; x.lineWidth = 0.13 + more;
  x.moveTo(0.665, 0.7); x.bezierCurveTo(0.62, 0.88, 0.5, 0.94, 0.36, 0.94); x.bezierCurveTo(0.16, 0.94, 0.08, 0.84, 0.08, 0.745); x.bezierCurveTo(0.08, 0.42, 0.68, 0.64, 0.68, 0.27); x.bezierCurveTo(0.68, 0.14, 0.56, 0.06, 0.38, 0.06); x.bezierCurveTo(0.22, 0.06, 0.09, 0.13, 0.04, 0.31); x.stroke();
  x.beginPath(); x.lineWidth = 0.2 + more; x.moveTo(0.14, 0.67); x.bezierCurveTo(0.24, 0.53, 0.5, 0.53, 0.62, 0.36); x.stroke();
}

/** A word in the current fill and stroke colors, `cap` high and `wide` across, its middle at (cx, cy). more: how much every stroke is thickened,
 *  as a share of the height: printed ink spreads, and thin strokes fade out at the distance a watch is seen from. */
export function slab(x, text, cx, cy, cap, wide, more = 0) {
  const list = [...text].map((c) => LETTERS[c]), sum = list.reduce((s, l) => s + l.w, 0) * cap, gap = (wide - sum) / (list.length - 1);
  let at = cx - wide / 2;
  for (const l of list) {
    x.save(); x.translate(at, cy - cap / 2); x.scale(cap, cap);
    x.lineJoin = 'miter'; x.miterLimit = 2;
    x.beginPath(); l.draw(x); x.fill('nonzero'); if (more) { x.lineWidth = more; x.stroke(); } if (l.ring) bowl(x, l.ring, more); if (l.bend) bends(x, more);
    x.restore(); at += l.w * cap + gap;
  }
  return gap;
}
/** The gap the letters would get, for the check in node: negative means that they overlap. */
export const slabGap = (text, cap, wide) => { const l = [...text].map((c) => LETTERS[c].w); return (wide - l.reduce((s, w) => s + w, 0) * cap) / (l.length - 1); };

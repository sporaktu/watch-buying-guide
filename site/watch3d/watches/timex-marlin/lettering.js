// Every word on this watch, drawn from its own outlines: one file, so that dial, back, buckle and strap carry the same letters. No part draws a
// letter of its own, and nothing here comes from a font.
//   timex(x, cap, { weight, width })          the wordmark, centred on the origin, `cap` tall; width spaces its letters out to that many mm
//   plain(x, text, cap, { ... })              the narrow plain capitals and figures of the back, the strap's lining and the code on the dial
//   plainArc(x, text, r, deg, cap, { ... })   the same round a circle, tops outward, or towards the middle with { inward: true }
// Drawing units are millimetres with +Y up (kit/type.js's mmCanvas, or any canvas with such a transform). Ink is the current fillStyle:
// strokes take it too. `weight` is a stroke's width as a share of cap.
const DEG = Math.PI / 180;

// TIMEX, as thin lines, heights and widths in caps. [R] dial, at 28.9 px a mm: T 0.63 mm wide, I, M 0.97, E 0.57, X 0.58 where the capitals are 0.73
// tall. The M's legs lean out and its middle comes down to the line.
const TIMEX = [
  [0.80, [[[0, 0.94], [0.80, 0.94]], [[0.40, 0.94], [0.40, 0]]]],
  [0, [[[0, 0], [0, 1]]]],
  [1.21, [[[0, 0], [0.235, 1], [0.57, 0.05], [0.945, 1], [1.21, 0]]]],
  [0.68, [[[0.68, 0.94], [0, 0.94], [0, 0.06], [0.68, 0.06]], [[0, 0.5], [0.55, 0.5]]]],
  [0.70, [[[0, 0], [0.70, 1]], [[0, 1], [0.70, 0]]]],
];
const GAPS = [0.40, 0.44, 0.49, 0.40];           // from outline to outline of the thin lines, on the dial
/** Draws the wordmark; returns its width in mm. */
export function timex(x, cap, { weight = 0.13, width = 0 } = {}) {
  const own = TIMEX.reduce((s, [w]) => s + w, 0) + weight, gaps = GAPS.reduce((s, g) => s + g, 0), k = width ? (width / cap - own) / gaps : 1, all = own + gaps * k;
  x.save(); x.strokeStyle = x.fillStyle; x.scale(cap, cap); x.translate(-all / 2 + weight / 2, -0.5); x.lineWidth = weight; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  x.beginPath(); x.rect(-1, 0, all + 2, 1); x.clip();
  TIMEX.forEach(([w, strokes], i) => {
    for (const s of strokes) {
      x.beginPath(); const slant = s.length === 2 && s[0][0] !== s[1][0] && s[0][1] !== s[1][1], e = slant ? 0.15 : 0;      // slanting strokes run past the line and are cut level by the clip
      s.forEach(([a, b], n) => { const o = s[1 - n]; if (e) { a += (a - o[0]) * e; b += (b - o[1]) * e; } if (n) x.lineTo(a, b); else x.moveTo(a, b); }); x.stroke();
    }
    x.translate(w + (GAPS[i] || 0) * k, 0);
  });
  x.restore();
  return all * cap;
}

// The plain capitals and figures: [width, strokes]; a stroke is a list of points, a point with six numbers a curve.
const round = (w, h0 = 0, h1 = 1) => { const m = (h0 + h1) / 2, r = w / 2, k = 0.55 * r, b = Math.min(r * 1.15, (h1 - h0) / 2), q = 0.55 * b; return [[0, m], [0, h1 - b], [0, h1 - b + q, r - k, h1, r, h1], [r + k, h1, w, h1 - b + q, w, h1 - b], [w, h0 + b], [w, h0 + b - q, r + k, h0, r, h0], [r - k, h0, 0, h0 + b - q, 0, h0 + b], [0, m]]; };
const PLAIN = {
  ' ': [0.26, []],
  A: [0.62, [[[0, 0], [0.31, 1], [0.62, 0]], [[0.1, 0.3], [0.52, 0.3]]]],
  C: [0.56, [[[0.56, 0.7], [0.54, 0.9, 0.44, 1, 0.29, 1], [0.12, 1, 0, 0.87, 0, 0.66], [0, 0.34], [0, 0.13, 0.12, 0, 0.29, 0], [0.44, 0, 0.54, 0.1, 0.56, 0.3]]]],
  D: [0.57, [[[0, 0], [0, 1], [0.24, 1], [0.46, 1, 0.57, 0.86, 0.57, 0.64], [0.57, 0.36], [0.57, 0.14, 0.46, 0, 0.24, 0], [0, 0]]]],
  E: [0.48, [[[0.48, 1], [0, 1], [0, 0], [0.48, 0]], [[0, 0.52], [0.43, 0.52]]]],
  G: [0.58, [[[0.56, 0.74], [0.53, 0.91, 0.43, 1, 0.29, 1], [0.12, 1, 0, 0.87, 0, 0.66], [0, 0.34], [0, 0.13, 0.12, 0, 0.29, 0], [0.46, 0, 0.58, 0.12, 0.58, 0.3], [0.58, 0.47], [0.31, 0.47]]]],
  H: [0.56, [[[0, 0], [0, 1]], [[0.56, 0], [0.56, 1]], [[0, 0.52], [0.56, 0.52]]]],
  I: [0, [[[0, 0], [0, 1]]]],
  L: [0.45, [[[0, 1], [0, 0], [0.45, 0]]]],
  M: [0.7, [[[0, 0], [0, 1], [0.35, 0.18], [0.7, 1], [0.7, 0]]]],
  N: [0.57, [[[0, 0], [0, 1], [0.57, 0], [0.57, 1]]]],
  O: [0.61, [round(0.61)]],
  R: [0.55, [[[0, 0], [0, 1], [0.3, 1], [0.46, 1, 0.54, 0.9, 0.54, 0.75], [0.54, 0.6, 0.46, 0.5, 0.3, 0.5], [0, 0.5]], [[0.31, 0.5], [0.55, 0]]]],
  S: [0.53, [[[0.5, 0.76], [0.47, 0.92, 0.38, 1, 0.26, 1], [0.12, 1, 0.02, 0.9, 0.02, 0.76], [0.02, 0.6, 0.12, 0.55, 0.27, 0.51], [0.43, 0.46, 0.53, 0.4, 0.53, 0.25], [0.53, 0.1, 0.42, 0, 0.27, 0], [0.13, 0, 0.02, 0.08, 0, 0.26]]]],
  T: [0.55, [[[0, 1], [0.55, 1]], [[0.275, 1], [0.275, 0]]]],
  U: [0.57, [[[0, 1], [0, 0.3], [0, 0.11, 0.11, 0, 0.285, 0], [0.46, 0, 0.57, 0.11, 0.57, 0.3], [0.57, 1]]]],
  V: [0.6, [[[0, 1], [0.3, 0], [0.6, 1]]]],
  W: [0.86, [[[0, 1], [0.21, 0], [0.43, 0.92], [0.65, 0], [0.86, 1]]]],
  0: [0.51, [round(0.51)]],
  1: [0.24, [[[0, 0.78], [0.13, 0.82, 0.21, 0.9, 0.24, 1], [0.24, 0]]]],
  2: [0.52, [[[0.01, 0.7], [0.02, 0.9, 0.12, 1, 0.27, 1], [0.42, 1, 0.51, 0.89, 0.51, 0.74], [0.51, 0.6, 0.42, 0.5, 0.3, 0.38], [0.12, 0.22, 0.03, 0.12, 0, 0], [0.52, 0]]]],
  3: [0.51, [[[0.02, 0.74], [0.04, 0.91, 0.13, 1, 0.26, 1], [0.4, 1, 0.48, 0.9, 0.48, 0.77], [0.48, 0.62, 0.39, 0.54, 0.2, 0.54]], [[0.24, 0.54], [0.42, 0.54, 0.51, 0.43, 0.51, 0.28], [0.51, 0.1, 0.41, 0, 0.25, 0], [0.1, 0, 0.02, 0.1, 0, 0.27]]]],
  4: [0.56, [[[0.42, 0], [0.42, 1], [0, 0.26], [0.56, 0.26]]]],
  5: [0.51, [[[0.46, 1], [0.1, 1], [0.04, 0.5], [0.1, 0.58, 0.17, 0.62, 0.26, 0.62], [0.42, 0.62, 0.51, 0.5, 0.51, 0.32], [0.51, 0.12, 0.41, 0, 0.25, 0], [0.11, 0, 0.02, 0.09, 0, 0.24]]]],
  6: [0.51, [round(0.51, 0, 0.62), [[0, 0.3], [0, 0.78, 0.08, 1, 0.28, 1], [0.41, 1, 0.48, 0.92, 0.49, 0.78]]]],
  7: [0.5, [[[0, 1], [0.5, 1], [0.3, 0.72, 0.18, 0.4, 0.15, 0]]]],
  9: [0.51, [round(0.51, 0.38, 1), [[0.51, 0.7], [0.51, 0.22, 0.43, 0, 0.23, 0], [0.1, 0, 0.03, 0.08, 0.02, 0.22]]]],
};
const pick = (ch) => { const g = PLAIN[ch]; if (!g) throw new Error(`lettering: no outline for "${ch}"`); return g; };
function lay(text, { weight, track, stretch, fit }, cap) {
  const all = [...text], own = all.reduce((s, ch) => s + pick(ch)[0] * stretch, 0) + weight, gap = fit && all.length > 1 ? (fit / cap - own) / (all.length - 1) : track + weight;
  let at = weight / 2; const out = [];
  for (const ch of all) { out.push([ch, at]); at += pick(ch)[0] * stretch + gap; }
  return { out, width: at - gap + weight / 2 };
}
const stroke = (x, ch, o) => { x.lineWidth = o.weight; for (const s of pick(ch)[1]) { x.beginPath(); s.forEach((p, i) => { const q = p.map((v, k) => (k % 2 ? v : v * o.stretch)); if (!i) x.moveTo(...q); else if (q.length === 6) x.bezierCurveTo(...q); else x.lineTo(...q); }); x.stroke(); } };
const SET = { weight: 0.15, track: 0.13, stretch: 1, fit: 0, cap: 'butt' };
/** A straight line of text centred on the origin. fit spaces it out to a width in mm. Returns its width in mm. */
export function plain(x, text, cap, options = {}) {
  const o = { ...SET, ...options }, { out, width } = lay(text, o, cap);
  x.save(); x.strokeStyle = x.fillStyle; x.scale(cap, cap); x.translate(-width / 2, -0.5); x.lineCap = o.cap; x.lineJoin = 'round';
  for (const [ch, at] of out) { x.save(); x.translate(at, 0); stroke(x, ch, o); x.restore(); }
  x.restore();
  return width * cap;
}
/** The same round a circle of radius r (the letters' middles), centred on the clock angle deg; `span` spaces it out to an angle in degrees. Returns the angle it takes. */
export function plainArc(x, text, r, deg, cap, options = {}) {
  const o = { ...SET, ...options }; if (o.span) o.fit = o.span * DEG * r;
  const { out, width } = lay(text, o, cap), way = o.inward ? -1 : 1;
  for (const [ch, at] of out) {
    const w = pick(ch)[0] * o.stretch, a = deg * DEG + way * (at + w / 2 - width / 2) * cap / r;
    x.save(); x.strokeStyle = x.fillStyle; x.translate(r * Math.sin(a), r * Math.cos(a)); x.rotate(-a + (o.inward ? Math.PI : 0)); x.scale(cap, cap); x.translate(-w / 2, -0.5); x.lineCap = o.cap; x.lineJoin = 'round'; stroke(x, ch, o); x.restore();
  }
  return width * cap / r / DEG;
}

// ---------------------------------------------------------------- the words, as photographed on ref. TW2R47900
/** The case back, seen from behind with 12 up. Clock angles there run clockwise from 12. [R] quillandpad-10, hewore-2 (with another number), slenderwrist-3 (the black sibling) */
export const BACK = {
  name: 'TIMEX', ref: 'TW2R47900', number: '46',          // the number differs from watch to watch: 46, 48 and 60 are photographed
  ring: [{ text: 'HAND WINDING MOVEMENT', inward: false }, { text: 'CIRCA 2017', inward: true }, { text: 'STAINLESS STEEL CASE', inward: true }, { text: 'WR 30METERS', inward: true }],
};
export const CODE = '20242465';                            // on the dial's rim at 6
export const LINING = { long: 'TIMEX', short: 'GENUINE LEATHER' };      // stamped into the strap's inside. A word ending in ED stands before GENUINE; no picture shows it whole, so it is left out

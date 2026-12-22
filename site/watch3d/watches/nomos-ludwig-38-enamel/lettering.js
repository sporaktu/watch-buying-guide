// Every word on this watch, drawn from its own outlines: one file, so that dial, back, crown, buckle, strap and movement carry the same
// letters. No part draws a letter of its own, and nothing here comes from a font.
//   nomos(x, cap, { weight })            the wordmark, centred on the origin (x and height), `cap` tall
//   town(x, cap, { weight })             GLASHUETTE with its umlaut, the narrow capitals that stand under it
//   mono(x, text, cap, { ... })          the plain rounded capitals and figures of MADE IN GERMANY, LUDWIG 5027 and the movement's engraving
//   monoArc(x, text, r, deg, cap, {...}) the same round a circle, tops outward, or towards the middle with { inward: true }
// Drawing units are millimetres with +Y up (kit/type.js's mmCanvas, or any canvas with such a transform). Ink is the current
// fillStyle: strokes take it too. `weight` is a stroke's width as a share of cap.
// Read from the maker's pictures: the wordmark off the steel back at 6 x 23.8 px a mm (its thinnest cut, which shows the skeleton best)
// and off the dial at 9 x 24; both give one skeleton, with strokes 0.125 of the height on the back and 0.19 on the dial.

const line = (x, pts, close) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (close) x.closePath(); };
const fill = (x, pts) => { line(x, pts, true); x.fill(); };

// ---------------------------------------------------------------- NOMOS: skeleton in caps from the N's left stem; it is 8.496 wide
const NOMOS_W = 8.496;
/** Width of the wordmark for a cap height, outline to outline. */
export const nomosWidth = (cap, weight = 0.19) => (NOMOS_W + weight) * cap;

function glyphN(x, at, wide, w) {
  // the diagonal runs from corner to corner, so both its ends are points: solve its slope for a stroke w thick
  const L = at - w / 2, R = at + wide + w / 2; let s = 1;
  for (let i = 0; i < 30; i++) s = (1 - w * Math.sqrt(1 + s * s)) / (R - L);
  fill(x, [[L, 0], [L, 1], [at + wide - w / 2, 1 - wide * s], [at + wide - w / 2, 1], [R, 1], [R, 0], [at + w / 2, wide * s], [at + w / 2, 0]]);
}
function glyphM(x, at, half, w) {
  const L = at - w / 2, mid = at + half, R = at + 2 * half + w / 2, foot = 0.037;
  let s = 0.84, top = 0.23;
  for (let i = 0; i < 20; i++) { top = foot + w * 1.16 * Math.sqrt(1 + s * s); s = (1 - top) / (mid - L); }
  const y = foot + s * (half - w / 2);
  fill(x, [[L, 0], [L, 1], [mid, top], [R, 1], [R, 0], [R - w, 0], [R - w, y], [mid, foot], [L + w, y], [L + w, 0]]);
}
function glyphS(x, at, w) {
  x.lineWidth = w; x.lineCap = 'butt'; x.beginPath();
  x.moveTo(at + 0.704, 0.804);
  x.bezierCurveTo(at + 0.628, 0.92, at + 0.508, 0.967, at + 0.368, 0.967);
  x.bezierCurveTo(at + 0.158, 0.967, at + 0.03, 0.87, at + 0.03, 0.74);
  x.bezierCurveTo(at + 0.03, 0.6, at + 0.168, 0.55, at + 0.377, 0.505);
  x.bezierCurveTo(at + 0.598, 0.455, at + 0.732, 0.4, at + 0.732, 0.262);
  x.bezierCurveTo(at + 0.732, 0.11, at + 0.588, 0.023, at + 0.368, 0.023);
  x.bezierCurveTo(at + 0.178, 0.023, at + 0.058, 0.1, at - 0.007, 0.22);
  x.stroke();
}
export function nomos(x, cap, { weight = 0.19 } = {}) {
  x.save(); x.strokeStyle = x.fillStyle; x.scale(cap, cap); x.translate(-NOMOS_W / 2, -0.5);
  glyphN(x, 0, 0.81, weight);
  for (const c of [2.1125, 6.4915]) { x.lineWidth = weight; x.beginPath(); x.ellipse(c, 0.5, 0.4585, 0.4725, 0, 0, 2 * Math.PI); x.stroke(); }
  glyphM(x, 3.449, 0.8555, weight);
  glyphS(x, 7.762, weight);
  x.restore();
}

// ---------------------------------------------------------------- GLASHUETTE: strokes in caps from the G's left side; 9.24 wide
// a stroke: { p: [[x, y], ...] } straight, or { d: [[x, y], [c1x, c1y, c2x, c2y, x, y], ...] } with curves; o closes it
const N4 = (a) => ({ d: [[a, 0], [a, 1]] });
const GLASHUETTE_W = 9.24, TOWN = [
  { d: [[0.445, 0.77], [0.43, 0.9, 0.35, 0.95, 0.235, 0.95], [0.08, 0.95, 0, 0.8, 0, 0.5], [0, 0.2, 0.08, 0.05, 0.235, 0.05], [0.37, 0.05, 0.463, 0.13, 0.463, 0.3], [0.463, 0.48]] },
  { d: [[0.3, 0.47], [0.52, 0.47]] },
  { d: [[1.211, 1], [1.211, 0.055], [1.52, 0.055]] },
  { d: [[2.11, 0], [2.36, 0.96], [2.43, 0.96], [2.67, 0]] }, { d: [[2.19, 0.27], [2.6, 0.27]] },
  { d: [[3.64, 0.86], [3.58, 0.93, 3.53, 0.945, 3.47, 0.945], [3.36, 0.945, 3.293, 0.87, 3.293, 0.75], [3.293, 0.52, 3.6, 0.5, 3.6, 0.25], [3.6, 0.12, 3.52, 0.055, 3.42, 0.055], [3.35, 0.055, 3.29, 0.08, 3.25, 0.13]] },
  N4(4.422), N4(4.8), { d: [[4.422, 0.53], [4.8, 0.53]] },
  { d: [[5.653, 1], [5.653, 0.3], [5.653, 0.12, 5.72, 0.05, 5.846, 0.05], [5.972, 0.05, 6.04, 0.12, 6.04, 0.3], [6.04, 1]] },
  { d: [[6.932, 0], [6.932, 0.945]] }, { d: [[6.69, 0.945], [7.174, 0.945]] },
  { d: [[7.984, 0], [7.984, 0.945]] }, { d: [[7.74, 0.945], [8.228, 0.945]] },
  { d: [[9.26, 0.945], [8.864, 0.945], [8.864, 0.055], [9.26, 0.055]] }, { d: [[8.864, 0.52], [9.23, 0.52]] },
];
export const townWidth = (cap, weight = 0.19) => (GLASHUETTE_W + weight) * cap;

const path = (x, d) => { x.beginPath(); d.forEach((p, i) => (i === 0 ? x.moveTo(p[0], p[1]) : p.length === 6 ? x.bezierCurveTo(...p) : x.lineTo(p[0], p[1]))); };
export function town(x, cap, { weight = 0.19 } = {}) {
  x.save(); x.strokeStyle = x.fillStyle; x.scale(cap, cap); x.translate(-GLASHUETTE_W / 2, -0.5);
  x.lineWidth = weight; x.lineCap = 'butt'; x.lineJoin = 'round';
  for (const s of TOWN) { path(x, s.d); x.stroke(); }
  for (const c of [5.76, 5.935]) { x.beginPath(); x.arc(c, 1.17, weight * 0.48, 0, 2 * Math.PI); x.fill(); }     // the umlaut
  x.restore();
}

// ---------------------------------------------------------------- the rounded capitals and figures: [width, strokes], widths and heights in caps
const O_ = (w, h0 = 0, h1 = 1) => { const m = (h0 + h1) / 2, r = w / 2, k = 0.55 * r, b = Math.min(r, (h1 - h0) / 2), q = 0.55 * b; return { d: [[0, m], [0, h1 - b], [0, h1 - b + q, r - k, h1, r, h1], [r + k, h1, w, h1 - b + q, w, h1 - b], [w, h0 + b], [w, h0 + b - q, r + k, h0, r, h0], [r - k, h0, 0, h0 + b - q, 0, h0 + b], [0, m]] }; };
const MONO = {
  ' ': [0.32, []],
  A: [0.64, [{ d: [[0, 0], [0.32, 1], [0.64, 0]] }, { d: [[0.11, 0.3], [0.53, 0.3]] }]],
  B: [0.55, [{ d: [[0, 0], [0, 1], [0.27, 1], [0.43, 1, 0.51, 0.91, 0.51, 0.77], [0.51, 0.62, 0.42, 0.53, 0.27, 0.53], [0, 0.53]] }, { d: [[0.27, 0.53], [0.45, 0.53, 0.55, 0.43, 0.55, 0.27], [0.55, 0.1, 0.45, 0, 0.28, 0], [0, 0]] }]],
  C: [0.56, [{ d: [[0.56, 0.78], [0.54, 0.93, 0.43, 1, 0.29, 1], [0.12, 1, 0, 0.89, 0, 0.7], [0, 0.3], [0, 0.11, 0.12, 0, 0.29, 0], [0.43, 0, 0.54, 0.07, 0.56, 0.22]] }]],
  D: [0.58, [{ d: [[0, 0], [0, 1], [0.24, 1], [0.46, 1, 0.58, 0.88, 0.58, 0.66], [0.58, 0.34], [0.58, 0.12, 0.46, 0, 0.24, 0], [0, 0]] }]],
  E: [0.5, [{ d: [[0.5, 1], [0, 1], [0, 0], [0.5, 0]] }, { d: [[0, 0.52], [0.44, 0.52]] }]],
  G: [0.58, [{ d: [[0.56, 0.8], [0.52, 0.94, 0.42, 1, 0.29, 1], [0.12, 1, 0, 0.88, 0, 0.68], [0, 0.32], [0, 0.12, 0.12, 0, 0.29, 0], [0.46, 0, 0.58, 0.1, 0.58, 0.28], [0.58, 0.46], [0.34, 0.46]] }]],
  H: [0.56, [{ d: [[0, 0], [0, 1]] }, { d: [[0.56, 0], [0.56, 1]] }, { d: [[0, 0.52], [0.56, 0.52]] }]],
  I: [0, [{ d: [[0, 0], [0, 1]] }]],
  K: [0.56, [{ d: [[0, 0], [0, 1]] }, { d: [[0.54, 1], [0, 0.36]] }, { d: [[0.2, 0.6], [0.56, 0]] }]],
  L: [0.46, [{ d: [[0, 1], [0, 0], [0.46, 0]] }]],
  M: [0.74, [{ d: [[0, 0], [0.06, 1], [0.37, 0.36], [0.68, 1], [0.74, 0]] }]],
  N: [0.58, [{ d: [[0, 0], [0, 1], [0.58, 0], [0.58, 1]] }]],
  O: [0.6, [O_(0.6)]],
  R: [0.54, [{ d: [[0, 0], [0, 1], [0.27, 1], [0.44, 1, 0.52, 0.9, 0.52, 0.75], [0.52, 0.6, 0.44, 0.5, 0.27, 0.5], [0, 0.5]] }, { d: [[0.28, 0.5], [0.54, 0]] }]],
  S: [0.54, [{ d: [[0.5, 0.86], [0.44, 0.96, 0.36, 1, 0.26, 1], [0.11, 1, 0.02, 0.9, 0.02, 0.76], [0.02, 0.6, 0.12, 0.55, 0.27, 0.51], [0.44, 0.46, 0.54, 0.4, 0.54, 0.25], [0.54, 0.09, 0.42, 0, 0.27, 0], [0.15, 0, 0.05, 0.05, 0, 0.16]] }]],
  T: [0.54, [{ d: [[0, 1], [0.54, 1]] }, { d: [[0.27, 1], [0.27, 0]] }]],
  U: [0.58, [{ d: [[0, 1], [0, 0.29], [0, 0.11, 0.12, 0, 0.29, 0], [0.46, 0, 0.58, 0.11, 0.58, 0.29], [0.58, 1]] }]],
  W: [0.86, [{ d: [[0, 1], [0.2, 0], [0.43, 0.8], [0.66, 0], [0.86, 1]] }]],
  Y: [0.6, [{ d: [[0, 1], [0.3, 0.46], [0.6, 1]] }, { d: [[0.3, 0.46], [0.3, 0]] }]],
  '\u00ba': [0.26, [O_(0.26, 0.6, 1)]],
  0: [0.52, [O_(0.52)]],
  1: [0.24, [{ d: [[0, 0.82], [0.24, 1], [0.24, 0]] }]],
  2: [0.52, [{ d: [[0.01, 0.76], [0.03, 0.92, 0.13, 1, 0.26, 1], [0.41, 1, 0.51, 0.9, 0.51, 0.75], [0.51, 0.62, 0.44, 0.52, 0.34, 0.4], [0, 0], [0.52, 0]] }]],
  3: [0.52, [{ d: [[0.02, 0.8], [0.06, 0.93, 0.14, 1, 0.26, 1], [0.41, 1, 0.5, 0.9, 0.5, 0.77], [0.5, 0.62, 0.4, 0.53, 0.24, 0.53]] }, { d: [[0.24, 0.53], [0.42, 0.53, 0.52, 0.43, 0.52, 0.27], [0.52, 0.1, 0.41, 0, 0.26, 0], [0.12, 0, 0.03, 0.08, 0, 0.21]] }]],
  4: [0.56, [{ d: [[0.3, 1], [0, 0.2], [0.56, 0.2]] }, { d: [[0.4, 0.42], [0.4, 0]] }]],
  5: [0.52, [{ d: [[0.47, 1], [0.08, 1], [0.05, 0.53], [0.11, 0.6, 0.18, 0.63, 0.26, 0.63], [0.42, 0.63, 0.52, 0.52, 0.52, 0.32], [0.52, 0.12, 0.42, 0, 0.26, 0], [0.13, 0, 0.04, 0.07, 0, 0.18]] }]],
  7: [0.5, [{ d: [[0, 1], [0.5, 1], [0.15, 0]] }]],
  9: [0.52, [O_(0.52, 0.4, 1), { d: [[0.52, 0.7], [0.52, 0.55, 0.47, 0.42, 0.4, 0.3], [0.2, 0]] }]],
};
MONO['\u00dc'] = MONO.U;      // U with its umlaut, whose dots draw() adds
const pick = (ch) => { const g = MONO[ch]; if (!g) throw new Error(`lettering: no outline for "${ch}"`); return g; };
const draw = (x, ch) => {
  for (const s of pick(ch)[1]) { path(x, s.d); x.stroke(); }
  if (ch === '\u00dc') for (const c of [0.16, 0.42]) { x.beginPath(); x.arc(c, 1.24, x.lineWidth * 0.55, 0, 2 * Math.PI); x.fill(); }
};
/** Places of the letters: [[character, left edge], ...] and the whole width, in caps. `track` is the space between two outlines. */
function lay(text, { weight, track, stretch, fit }, cap) {
  const all = [...text], own = all.reduce((s, ch) => s + pick(ch)[0] * stretch, 0) + weight;
  const gap = fit && all.length > 1 ? (fit / cap - own) / (all.length - 1) : track + weight;
  let at = weight / 2; const out = [];
  for (const ch of all) { out.push([ch, at]); at += pick(ch)[0] * stretch + gap; }
  return { out, width: at - gap + weight / 2 };
}
const SET = { weight: 0.14, track: 0.2, stretch: 1, fit: 0, align: 'center' };
/** A straight line of text, its height centred on the origin. align: 'center', or 'left' to begin at x = 0. fit spaces it out to a width in mm. Returns its width. */
export function mono(x, text, cap, options = {}) {
  const o = { ...SET, ...options }, { out, width } = lay(text, o, cap);
  x.save(); x.strokeStyle = x.fillStyle; x.scale(cap, cap); x.translate(o.align === 'left' ? 0 : -width / 2, -0.5);
  x.lineCap = x.lineJoin = 'round';
  for (const [ch, at] of out) { x.save(); x.translate(at, 0); x.scale(o.stretch, 1); x.lineWidth = o.weight; draw(x, ch); x.restore(); }
  x.restore();
  return width * cap;
}
/** The same round a circle of radius r (the letters' middles), centred on the clock angle deg. `span` spaces it out to an angle in degrees. */
export function monoArc(x, text, r, deg, cap, options = {}) {
  const o = { ...SET, ...options }; if (o.span) o.fit = o.span * Math.PI / 180 * r;
  const { out, width } = lay(text, o, cap), way = o.inward ? -1 : 1;
  for (const [ch, at] of out) {
    const w = pick(ch)[0] * o.stretch, a = deg * Math.PI / 180 + way * (at + w / 2 - width / 2) * cap / r;
    x.save(); x.strokeStyle = x.fillStyle; x.lineCap = x.lineJoin = 'round';
    x.translate(r * Math.sin(a), r * Math.cos(a)); x.rotate(-a + (o.inward ? Math.PI : 0)); x.scale(cap, cap); x.translate(-w / 2, -0.5); x.scale(o.stretch, 1); x.lineWidth = o.weight;
    draw(x, ch); x.restore();
  }
}

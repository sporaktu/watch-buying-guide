// Every word and mark on the watch, as strokes and shapes drawn by hand from the pictures (research/watch3d/patek-6119.md, "Wording").
// Nothing here is a font file or a traced logo. No three.js and no canvas, so node can load it.
//
// A letter is a list of strokes; a stroke is a list of [x, y] points in units of the capitals' height, y 0 at the foot and 1 at the top,
// x from the letter's own middle. The engraver cuts them with a round tool (round ends, a V-shaped groove); the dial's print has square ends.
const DEG = Math.PI / 180;

/** Points along an ellipse's arc, degrees anticlockwise from +x. */
const bow = (cx, cy, rx, ry, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const bowl = (x0, x1, yb, yt) => [[x0, yt], [x1 - (yt - yb) / 2, yt], ...bow(x1 - (yt - yb) / 2, (yt + yb) / 2, (yt - yb) / 2, (yt - yb) / 2, 90, -90), [x0, yb]];

// --- the engraver's alphabet: every letter takes the same room, I and 1 and J have feet and heads  [R] calibre picture, SJX's macros
const W = 0.3;   // half a letter's width
const S = [...bow(0, 0.74, W, 0.26, 25, 270, 14), ...bow(0, 0.24, W, 0.24, 90, -155, 14)];
const CUT = {
  A: [[[-W, 0], [0, 1], [W, 0]], [[-0.19, 0.32], [0.19, 0.32]]],
  C: [bow(0, 0.5, W, 0.5, 48, 312, 18)],
  D: [[[-W, 0], [-W, 1], [0, 1], ...bow(0, 0.7, W, 0.3, 90, 0, 6), ...bow(0, 0.3, W, 0.3, 0, -90, 6), [-W, 0]]],
  E: [[[W, 1], [-W, 1], [-W, 0], [W, 0]], [[-W, 0.52], [0.18, 0.52]]],
  F: [[[W, 1], [-W, 1], [-W, 0]], [[-W, 0.52], [0.16, 0.52]]],
  G: [[...bow(0, 0.5, W, 0.5, 48, 350, 20), [W, 0.46], [0.04, 0.46]]],
  H: [[[-W, 0], [-W, 1]], [[W, 0], [W, 1]], [[-W, 0.52], [W, 0.52]]],
  I: [[[0, 0], [0, 1]], [[-0.17, 0], [0.17, 0]], [[-0.17, 1], [0.17, 1]]],
  J: [[[-0.08, 1], [0.24, 1], [0.24, 0.28], ...bow(-0.02, 0.28, 0.26, 0.28, 0, -165, 9)]],
  K: [[[-W, 0], [-W, 1]], [[W, 1], [-W, 0.36]], [[-0.09, 0.56], [W, 0]]],
  L: [[[-W, 1], [-W, 0], [W, 0]]],
  M: [[[-W, 0], [-W, 1], [0, 0.42], [W, 1], [W, 0]]],
  N: [[[-W, 0], [-W, 1], [W, 0], [W, 1]]],
  O: [[...bow(0, 0.68, W, 0.32, 0, 180, 12), ...bow(0, 0.32, W, 0.32, 180, 360, 12), [W, 0.68]]],
  P: [[[-W, 0], [-W, 1]], bowl(-W, W, 0.44, 1)],
  R: [[[-W, 0], [-W, 1]], bowl(-W, W, 0.46, 1), [[0, 0.46], [W, 0]]],
  S: [S],
  T: [[[-W, 1], [W, 1]], [[0, 1], [0, 0]]],
  U: [[[-W, 1], [-W, 0.3], ...bow(0, 0.3, W, 0.3, 180, 360, 12), [W, 1]]],
  V: [[[-W, 1], [0, 0], [W, 1]]],
  W: [[[-W, 1], [-0.17, 0], [0, 0.6], [0.17, 0], [W, 1]]],
  X: [[[-W, 0], [W, 1]], [[-W, 1], [W, 0]]],
  Y: [[[-W, 1], [0, 0.48], [W, 1]], [[0, 0.48], [0, 0]]],
  0: [[...bow(0, 0.68, W, 0.32, 0, 180, 12), ...bow(0, 0.32, W, 0.32, 180, 360, 12), [W, 0.68]]],
  2: [[...bow(0, 0.72, W, 0.28, 165, -25, 12), [-W, 0], [W, 0]]],
  3: [[...bow(-0.02, 0.75, 0.29, 0.25, 150, -80, 12), ...bow(-0.02, 0.26, W, 0.26, 80, -150, 12)]],
  5: [[[0.26, 1], [-0.22, 1], [-0.27, 0.54], ...bow(-0.01, 0.31, W, 0.31, 128, -145, 14)]],
  6: [[[0.2, 0.97], ...bow(0.02, 0.5, 0.32, 0.48, 75, 180, 10), ...bow(0, 0.29, W, 0.29, 180, 540, 20)]],
  7: [[[-W, 1], [W, 1], [-0.1, 0]]],
  '-': [[[-0.2, 0.5], [0.2, 0.5]]],
  ' ': [],
};

const turned = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
/** One engraved letter with its middle at `at`, `cap` high, turned `deg` anticlockwise: strokes in mm. */
export const cutLetter = (ch, at, cap, deg) => (CUT[ch] || []).map((s) => s.map((p) => { const q = turned([p[0] * cap, (p[1] - 0.5) * cap], deg * DEG); return [at[0] + q[0], at[1] + q[1]]; }));

/** A line of movement-parts.js's ENGRAVED as strokes: [{ points, width }], in the movement's own axes. */
export function cutLine(e) {
  const out = [], put = (ch, at, deg) => { for (const points of cutLetter(ch, at, e.cap, deg)) out.push({ points, width: e.stroke }); };
  if (e.words) {
    const [mx, my] = e.middle || [0, 0];
    for (const [word, mid, step, r] of e.words) word.split('').forEach((c, i) => { const a = mid + step * (i - (word.length - 1) / 2); put(c, [mx + r * Math.cos(a * DEG), my + r * Math.sin(a * DEG)], a + 90 + (e.lean || 0)); });
  } else {
    const n = e.text.length, wide = e.width - e.stroke - 2 * W * e.cap, d = turned([1, 0], e.turn * DEG);
    e.text.split('').forEach((c, i) => { const s = wide * (i / (n - 1) - 0.5); put(c, e.x ? [e.x[i], e.at[1]] : [e.at[0] + d[0] * s, e.at[1] + d[1] * s], e.turn); });
  }
  return out;
}

// --- the Patek Philippe Seal  [R] calibre picture. Units: the shield's height, y 0 at the foot's point, 1 at the roof's, x from its middle
const shieldOut = [[0, 1], [0.42, 0.82], [0.4, 0.7], [0.37, 0.55], [0.355, 0.4], [0.35, 0.19], [0.325, 0.145], [0.16, 0.085], [0, 0], [-0.16, 0.085], [-0.325, 0.145], [-0.35, 0.19], [-0.355, 0.4], [-0.37, 0.55], [-0.4, 0.7], [-0.42, 0.82]];
const shieldIn = [[0, 0.79], [0.15, 0.785], [0.29, 0.765], [0.285, 0.6], [0.28, 0.4], [0.28, 0.2], [0.14, 0.145], [0, 0.1], [-0.14, 0.145], [-0.28, 0.2], [-0.28, 0.4], [-0.285, 0.6], [-0.29, 0.765], [-0.15, 0.785]];
/** One P of the monogram: its stem's middle at x, foot at y0, top at y1, its bowl reaching out by `wide` and down to yb. */
const sealP = (x, y0, y1, wide, yb) => ({
  stem: [[x - 0.024, y0], [x + 0.024, y0], [x + 0.024, y1], [x - 0.024, y1]],
  feet: [[[x - 0.06, y0 + 0.008], [x + 0.06, y0 + 0.008]], [[x - 0.06, y1 - 0.008], [x + 0.02, y1 - 0.008]]],
  bowl: [[x + 0.02, y1 - 0.012], [x + 0.35 * wide, y1 - 0.016], ...bow(x + 0.42 * wide, (y1 + yb) / 2, 0.58 * wide, (y1 - yb) / 2, 82, -88, 14), [x + 0.02, yb + 0.004]],
});
/** The seal in place: { fills: [{ outer, hole? }], strokes: [{ points, width }] }, in the movement's axes. */
export function cutSeal(seal) {
  const put = (p) => { const q = turned([p[0] * seal.h, (p[1] - 0.5) * seal.h], seal.turn * DEG); return [seal.at[0] + q[0], seal.at[1] + q[1]]; };
  const P = [sealP(-0.102, 0.25, 0.775, 0.27, 0.5), sealP(0.009, 0.175, 0.695, 0.27, 0.395)], out = { fills: [{ outer: shieldOut.map(put), hole: shieldIn.map(put) }], strokes: [] };
  for (const p of P) { out.fills.push({ outer: p.stem.map(put) }); for (const f of p.feet) out.strokes.push({ points: f.map(put), width: 0.05 }); out.strokes.push({ points: p.bowl.map(put), width: 0.075 }); }
  return out;
}

// --- the dial's print: plain capitals of even weight with square ends  [R] front picture. Each letter: its strokes and its own width
const PRINT = {
  P: { w: 0.66, s: [[[0.075, 0], [0.075, 1]], [[0.075, 0.925], [0.36, 0.925], ...bow(0.36, 0.69, 0.225, 0.235, 90, -90, 12), [0.075, 0.455]]] },
  A: { w: 0.88, s: [[[0.075, 0], [0.4, 0.95], [0.48, 0.95], [0.805, 0]], [[0.2, 0.29], [0.68, 0.29]]] },
  T: { w: 0.76, s: [[[0.0, 0.925], [0.76, 0.925]], [[0.38, 0.925], [0.38, 0]]] },
  E: { w: 0.58, s: [[[0.58, 0.925], [0.075, 0.925], [0.075, 0.07], [0.58, 0.07]], [[0.075, 0.51], [0.51, 0.51]]] },
  K: { w: 0.72, s: [[[0.075, 0], [0.075, 1]], [[0.64, 1], [0.13, 0.42]], [[0.28, 0.6], [0.65, 0]]] },
  H: { w: 0.73, s: [[[0.075, 0], [0.075, 1]], [[0.655, 0], [0.655, 1]], [[0.075, 0.51], [0.655, 0.51]]] },
  I: { w: 0.15, s: [[[0.075, 0], [0.075, 1]]] },
  L: { w: 0.58, s: [[[0.075, 1], [0.075, 0.07], [0.58, 0.07]]] },
  G: { w: 0.84, s: [[...bow(0.43, 0.5, 0.36, 0.44, 48, 352, 26), [0.785, 0.49], [0.4, 0.49]]] },
  N: { w: 0.74, s: [[[0.075, 0], [0.075, 1]], [[0.1, 0.96], [0.64, 0.04]], [[0.665, 0], [0.665, 1]]] },
  V: { w: 0.82, s: [[[0.075, 1], [0.38, 0.05], [0.44, 0.05], [0.745, 1]]] },
  S: { w: 0.58, s: [[...bow(0.29, 0.735, 0.21, 0.195, 30, 270, 12), ...bow(0.29, 0.28, 0.215, 0.22, 90, -150, 12)]] },
  W: { w: 1.1, s: [[[0.06, 1], [0.3, 0.05], [0.55, 0.92], [0.8, 0.05], [1.04, 1]]] },
};
// where each letter begins, in cap heights from the line's left edge  [R] front picture, so the maker's own spacing is kept
const LINES = {
  'PATEK PHILIPPE': [0, 0.555, 1.28, 2.13, 2.8, 3.92, 4.7, 5.62, 5.94, 6.62, 6.94, 7.72, 8.5],
  GENEVE: [0, 0.98, 1.68, 2.58, 3.18, 4.12],
  SWISS: [0, 0.78, 2.08, 2.43, 3.21],
};
/** A line of the dial's print, its middle at (x, y), scaled to be exactly `wide` across: [{ points, width }] in mm, to be drawn with square ends. */
export function printLine(text, x, y, cap, wide, weight = 0.15) {
  const at = LINES[text], chars = text.replace(' ', '').split(''), end = at[at.length - 1] + PRINT[chars[chars.length - 1]].w, k = wide / end, out = [];
  chars.forEach((c, i) => { for (const s of PRINT[c].s) out.push({ points: s.map((p) => [x - wide / 2 + (at[i] + p[0] * (k / cap > 1.4 ? 1.4 : 1)) * k, y + (p[1] - 0.5) * cap]), width: weight * cap }); });
  return out;
}

// --- the Calatrava cross of the crown and the strap's lining  [R] side picture. Four equal arms; an arm points up, its tip at y 1
const petal = [[0.05, 0.73], [0.11, 0.747], [0.2, 0.765], [0.285, 0.735], [0.35, 0.65], [0.37, 0.56], [0.352, 0.475], [0.305, 0.395], [0.262, 0.34], [0.247, 0.29], [0.24, 0.25], [0.19, 0.252],
  [0.186, 0.31], [0.202, 0.38], [0.227, 0.44], [0.24, 0.505], [0.235, 0.57], [0.203, 0.622], [0.155, 0.64], [0.102, 0.625], [0.068, 0.575], [0.057, 0.5], [0.055, 0.3], [0.04, 0.04]];
const drop = [[0, 0.99], [0.045, 0.95], [0.082, 0.9], [0.092, 0.86], [0.078, 0.805], [0.05, 0.73]];
/** One arm's right half from the tip down to the middle, and the whole cross's outline, turned `deg` and `r` from the middle to a tip. */
export const crossHalf = [...drop, ...petal.slice(1)];
export function crossOutline(r = 1, deg = 0) {
  const arm = [...crossHalf.slice().reverse().map(([x, y]) => [-x, y]), ...crossHalf.slice(1)], out = [];
  for (let k = 0; k < 4; k++) for (const p of arm) out.push(turned([p[0] * r, p[1] * r], (deg - 90 * k) * DEG));
  return out;   // clockwise, 4 arms
}
/** The line along the middle of each arm, where the crown's cross has its ridge. */
export const crossRidges = (r = 1, deg = 0) => [0, 1, 2, 3].map((k) => [turned([0, 0], 0), turned([0, 0.97 * r], (deg - 90 * k) * DEG)]);

// --- the stamps under the lugs  [R] back picture. Strokes in mm round the stamp's own middle, read with the line running along +x
const word = (text, cap, pitch, weight) => text.split('').flatMap((c, i) => (LOW[c] ? LOW[c] : CUT[c]).map((s) => ({ points: s.map((p) => [(i - (text.length - 1) / 2) * pitch + p[0] * cap, (p[1] - 0.5) * cap]), width: weight })));
const LOW = { u: [[[-0.26, 0.64], [-0.26, 0.2], ...bow(-0.02, 0.2, 0.24, 0.2, 180, 360, 8), [0.22, 0.64]], [[0.22, 0.64], [0.22, 0], [0.3, 0]]], o: [[...bow(0, 0.72, 0.2, 0.24, 0, 360, 18)], [[-0.18, 0.2], [0.18, 0.2]]],
  p: [[[-0.24, 0], [-0.24, 1]], bowl(-0.3, 0.3, 0.44, 1), [[-0.38, 0], [-0.08, 0]]] };
const ring = (rx, ry, n = 40) => bow(0, 0, rx, ry, 0, 360, n);
export const STAMPS = {
  gold: { at: 'upper left', strokes: word('Au750', 0.52, 0.5, 0.09) },
  /** PPCo in an oval: the case maker's mark. */
  maker: { at: 'lower right', strokes: [{ points: ring(1.42, 0.68), width: 0.09 }, ...word('ppCo', 0.72, 0.62, 0.09).map((s) => ({ ...s, points: s.points.map(([x, y]) => [x - 0.02, y]) }))] },
  /** The assay mark: two discs run together. Its letters are too small to read in any picture, so it has none. */
  assay: { at: 'upper right', strokes: [{ points: [...bow(0.42, 0, 0.42, 0.42, -125, 125, 24), ...bow(-0.42, 0, 0.42, 0.42, 55, 305, 24), [0.42 + 0.42 * Math.cos(-125 * DEG), 0.42 * Math.sin(-125 * DEG)]], width: 0.07 }] },
  /** The Swiss hallmark: a St Bernard's head, looking right, in its seven-sided frame. */
  hallmark: { at: 'lower left', strokes: [{ points: [[0, 0.56], [0.42, 0.26], [0.42, -0.2], [0.18, -0.5], [-0.18, -0.5], [-0.42, -0.2], [-0.42, 0.26], [0, 0.56]], width: 0.05 },
    { points: [[-0.02, 0.27], [0.12, 0.27], [0.2, 0.2], [0.33, 0.14], [0.32, 0.02], [0.18, -0.02], [0.14, -0.14], [0.2, -0.3], [0.02, -0.27], [-0.06, -0.38], [-0.14, -0.26], [-0.28, -0.2], [-0.24, -0.02], [-0.3, 0.12], [-0.2, 0.24], [-0.02, 0.27]], width: 0.045 }] },
};

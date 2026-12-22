// The Essence's lettering as the middle lines of strokes: the squared capitals of the dial's two lines, of SWISS MADE and
// of the case back, and the narrow round figures of the date. Jost has neither. Pure data and maths, no three.js.
// Drawn from the flattened macros of the dial (57.6 px/mm) and of the back (36.9 px/mm).
//
// A letter is [width, [stroke, ...]] in cap heights, feet at y = 0. A stroke is a list of [x, y, r?]: r rounds the corner
// there. A stroke starting with 'c' is closed.

const R = 0.17, S = 0.24;
const CAPS = {
  A: [0.95, [[[0, 0], [0.475, 1, 0.03], [0.95, 0]], [[0.17, 0.3], [0.78, 0.3]]]],
  B: [0.82, [['c', [0, 0, 0.03], [0.82, 0, R], [0.82, 0.52, R], [0, 0.52, 0.01]], [[0, 0.52], [0, 1, 0.03], [0.76, 1, R], [0.76, 0.52, R], [0.5, 0.52]]]],
  C: [0.84, [[[0.84, 0.78], [0.84, 1, R], [0, 1, R], [0, 0, R], [0.84, 0, R], [0.84, 0.22]]]],
  D: [0.88, [['c', [0, 0, 0.03], [0.88, 0, S], [0.88, 1, S], [0, 1, 0.03]]]],
  E: [0.78, [[[0.78, 1], [0, 1, 0.04], [0, 0, 0.04], [0.78, 0]], [[0, 0.51], [0.7, 0.51]]]],
  F: [0.78, [[[0.78, 1], [0, 1, 0.04], [0, 0]], [[0, 0.5], [0.7, 0.5]]]],
  H: [0.84, [[[0, 0], [0, 1]], [[0.84, 0], [0.84, 1]], [[0, 0.51], [0.84, 0.51]]]],
  I: [0, [[[0, 0], [0, 1]]]],
  L: [0.74, [[[0, 1], [0, 0, 0.04], [0.74, 0]]]],
  M: [1.0, [[[0, 0], [0, 1, 0.02], [0.5, 0.36, 0.02], [1.0, 1, 0.02], [1.0, 0]]]],
  N: [0.86, [[[0, 0], [0, 1, 0.02], [0.86, 0, 0.02], [0.86, 1]]]],
  O: [0.88, [['c', [0, 0, S], [0.88, 0, S], [0.88, 1, S], [0, 1, S]]]],
  P: [0.8, [[[0, 0], [0, 1, 0.03], [0.8, 1, R], [0.8, 0.42, R], [0, 0.42]]]],
  R: [0.84, [[[0, 0], [0, 1, 0.03], [0.82, 1, R], [0.82, 0.44, R], [0, 0.44]], [[0.44, 0.44], [0.84, 0]]]],
  S: [0.82, [[[0.82, 0.8], [0.82, 1, R], [0, 1, R], [0, 0.52, R], [0.82, 0.52, R], [0.82, 0, R], [0, 0, R], [0, 0.2]]]],
  T: [0.84, [[[0, 1], [0.84, 1]], [[0.42, 1], [0.42, 0]]]],
  W: [1.3, [[[0, 1], [0.32, 0, 0.02], [0.65, 0.9, 0.02], [0.98, 0, 0.02], [1.3, 1]]]],
  X: [0.86, [[[0, 0], [0.86, 1]], [[0, 1], [0.86, 0]]]],
  Y: [0.86, [[[0, 1], [0.43, 0.48, 0.02], [0.86, 1]], [[0.43, 0.48], [0.43, 0]]]],
  '/': [0.5, [[[0, -0.05], [0.5, 1.05]]]],
  ' ': [0.45, []],
};
// squared figures of the back's ring (100) and of the laser-marked reference
const FIGS = {
  0: [0.8, [['c', [0, 0, S], [0.8, 0, S], [0.8, 1, S], [0, 1, S]]]],
  1: [0.24, [[[0, 0.78], [0.24, 1, 0.02], [0.24, 0]]]],
  3: [0.6, [[[0, 0.82], [0.02, 1, 0.24], [0.58, 1, 0.24], [0.58, 0.52, 0.2], [0.22, 0.52]], [[0.3, 0.52], [0.6, 0.52, 0.22], [0.6, 0, 0.26], [0, 0, 0.26], [0, 0.2]]]],
  6: [0.6, [[[0.5, 1], [0.16, 0.66, 0.3], [0, 0.4, 0.1], [0, 0, 0.27], [0.6, 0, 0.27], [0.6, 0.58, 0.27], [0.04, 0.58, 0.2]]]],
  9: [0.6, [[[0.1, 0], [0.44, 0.34, 0.3], [0.6, 0.6, 0.1], [0.6, 1, 0.27], [0, 1, 0.27], [0, 0.42, 0.27], [0.56, 0.42, 0.2]]]],
  '.': [0.02, [[[0, 0.02], [0.02, 0.02]]]],
};
// the date disc: tall round-shouldered figures, [R] 2.0 mm high and 1.1 wide on the picture of an 8
const q = 0.27;
const DATE = {
  0: [0.5, [['c', [0, 0, 0.25], [0.5, 0, 0.25], [0.5, 1, 0.25], [0, 1, 0.25]]]],
  1: [0.17, [[[0, 0.86], [0.17, 1, 0.01], [0.17, 0]]]],
  2: [0.5, [[[0, 0.75], [0, 1, 0.25], [0.5, 1, 0.25], [0.5, 0.62, 0.2], [0, 0, 0.01], [0.5, 0]]]],
  3: [0.5, [[[0, 0.78], [0, 1, 0.25], [0.48, 1, 0.24], [0.48, 0.54, 0.22], [0.2, 0.54]], [[0.24, 0.54], [0.5, 0.54, 0.24], [0.5, 0, 0.25], [0, 0, 0.25], [0, 0.22]]]],
  4: [0.54, [[[0.4, 0], [0.4, 0.45]], [[0.3, 1], [0, 0.26, 0.01], [0.54, 0.26]]]],
  5: [0.5, [[[0.46, 1], [0.05, 1, 0.01], [0, 0.55, 0.01], [0.5, 0.64, 0.25], [0.5, 0, 0.25], [0, 0, 0.25], [0, 0.2]]]],
  6: [0.5, [['c', [0, 0, 0.25], [0.5, 0, 0.25], [0.5, 0.58, 0.25], [0, 0.58, 0.25]], [[0, 0.3], [0, 0.5, 0.2], [0.36, 1]]]],
  7: [0.5, [[[0, 1], [0.5, 1, 0.01], [0.16, 0]]]],
  8: [0.5, [['c', [0, 0, 0.21], [0.5, 0, 0.21], [0.5, 0.53, 0.21], [0, 0.53, 0.21]], ['c', [0.03, 0.53, 0.19], [0.47, 0.53, 0.19], [0.47, 1, 0.19], [0.03, 1, 0.19]]]],
  9: [0.5, [['c', [0, 0.42, 0.25], [0.5, 0.42, 0.25], [0.5, 1, 0.25], [0, 1, 0.25]], [[0.5, 0.7], [0.5, 0.5, 0.2], [0.14, 0]]]],
};
void q;
export const FACES = { caps: { ...CAPS, ...FIGS }, date: DATE };

/** One stroke with its corners rounded, as a dense polyline; a closed one ends where it begins. */
function dense(st, n = 12) {
  const closed = st[0] === 'c', p = closed ? st.slice(1) : st, m = p.length, out = [];
  for (let i = 0; i < m; i++) {
    const c = p[i], r = c[2] || 0;
    if (!r || (!closed && (i === 0 || i === m - 1))) { out.push([c[0], c[1]]); continue; }
    const a = p[(i + m - 1) % m], b = p[(i + 1) % m], ua = [a[0] - c[0], a[1] - c[1]], ub = [b[0] - c[0], b[1] - c[1]], la = Math.hypot(...ua), lb = Math.hypot(...ub);
    const h = Math.acos(Math.max(-1, Math.min(1, (ua[0] * ub[0] + ua[1] * ub[1]) / la / lb))) / 2;
    if (Math.PI / 2 - h < 1e-3) { out.push([c[0], c[1]]); continue; }
    const d = Math.min(r / Math.tan(h), la * 0.499, lb * 0.499), rr = d * Math.tan(h), mx = ua[0] / la + ub[0] / lb, my = ua[1] / la + ub[1] / lb, ml = Math.hypot(mx, my);
    const o = [c[0] + mx / ml * rr / Math.sin(h), c[1] + my / ml * rr / Math.sin(h)];
    const p0 = [c[0] + ua[0] / la * d, c[1] + ua[1] / la * d], p1 = [c[0] + ub[0] / lb * d, c[1] + ub[1] / lb * d];
    const a0 = Math.atan2(p0[1] - o[1], p0[0] - o[0]); let da = Math.atan2(p1[1] - o[1], p1[0] - o[0]) - a0;
    while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= n; k++) out.push([o[0] + rr * Math.cos(a0 + da * k / n), o[1] + rr * Math.sin(a0 + da * k / n)]);
  }
  if (closed) out.push(out[0].slice());
  return out;
}

/**
 * A line of text as polylines in mm, centred on (0, 0).
 *   cap: height; wide: stretch across; gap: air between letters in cap heights; face: 'caps' or 'date'
 *   width: set the air so that the line comes out this wide (overrides gap)
 * Returns { strokes: [[x, y], ...][], width, letters: [{ x, w, strokes }] }: letters[i].x is the letter's middle, and its
 * strokes are about its own middle, for setting round a circle.
 */
export function textLine(str, cap, { wide = 1, gap = 0.34, face = 'caps', width = 0 } = {}) {
  const set = [...str].map(ch => FACES[face][ch]);
  if (set.some(g => !g)) throw new Error(`no letter for "${str}"`);
  const sum = set.reduce((s, g) => s + g[0] * wide, 0), air = width ? (width / cap - sum) / Math.max(1, set.length - 1) : gap;
  const total = sum + air * (set.length - 1); let x = -total / 2;
  const letters = set.map(([w, list]) => { const mid = x + w * wide / 2; x += w * wide + air; return { x: mid * cap, w: w * wide * cap, strokes: list.map(s => dense(s).map(p => [(p[0] - w / 2) * wide * cap, (p[1] - 0.5) * cap])) }; });
  return { width: total * cap, letters, strokes: letters.flatMap(l => l.strokes.map(s => s.map(p => [p[0] + l.x, p[1]]))) };
}

/**
 * The same line bent round a circle of radius r, its middle at clock angle deg (as seen by whoever reads it, x to the
 * right). inward: feet towards the outside, read from the middle, as at 6 on a dial. Returns polylines.
 */
export function textRing(str, cap, r, deg, { inward = false, ...opts } = {}) {
  const t = textLine(str, cap, opts), out = [];
  for (const l of t.letters) {
    const a = deg * Math.PI / 180 + (inward ? -1 : 1) * l.x / r, c = Math.cos(a), s = Math.sin(a), k = inward ? -1 : 1;
    for (const st of l.strokes) out.push(st.map(([x, y]) => { const X = k * x, Y = r + k * y; return [X * c + Y * s, -X * s + Y * c]; }));
  }
  return out;
}

/** Draw polylines on a 2D canvas context whose units are mm, y up. */
export function stroke(x, lines, weight, style) {
  x.save(); x.lineWidth = weight; x.lineCap = 'round'; x.lineJoin = 'round'; if (style) x.strokeStyle = style;
  for (const l of lines) { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); }
  x.restore();
}

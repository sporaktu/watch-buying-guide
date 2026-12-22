// The printed figures of the 903's scales and sub-dials, and the slide rule's arithmetic. The figures are this
// watch's own: wide, squarish, drawn with one stroke, the 1 a bare upright, the 6 and 9 with straight slanted tails.
// Drawn here as strokes from looking at the macro pictures (research/watch3d/sinn-903-jubilaeum.md); no font has them.
// Pure maths apart from paint(), so node can load it.

const R = 0.3;
// Each figure stands in a box w wide and 1 tall, origin at its lower left. A stroke is a run of [x, y, corner radius];
// c marks a closed one.
const GLYPHS = {
  0: { w: 0.86, s: [{ c: 1, p: [[0, 0, R], [0.86, 0, R], [0.86, 1, R], [0, 1, R]] }] },
  1: { w: 0, s: [{ p: [[0, 0], [0, 1]] }] },
  2: { w: 0.84, s: [{ p: [[0.02, 0.8], [0.02, 1, 0.22], [0.82, 1, 0.26], [0.82, 0.56, 0.22], [0.36, 0.44, 0.2], [0, 0, 0.02], [0.84, 0]] }] },
  3: { w: 0.8, s: [{ p: [[0, 1], [0.75, 1, 0.1], [0.75, 0.5]] }, { p: [[0.24, 0.55], [0.8, 0.55, 0.24], [0.8, 0, 0.27], [0, 0]] }] },
  4: { w: 0.94, s: [{ p: [[0.79, 0], [0.79, 1, 0.03], [0.37, 1, 0.08], [0, 0.26, 0.03], [0.94, 0.26]] }] },
  5: { w: 0.82, s: [{ p: [[0.78, 1], [0.04, 1, 0.02], [0.04, 0.58, 0.02], [0.82, 0.58, 0.25], [0.82, 0, 0.27], [0, 0]] }] },
  6: { w: 0.88, s: [{ c: 1, p: [[0, 0, 0.29], [0.88, 0, 0.29], [0.88, 0.58, 0.29], [0, 0.58, 0.29]] }, { p: [[0.09, 0.47], [0.5, 1]] }] },
  7: { w: 0.8, s: [{ p: [[0, 0.84], [0, 1, 0.02], [0.8, 1, 0.03], [0.48, 0]] }] },
  8: { w: 0.88, s: [
    { c: 1, p: [[0.06, 0.55, 0.22], [0.82, 0.55, 0.22], [0.82, 1, 0.22], [0.06, 1, 0.22]] },
    { c: 1, p: [[0, 0, 0.27], [0.88, 0, 0.27], [0.88, 0.55, 0.27], [0, 0.55, 0.27]] }] },
  9: { w: 0.88, s: [{ c: 1, p: [[0, 0.42, 0.29], [0.88, 0.42, 0.29], [0.88, 1, 0.29], [0, 1, 0.29]] }, { p: [[0.79, 0.53], [0.38, 0]] }] },
  ':': { w: 0, s: [], dots: [[0, 0.27], [0, 0.73]] },
  '.': { w: 0, s: [], dots: [[0, 0.0]] },
  // the few capitals set in the same hand: KM, NAUT., STAT.
  A: { w: 0.86, s: [{ p: [[0, 0], [0.43, 1, 0.04], [0.86, 0]] }, { p: [[0.15, 0.32], [0.71, 0.32]] }] },
  K: { w: 0.78, s: [{ p: [[0, 0], [0, 1]] }, { p: [[0.76, 1], [0.06, 0.45]] }, { p: [[0.26, 0.6], [0.78, 0]] }] },
  M: { w: 0.92, s: [{ p: [[0, 0], [0, 1, 0.02], [0.46, 0.3, 0.02], [0.92, 1, 0.02], [0.92, 0]] }] },
  N: { w: 0.8, s: [{ p: [[0, 0], [0, 1, 0.02], [0.8, 0, 0.02], [0.8, 1]] }] },
  S: { w: 0.78, s: [{ p: [[0.76, 0.84], [0.76, 1, 0.16], [0.02, 1, 0.22], [0.02, 0.53, 0.2], [0.78, 0.5, 0.2], [0.78, 0, 0.24], [0, 0, 0.16], [0, 0.17]] }] },
  T: { w: 0.8, s: [{ p: [[0, 1], [0.8, 1]] }, { p: [[0.4, 1], [0.4, 0]] }] },
  U: { w: 0.78, s: [{ p: [[0, 1], [0, 0, 0.27], [0.78, 0, 0.27], [0.78, 1]] }] },
};

/** A run of [x, y, radius] as a polyline with its corners turned through arcs. */
function rounded(p, closed, n = 7) {
  const out = [], m = p.length;
  for (let i = 0; i < m; i++) {
    const c = p[i], r = c[2] || 0;
    if (!r || (!closed && (i === 0 || i === m - 1))) { out.push([c[0], c[1]]); continue; }
    const a = p[(i + m - 1) % m], b = p[(i + 1) % m];
    const la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const u = [(a[0] - c[0]) / la, (a[1] - c[1]) / la], v = [(b[0] - c[0]) / lb, (b[1] - c[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    const d = Math.min(r / Math.tan(half), la * 0.499, lb * 0.499), q = d * Math.tan(half);
    const k = q / Math.sin(half), l = Math.hypot(u[0] + v[0], u[1] + v[1]);
    const o = [c[0] + (u[0] + v[0]) / l * k, c[1] + (u[1] + v[1]) / l * k];
    const a0 = Math.atan2(c[1] + u[1] * d - o[1], c[0] + u[0] * d - o[0]);
    let da = Math.atan2(c[1] + v[1] * d - o[1], c[0] + v[0] * d - o[0]) - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let j = 0; j <= n; j++) out.push([o[0] + q * Math.cos(a0 + da * j / n), o[1] + q * Math.sin(a0 + da * j / n)]);
  }
  if (closed) out.push(out[0]);
  return out;
}

/**
 * A line of figures as strokes, centred on the origin, +Y up, in mm.
 *   h        height of the figures between the middles of their strokes
 *   weight   stroke width as a share of h; gap: clear space between two figures' strokes, as a share of h
 *   squeeze  scales the widths (1 is the watch's own)
 * Returns { strokes: [[x, y]...][], dots: [x, y][], width, weight } (width over the strokes' outsides, weight in mm).
 */
export function figures(str, h, { weight = 0.13, gap = 0.16, squeeze = 1 } = {}) {
  const strokes = [], dots = [];
  let x = 0;
  const chars = [...str].filter(ch => ch === ' ' || GLYPHS[ch]);
  chars.forEach((ch, i) => {
    if (ch === ' ') { x += 0.5; return; }
    const g = GLYPHS[ch];
    if (i) x += gap + weight;
    for (const s of g.s) strokes.push(rounded(s.p, s.c).map(([a, b]) => [x + a * squeeze, b]));
    for (const d of g.dots || []) dots.push([x + d[0], d[1]]);
    x += g.w * squeeze;
  });
  const put = ([a, b]) => [(a - x / 2) * h, (b - 0.5) * h];
  return { strokes: strokes.map(s => s.map(put)), dots: dots.map(put), width: (x + weight) * h, weight: weight * h };
}

/** Draw a line of figures on a canvas context whose units are mm with +Y up, in its current stroke and fill styles. */
export function paint(x, str, h, opts = {}) {
  const f = figures(str, h, opts);
  x.save();
  x.lineWidth = f.weight; x.lineCap = opts.cap || 'butt'; x.lineJoin = 'round';
  for (const s of f.strokes) {
    x.beginPath();
    s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.stroke();
  }
  const r = f.weight * 0.62;
  for (const d of f.dots) { x.beginPath(); x.arc(d[0], d[1], r, 0, 2 * Math.PI); x.fill(); }
  x.restore();
  return f.width;
}

// ------------------------------------------------------------------------------------------ the slide rule

/** Clock angle (degrees clockwise from 12) of a value on either scale: 60 stands at 12 o'clock, a decade is one turn. */
export function ruleAngle(v) {
  const a = 360 * Math.log10(v / 60) % 360;
  return a < 0 ? a + 360 : a;
}

/**
 * The marks of a scale, for v from 10 up to 100: [{ v, kind }]. kind is 'long' (a numbered or half-way mark: thick and
 * long), 'mid' (a thin one), or 'short' (the in-between ones from 25 to 60). Read off the macro pictures: 10 to 12 by
 * 0.1, 12 to 25 by 0.2, 25 to 60 by 0.5, then by 1 on the turning ring and by the same 1 on the dial (6.1, 6.2 ... 9.9).
 */
export function ruleMarks() {
  const out = [], add = (v, kind) => out.push({ v: Math.round(v * 10) / 10, kind });
  for (let i = 100; i < 120; i++) add(i / 10, i % 5 === 0 ? 'long' : 'mid');
  for (let i = 60; i < 125; i++) add(i / 5, i % 5 === 0 ? 'long' : 'mid');
  for (let i = 50; i < 120; i++) add(i / 2, i % 10 === 0 ? 'long' : i % 2 === 0 ? 'mid' : 'short');
  for (let i = 60; i < 100; i++) add(i, i % 5 === 0 ? 'long' : 'mid');
  return out;
}

/** The numbers printed on the turning ring, and on the dial (there 60 to 90 read 7, 8, 9 and 60 is the white pointer). */
export const RING_NUMBERS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95];
export const DIAL_NUMBERS = [...RING_NUMBERS.filter(v => v < 60).map(v => [v, String(v)]), [70, '7'], [80, '8'], [90, '9']];

/** Red marks. On the ring: 10, 36 and 60. On the dial: 10, 33 (NAUT.), 36, 38 (STAT.) and 61 (KM). */
export const RING_RED = [10, 36, 60];
export const DIAL_RED = [10, 33, 36, 38, 61];

/** The hour scale inside the white circle: minutes on the scale above it, as hours and minutes. */
export const HOURS = [[70, '1:10'], [80, '1:20'], [90, '1:30'], [10, '1:40'], [11, '1:50'], [12, '2:00'], [15, '2:30'], [18, '3:00'],
  [21, '3:30'], [24, '4:00'], [27, '4:30'], [30, '5:00'], [36, '6:00'], [42, '7:00'], [48, '8:00'], [54, '9:00']];
/** The hour scale's marks: hours have a white triangle, half hours from 5:30 a thick mark, the rest a thin one. */
export const HOUR_THICK = [33, 39, 45, 51, 57];
export const HOUR_THIN = [65, 75, 85, 95, 10.5, 11.5, 13, 14, 16, 17, 19, 20, 22, 23, 25, 26, 28, 29, 31, 32, 34, 35, 37, 38, 40, 41, 43, 44, 46, 47, 49, 50, 52, 53, 55, 56, 58, 59];

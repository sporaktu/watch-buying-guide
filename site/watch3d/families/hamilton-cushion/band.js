// The Hamilton Cushion's strap as numbers: where it runs round the wrist, how wide and thick it is, and where its holes, loops and stitches
// sit. Pure maths, no three.js, so node loads and checks it. strap.js and buckle.js both build from solveStrap(size), which is how they meet.
//
// Everything lies in the (y, z) plane: 12 o'clock is +y, out of the dial is +z. The strap follows one closed curve measured by u in mm:
// u 0 at the 12 o'clock bar, u = half at the bottom of the wrist, u = 2 half at the 6 o'clock bar. The short piece runs from 12 to the
// buckle's bar at uP and folds round it; the long piece comes from 6 by its own s = 2 half - u, climbs through the buckle and lies on the
// outside of the short piece, under the two loops.
// [R] read off Man of Many's flat picture of all six watches, scaled by each watch's length over its lugs, good to about 1.5 mm along the
// strap; Hamilton's straight front (32 px/mm) for the padding and the stitches; [M] Hamilton; [E] estimate.
export const DEG = Math.PI / 180;

const STRAP = {
  half: 83.2, uP: 76, long: 115,                          // [R] the short piece and the long one; [E] half the loop, which closes on a wrist of 193 mm
  shape: [[0, -36], [5, -37], [11, -48], [17, -65], [23, -79], [29, -88], [35, -92], [41, -98], [47, -110], [53, -128], [59, -148], [65, -163], [71, -173], [77, -178], [83.2, -180]],   // [E] u, heading in degrees: snug on that wrist
  taper0: 3, taper: 76,                                   // [R] it narrows all the way to the buckle
  flange: 1.0, flangeEnd: 0.85, under: 1.1, underEnd: 1.0,     // [E] the flat edges over the middle line, and what lies under it, at the case and at the buckle
  pad: 0.95, padEnd: 0.12, pad0: 1.6, pad1: 4.4, thin0: 16, thin1: 58,     // [R] the padded middle stands this far over the edges; where it starts and how it runs out
  slope: [2.35, 3.35],                                    // [R] from the strap's edge: where the padding begins to rise and where it is up
  sag: 1.25,                                              // [R] the end at the case is cut hollow, to follow it: this much longer at x 9 than in the middle
  foldR: 1.15, pivotR: 0.62, gap: 0.06,                   // [E] the fold round the buckle's bar, the bar, the air between the two pieces
  stitchIn: 2.05, stitch: 2.6, stitchAt: 3.2,             // [R] the row from the edge, stitch to stitch, the first one from the bar
  first: 46.9, step: 7, holes: 8, inUse: 6, holeR: 0.85,  // [R] eight holes 7 mm apart; [E] the one in use on this wrist
  tip: 14.5, blunt: 1.5,                                  // [R] the rounded point, and the radius left at its very end
  loops: [7.4, 18.3], loopW: 5.3, loopT: 1.0,             // [R] the loops' middles from the buckle's bar (the second one slides), their width; [E]
  rail: 12.6,                                             // [R] the buckle's bar to the inner edge of its front rail
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const mix = (a, b, t) => a + (b - a) * t;

/** S: all that the leather and the buckle need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveStrap(size) {
  const { D } = size, o = size.own('band', 'STRAP', STRAP), failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
  const half = o.half, N = Math.round(half), step = half / N, rows = o.shape.map(([u, h]) => [u * half / o.shape[o.shape.length - 1][0], h]);
  const table = (u) => { let i = 0; while (i < rows.length - 2 && u > rows[i + 1][0]) i++; return mix(rows[i][1], rows[i + 1][1], clamp01((u - rows[i][0]) / (rows[i + 1][0] - rows[i][0]))); };
  const soft = (u) => { let s = 0, w = 0; for (let k = -6; k <= 6; k++) { const g = Math.exp(-((k / 3.2) ** 2)); s += g * table(Math.max(0, Math.min(half, u + k))); w += g; } return s / w; };
  const run = (k) => {
    const th = Array.from({ length: N }, (_, i) => { const u = (i + 0.5) * step; return (soft(u) + k * Math.sin((Math.PI * u) / half)) * DEG; }), pins = [[D.barY, D.barZ]];
    th.forEach((a, i) => pins.push([pins[i][0] + step * Math.cos(a), pins[i][1] + step * Math.sin(a)]));
    return { th, pins };
  };
  const miss = (k) => run(k).pins[N][0];
  let lo = -25, hi = 25; need(miss(lo) * miss(hi) < 0, `the strap cannot close: ${miss(lo).toFixed(1)} to ${miss(hi).toFixed(1)}`);
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (miss(m) * miss(lo) <= 0) hi = m; else lo = m; }
  const off = (lo + hi) / 2, { th, pins } = run(off);
  need(Math.abs(off) <= 5, `the strap had to be turned ${off.toFixed(1)} degrees from its table to close`);
  const dir = pins.map((_, k) => (k === 0 ? th[0] : k === N ? -Math.PI : (th[k - 1] + th[k]) / 2));
  const side = (u) => {
    if (u < 0) return { P: [pins[0][0] + u * Math.cos(dir[0]), pins[0][1] + u * Math.sin(dir[0])], th: dir[0] };
    const k = Math.min(N - 1, Math.floor(u / step)), f = u / step - k, a = pins[k], b = pins[k + 1];
    return { P: [mix(a[0], b[0], f), mix(a[1], b[1], f)], th: mix(dir[k], dir[k + 1], f) };
  };
  /** The closed curve at u: a point, the tangent towards larger u and the normal away from the wrist, all (y, z). */
  const loop = (u) => { const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th); return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] }; };

  const width = (s) => mix(D.strapW - 0.1, D.buckleW, smooth((s - o.taper0) / (o.taper - o.taper0)) * 0.6 + 0.4 * clamp01((s - o.taper0) / (o.taper - o.taper0)));
  /** Half the long piece's width at s, with its point: bowed sides that run into a small round end. */
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (o.long - o.tip)) / o.tip; if (t <= 0) return w; if (t >= 1) return 0; const r = o.blunt, d = o.long - s, bow = w * (1 - 0.86 * t ** 2.1); return d < r ? Math.min(bow, mix(0, w * (1 - 0.86 * (1 - r / o.tip) ** 2.1), Math.sqrt(1 - (1 - d / r) ** 2))) : bow; };
  const pad = (s) => mix(o.pad, o.padEnd, smooth((s - o.thin0) / (o.thin1 - o.thin0))) * smooth((s - o.pad0) / (o.pad1 - o.pad0));
  /** What lies over and under the middle line: flange the flat edges, top the padded middle, under the lining's side. */
  const faces = (s) => { const e = smooth((s - 8) / 50), flange = mix(o.flange, o.flangeEnd, e); return { flange, top: flange + pad(s), under: mix(o.under, o.underEnd, e) }; };
  const uP = o.uP, sP = 2 * half - uP, holeS = Array.from({ length: o.holes }, (_, i) => o.first + i * o.step);
  const onShort = (s) => faces(2 * half - s).top + o.gap + faces(s).under, overP = o.foldR + o.gap + faces(sP).under, from = sP - o.rail - 1.5;
  /** How far the long piece is lifted off the curve at its s: none, up over the buckle's bar, then on the short piece. */
  const lift = (s) => (s <= from ? 0 : s <= sP ? overP * smooth((s - from) / (sP - from)) : onShort(s) + (overP - onShort(s)) * (1 - smooth((s - sP) / 6)));
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    let out = [T[1], -T[0]]; if (out[0] * q.N[0] + out[1] * q.N[1] < 0) out = [-out[0], -out[1]];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: out };
  };

  need(width(0) <= 2 * D.lug.inner - 0.05, 'the strap is wider than the gap between the lugs');
  need(Math.abs(pins[N][0]) < 1e-6, 'the strap does not close at the bottom');
  const at = sP - holeS[o.inUse]; need(at > 1.2 && at < 3, `the hole in use lies ${at.toFixed(2)} from the buckle's bar`);
  need(sP + o.loops[1] + o.loopW / 2 <= o.long - 2, 'the long piece does not reach through the loops');
  need(holeS[o.holes - 1] < o.long - o.tip + 1, 'the last hole is in the point');
  const a0 = loop(uP), a1 = loop(uP + o.rail), bend = Math.abs((a1.P[0] - a0.P[0]) * a0.N[0] + (a1.P[1] - a0.P[1]) * a0.N[1]);
  need(bend < 2.2, `the strap bends ${bend.toFixed(2)} mm away under the buckle`);      // the buckle is bowed itself, by about 2 mm [R]
  const foldY = Math.min(o.foldR, D.barY - D.middle[1] - 0.12); need(foldY > 0.7, 'the fold at the bar runs into the case');
  for (let u = 2; u < half; u++) { const q = loop(u), f = faces(u), y = q.P[0] - q.N[0] * f.under, z = q.P[1] - q.N[1] * f.under; if (y < D.middle[1] && z > D.backZ) { failures.push(`the strap runs into the case back at u ${u}`); break; } }
  const turn = Math.max(...th.slice(1).map((a, i) => Math.abs(a - th[i]) / DEG)); need(turn < 4, `the strap turns ${turn.toFixed(1)} degrees in 1 mm`);
  const round2 = (v) => +v.toFixed(2), summary = { off: round2(off), buckleAt: a0.P.map(round2), bottomZ: round2(pins[N][1]), widest: round2(2 * Math.max(...pins.map((p) => p[0]))), overlap: round2(o.long - sP), bend: round2(bend), hole: round2(at) };
  return { o, foldY, half, width, longHalf, pad, faces, loop, lift, shortLine: loop, longLine, uP, sP, holeS, failures, summary };
}

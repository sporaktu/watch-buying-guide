// The Essence 39's steel bracelet as numbers: three rows of short links laid like bricks, one screw a link, and the
// solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is drawn.
//
// The chain. Screw k lies at s = k * pitch from screw 0, which joins the end link to link 0. Seen from outside, the
// outer rows' seams lie a quarter of a pitch before each screw and the centre row's a quarter after it, so the rows are
// half a pitch apart: a link's outer bars run from k p - q to (k + 1) p - q and its centre bar from k p + q to
// (k + 1) p + q (q = pitch / 4), less half a gap at each end. The same rule runs on into the end link (its shoulders
// stop at -q, its centre at +q) and into the clasp (its outer bars start at N p - q, its centre at N p + q).
//
// Side profile. The real links are flat, with small rolled corners outside and rounder ones on the wrist. Drawn flat and
// alike they would step at every joint of a loop this tight, so every bar here follows the one smooth line through the
// screws (NOTES.md, tricks): its outer face is that line moved out, its wrist face the line moved in.
import { DEG, solveLoop, checkLoop, widthAt } from '../../kit/loop.js';
import { bandLine, checkBand } from '../../kit/knuckle.js';
import { D } from './dims.js';

export const BAND = {
  pitch: 6.65,         // [R] flat bracelet (Monochrome 1, 16.4 px/mm): 109 px a link
  segments: 9,         // [R] counted on the half with the logo; the other half is out of the picture and taken alike [E]
  head: 8.7,           // [R] half of the clasp from the last screw to the seam: outer bars 10.4 long less q
  pin0: [22.6, -2.4],  // [R] (y, z): the first screw, under the lug's tip in the side picture (Fratello 7)
  heading0: -54 * DEG, // [R] -61 where the open bracelet hangs in the same picture; a little flatter round a wrist [E]
  turn0: -2 * DEG,     // [E] from the end link's line to the first link
  maxTurn: 26 * DEG,
  up: 1.3, down: 1.3,  // [R] 2.6 thick: 0.39 of the pitch in the side picture
  gap: 0.3,            // [R] between two links of a row, at the outer face
  lipTop: 0.5,         // [R] rolled corner at each end of the outer face
  lipUnder: 0.95,      // [R] and of the wrist face
  hair: 0.07,          // [E] between two rows
  bevel: 0.55,         // [R] polished bevel along the bracelet's edges, seen from above
  widthLug: 19.7, widthClasp: 18.0, taperLength: 56,   // [M] tapers to 18; the first link is a little narrower than the end link [R]
  centre: 8.1,         // [R] the centre row, the same width all the way
  screws: 4,           // [R] links next to the clasp with a screw in the flank (Fratello 9): at 9 o'clock on the 12 half, at 3 on the 6 half
  peak: 0.55, spread: 0.3, second: 0, peak2: 0.9, spread2: 0.16, base: 0.32,   // [E] the drape
};

const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k];

/** The smooth line through the screws at distance s from screw 0: { P, N } in the watch's (y, z). It runs on straight at both ends. */
export function lineOf(L) {
  const p = L.opts.pitch, S = L.opts.segments, at = bandLine(L, L.turn0);
  const a = at(0), b = at(S - 1e-9);
  return (s) => {
    if (s < 0) return { P: add(a.P, [a.N[1], -a.N[0]], s), N: a.N };
    if (s > p * S) return { P: [b.P[0] - (s - p * S), b.P[1]], N: [0, -1] };
    return at(s / p);
  };
}

/** Where link k's bars begin and end along the band, gaps taken off. */
export function barsOf(k, o = BAND) {
  const q = o.pitch / 4, g = o.gap / 2;
  return { outer: [k * o.pitch - q + g, (k + 1) * o.pitch - q - g], centre: [k * o.pitch + q + g, (k + 1) * o.pitch + q - g] };
}

/** Round the corner c between the directions to a and to b with radius r: n + 1 points from a's side to b's. */
function corner(a, c, b, r, n) {
  const u = [a[0] - c[0], a[1] - c[1]], v = [b[0] - c[0], b[1] - c[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
  u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv;
  const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, d = r / Math.tan(half);
  const m = [u[0] + v[0], u[1] + v[1]], lm = Math.hypot(...m), o = add(c, m, r / Math.sin(half) / lm);
  const p0 = add(c, u, d), p1 = add(c, v, d); let a0 = Math.atan2(p0[1] - o[1], p0[0] - o[0]), da = Math.atan2(p1[1] - o[1], p1[0] - o[0]) - a0;
  while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  return Array.from({ length: n + 1 }, (_, i) => [o[0] + r * Math.cos(a0 + da * i / n), o[1] + r * Math.sin(a0 + da * i / n)]);
}

/**
 * The side profile of a bar that lies on the band from s0 to s1, in the watch's own (y, z): a closed polygon,
 * anticlockwise seen from +X on the half towards 12 ... { poly, top: [i0, i1] the outer face's points, ends }.
 * It starts at the wrist face's corner at s0. up, down: how far the faces stand from the line.
 */
export function barProfile(line, s0, s1, { up = BAND.up, down = BAND.down, lipTop = BAND.lipTop, lipUnder = BAND.lipUnder, n = 9, nLip = 6 } = {}) {
  const face = (h, a, b, m) => Array.from({ length: m + 1 }, (_, i) => { const q = line(a + (b - a) * i / m); return add(q.P, q.N, h); });
  const A = line(s0), B = line(s1), u0 = add(A.P, A.N, -down), u1 = add(B.P, B.N, -down), t0 = add(A.P, A.N, up), t1 = add(B.P, B.N, up);
  const under = face(-down, s0 + lipUnder * 1.02, s1 - lipUnder * 1.02, n), top = face(up, s1 - lipTop * 1.05, s0 + lipTop * 1.05, n);
  const poly = [...corner(t0, u0, under[0], lipUnder, nLip), ...under.slice(1, -1), ...corner(under[n], u1, t1, lipUnder, nLip)];
  poly.push(...corner(u1, t1, top[0], lipTop, nLip));
  const i0 = poly.length - 1; poly.push(...top.slice(1, -1)); const i1 = poly.length;
  poly.push(...corner(top[n], t0, u0, lipTop, nLip));
  return { poly, top: [i0, i1] };
}

export const widthOf = (s, o = BAND) => widthAt(s, o);

/** Solve the loop and check it. Returns { L, line, failures, summary }; L is kit/loop.js's solution with turn0 added. */
export function solveBand(o = BAND) {
  const L = solveLoop(o); L.turn0 = o.turn0;
  const failures = checkLoop(L), N = o.segments, line = lineOf(L);
  if (Math.hypot(o.pin0[0] - D.lugTipY, o.pin0[1] - D.lugLowZ) > 1.2) failures.push('the first screw is not under the lug\'s tip');
  if (Math.abs(widthOf(N * o.pitch, o) - 18) > 0.05) failures.push(`the bracelet is ${widthOf(N * o.pitch, o).toFixed(2)} wide at the clasp, not 18`);
  L.pins.forEach((p, k) => { if (k > 1 && p[1] + o.up > D.backZ - 1 && Math.abs(p[0]) < D.lugTipY) failures.push(`screw ${k} sits under the head`); });
  const outer = [], centre = [];
  for (let k = 0; k < N; k++) { const b = barsOf(k, o); outer.push(barProfile(line, ...b.outer).poly); centre.push(barProfile(line, ...b.centre).poly); }
  const band = checkBand(L, { outer, centre, thickness: o.up + o.down, turn0: L.turn0 });
  failures.push(...band.failures);
  const r = (v) => +v.toFixed(2);
  const summary = {
    failures, pin0: o.pin0, seam: L.seam.map(v => +v.toFixed(4)), pins: N + 1, links: 2 * N, length: r(2 * L.length),
    turnsDeg: L.turns.map(t => +(-t / DEG).toFixed(1)), widest: r(Math.max(...L.pins.map(p => p[0]))), lastPin: L.pins[N].map(r),
    widthAtLug: r(widthOf(0, o)), widthAtClasp: r(widthOf(N * o.pitch, o)), band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch },
  };
  return { L, line, failures, summary };
}

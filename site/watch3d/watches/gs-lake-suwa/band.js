// The Evolution 9 bracelet as numbers: its written figures, the three rows, where each piece of a link sits along the
// chain, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a
// link is modelled. bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// How this bracelet is made. A link is one rigid piece: two outer bars and a wide centre bar set further along, joined to
// the next link by one screw or pin, so the chain turns once a link and the layout is kit/knuckle.js's (r is half the
// thickness):
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap   (a round about pin k, then a crisp end)
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r         (a crisp end, then a round about pin k + 1)
// Each half has six whole links and one short link, counted on two pictures (research file). The short link's centre is
// held by a screw in the U-shaped end piece of the clasp. So the last pitch is shorter than the others, which
// kit/loop.js's solver does not know: solveHalf() below is the same solve with a list of pitches.
import { DEG, widthAt } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D } from './dims.js';

/** Written figures, mm. */
export const BAND = {
  pitch: 8.5,          // [R] pin to pin: 8.65 on the side-on SLGA025 picture before its perspective is taken out
  segments: 6,         // [R] whole links per half, pin 0 to pin 6
  short: 6.1,          // [R] pin 6 to pin 7: the short link beside the clasp, 6.0 long to the eye
  head: 13.6,          // [R] pin 7 to the middle of the clasp: half of the 20 long cover, and 3.6 of the end piece
  pin0: [23.93, -3.68],// [R] (y, z) of the first pin, perspective corrected; it hangs from the end link below the lug tips
  heading0: -64 * DEG, // [R] the first link leaves pointing down by this much
  turnEnd: -62 * DEG,  // [R] the line of the end link's top where it meets the first link
  maxTurn: 36 * DEG,   // [E] a link this long turns further than the kit's 24 degree default
  widthLug: 21.3,      // [R] the first link, in a 22 gap
  widthClasp: 20.0,    // [R]
  taperLength: 56,     // [E] spent over this length from pin 0
  taperOffset: 0,
  thickness: 3.4,      // [R] r is half of it
  rowCentre: 11.85,    // [R] the centre row keeps its width; the outer rows take the taper
  lineIn: 1.4,         // [R] a fine engraved line this far in from each edge of the centre row
  rowGap: 0.08,        // [E] between neighbouring rows
  endGap: 0.14,        // [E] between a crisp end and the round it faces
  coverHalf: 10,       // [R] half the length of the clasp's cover along the band
  coverWidth: 19.9,    // [R]
  // where along the half the turn is tightest, and how flat the rest is (kit/loop.js)
  peak: 0.5, spread: 0.3, peak2: 0.8, spread2: 0.14, second: 0.3, base: 0.1,
};

/** Rows left to right at width w: [{ index, outer, x0, x1 }], each already inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const c = o.rowCentre / 2, g = o.rowGap / 2;
  return [{ index: 0, outer: true, x0: -w / 2, x1: -c - g }, { index: 1, outer: false, x0: -c + g, x1: c - g }, { index: 2, outer: true, x0: c + g, x1: w / 2 }];
}

/** The pitch of segment k (k = segments is the short link), and the distance of pin k from pin 0. */
export const pitchOf = (k, o = BAND) => (k < o.segments ? o.pitch : o.short);
export const pinS = (k, o = BAND) => Math.min(k, o.segments) * o.pitch + Math.max(0, k - o.segments) * o.short;

/** Distances along the chain from pin 0 of link k's bars: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, o = BAND) {
  const p = pitchOf(k, o), at = pinS(k, o), b = knuckleBars(0, { pitch: p, r: o.thickness / 2, gap: o.endGap });
  return { outer: b.outer.map(v => v + at), centre: b.centre.map(v => v + at) };
}

/** Bracelet width at a distance s from pin 0. */
export const bandWidth = (s, o = BAND) => widthAt(s, o);

/** kit/loop.js's solveLoop with a list of pitches: same turns, same bisection, the seam lands on y = 0. */
export function solveHalf(o = BAND) {
  const N = o.segments + 1, total = -Math.PI - o.heading0;
  const run = (bump) => {
    const w = [];
    for (let k = 1; k <= N; k++) {
      const u = (k - 0.5) / N;
      w.push(Math.max(0.02, o.base + bump * Math.exp(-(((u - o.peak) / o.spread) ** 2)) + o.second * Math.exp(-(((u - o.peak2) / o.spread2) ** 2))));
    }
    const sum = w.reduce((a, b) => a + b, 0), turns = w.map(v => v / sum * total), pins = [[...o.pin0]], heading = [];
    let th = o.heading0;
    for (let k = 0; k < N; k++) {
      heading.push(th);
      pins.push([pins[k][0] + pitchOf(k, o) * Math.cos(th), pins[k][1] + pitchOf(k, o) * Math.sin(th)]);
      th += turns[k];
    }
    return { pins, heading, headHeading: th, seam: [pins[N][0] + o.head * Math.cos(th), pins[N][1] + o.head * Math.sin(th)], turns };
  };
  let lo = -0.25, hi = 40, flo = run(lo).seam[0];
  if (flo * run(hi).seam[0] > 0) throw new Error(`bracelet loop cannot close: seam y is ${flo.toFixed(2)} to ${run(hi).seam[0].toFixed(2)}`);
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2, v = run(mid).seam[0]; if (v * flo <= 0) hi = mid; else { lo = mid; flo = v; } }
  const L = run((lo + hi) / 2);
  L.bump = (lo + hi) / 2;
  L.opts = o;
  L.s = L.pins.map((_, k) => pinS(k, o));
  L.length = pinS(N, o) + o.head;
  return L;
}

/** The six whole links alone, as kit/knuckle.js's linkBends and checkBand want them (one pitch throughout). */
export function wholeLinks(L) {
  const n = L.opts.segments;
  return { ...L, pins: L.pins.slice(0, n + 1), heading: L.heading.slice(0, n), turns: L.turns.slice(0, n), headHeading: L.heading[n] };
}

/** Solve and check. Returns { L, failures, summary }; summary goes to report.bracelet for tools/watch3d-loopcheck.mjs. */
export function solveBand(o = BAND) {
  const L = solveHalf(o), N = o.segments + 1, r = o.thickness / 2, failures = [];
  for (let k = 0; k < N; k++) {
    const d = Math.hypot(L.pins[k + 1][0] - L.pins[k][0], L.pins[k + 1][1] - L.pins[k][1]);
    if (Math.abs(d - pitchOf(k, o)) > 1e-9) failures.push(`pin ${k} to ${k + 1} is ${d} apart, not the pitch`);
  }
  if (Math.abs(L.seam[0]) > 0.01) failures.push(`the clasp's middle misses the centre line by ${L.seam[0].toFixed(4)} mm`);
  if (Math.abs(L.headHeading + Math.PI) > 1e-9) failures.push('the clasp is not level');
  L.turns.forEach((t, k) => {
    if (t > 1e-12) failures.push(`joint ${k + 1} bends backwards`);
    if (Math.abs(t) > o.maxTurn) failures.push(`joint ${k + 1} bends ${(Math.abs(t) / DEG).toFixed(1)} deg, more than a link allows`);
  });
  if (o.widthLug > D.lugGap - 0.4) failures.push('the first link is wider than the gap between the lugs');
  if (o.heading0 > o.turnEnd + 1e-9) failures.push('the first link leaves above the line of the end link');
  L.pins.forEach((p, k) => {
    if (p[1] + r > D.backZ && Math.abs(p[0]) < D.lugTipY - 1.9) failures.push(`pin ${k} sits inside the head`);
  });
  if (bandWidth(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const summary = {
    failures, pin0: L.pins[0].map(v => +v.toFixed(3)), seam: L.seam.map(v => +v.toFixed(4)), pins: (N + 1) * 2, links: N * 2,
    length: +(2 * L.length).toFixed(1), maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +bandWidth(0, o).toFixed(2), widthAtClasp: +bandWidth(L.s[N], o).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)), widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { L, failures, summary };
}

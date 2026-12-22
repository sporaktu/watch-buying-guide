// The PRX's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a link is drawn.
// bracelet.js and clasp.js both build from solveBand().
//
// How the real one is made (Tissot's underside picture, laid out flat with its solved camera; the bracelet's own flat picture,
// 26.7 px/mm; Time+Tide's close picture):
//   - Every LINK is one solid piece, brushed on top without a seam: two EARS and, set back towards the watch, a TONGUE.
//   - The tongue lies between the ears of the piece before it, and one pin a link goes through both. The pin is in the round end
//     of the ears, the end AWAY from the watch: the kit's knuckle layout (kit/knuckle.js) with its two rows changed over:
//       tongue  from  pin k - r            to  pin k+1 - r - gap      (the kit's `outer` bar)
//       ears    from  pin k + r + gap      to  pin k+1 + r            (the kit's `centre` bar)
//     Measured, the seams of the two rows stand 2.25 apart; a thickness and a gap is 2.45.
//   - A half is the end link, ten links, one half link (4.42 long) and the clasp's link, the same on both sides.
import { knuckleLink, placeLink, checkBand } from '../../kit/knuckle.js';
import { D, SLOPE } from './dims.js';
export const DEG = Math.PI / 180;

export const BAND = {
  segments: 10,         // [R] full links a half: the taper on the studio front laid over the one on the flat picture
  pitch: 6.52,          // [R] pin to pin: 6.46 to 6.57 on seven flanks, 6.51 on the flat picture
  halfPitch: 4.42,      // [R] flat picture: the half link beside the clasp
  head: 5.64,           // [R] flat picture: the clasp's link, from its pin to the seam
  pin0: [24.15, -1.838],// [R] (y, z) of the end link's pin: (23.97, -1.82) measured; hung under the lugs' slope by firstPin()
  heading0: -46 * DEG,  // [R] the first link leaves at 40 to 48 degrees below level
  thicknessUp: 1.14,    // [R] 2.28 thick: 2.21 to 2.31 on six flanks
  thicknessDown: 1.14,
  endGap: 0.18,         // [R]
  corner: 0.62,         // [R] radius of the two corners of a round end; a short flat is left between them
  lipTop: 0.12,         // [R] the squarish end's corners, outer face...
  lipUnder: 0.2,        // [R] ...and wrist side
  widthLug: 24.75,      // [R] studio front, at the end link's pin (press: 24.5)
  widthClasp: 17.6,     // [R] flat picture (press: 17.5)
  taperLength: 35.1,    // [R] an even taper, spent at the sixth link
  widthEnd: 27.0,       // [R] the end link where it leaves the case (press: 27)
  tongueW: 11.3,        // [R] the tongues do not taper
  tongueGap: 0.1,       // [R] between a tongue and an ear
  maxTurn: 22 * DEG,
};

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  const w = o.widthLug - (o.widthLug - o.widthClasp) * s / o.taperLength, d = w - o.widthClasp, e = 0.25;
  return o.widthClasp + (d + Math.sqrt(d * d + e * e)) / 2 - e * e / 4 / Math.max(e, Math.abs(d) + e);   // the corner eased over half a millimetre
}
/** The first pin, hung a radius under the line the lugs and the end link share. Returns [y, z]. */
export function firstPin(o = BAND) {
  const l = Math.hypot(1, SLOPE), y = o.pin0[0] - SLOPE / l * o.thicknessUp;
  return [o.pin0[0], D.caseTop + SLOPE * (y - D.bendY) - o.thicknessUp / l];
}

function run(o, k) {
  const len = [...Array(o.segments).fill(o.pitch), o.halfPitch], N = len.length, total = -Math.PI - o.heading0;
  const w = len.map((_, i) => { const u = (i + 0.5) / N; return Math.max(0.12, 1 + k * Math.cos(Math.PI * u) + 0.35 * Math.sin(Math.PI * u)); });   // k moves the turn towards the watch or the clasp
  const sum = w.reduce((a, b) => a + b, 0), turns = w.map(v => total * v / sum), pins = [firstPin(o)], heading = [], s = [0];
  let h = o.heading0;
  len.forEach((l, i) => { heading.push(h); const p = pins[i]; pins.push([p[0] + l * Math.cos(h), p[1] + l * Math.sin(h)]); s.push(s[i] + l); h += turns[i]; });
  const last = pins[N];
  return { pins, heading, headHeading: h, seam: [last[0] + o.head * Math.cos(h), last[1] + o.head * Math.sin(h)], turns, s, len, opts: o, length: s[N] + o.head };
}

/** A round end about a pin at (at, 0): out = 1 looks away from the watch, -1 towards it; its faces lean by `tilt`. Anticlockwise. */
const roundEnd = (at, r, c, out, tilt, n = 8) => {
  const co = Math.cos(tilt), si = Math.sin(tilt), pts = [], a0 = out > 0 ? -90 : 90;
  for (const [z0, from] of [[-out * (r - c), a0], [out * (r - c), a0 + 90]]) for (let i = 0; i <= n; i++) {
    const a = (from + 90 * i / n) * DEG, y = out * (r - c) + c * Math.cos(a), z = z0 + c * Math.sin(a);
    pts.push([at + y * co - z * si, y * si + z * co]);
  }
  return pts;
};
/**
 * A link's side profiles in its own frame (its near pin at (0, 0), its far pin at (length, 0), +z the outer face), closed and
 * anticlockwise: { ears, tongue, top(s), under(s) }. bendA, bendB: the turns at the two pins its faces are made for, so that the
 * band is one smooth curve however it is bent (the real links are flat and all alike; NOTES.md, tricks).
 */
export function linkProfiles(length, bendA, bendB, o = BAND) {
  const r = o.thicknessUp, c = o.corner, a = bendA / 2, b = bendB / 2;
  const K = knuckleLink({ pitch: length, r, gap: o.endGap, bendA, bendB, lipTop: o.lipTop, lipUnder: o.lipUnder, step: 0.5, nArc: 24, nLip: 5 });
  // The kit's round is taken off where it leaves the faces, and the measured end put in its place. Its polygons start at a square end:
  // `centre` runs top corner, wrist corner, underside, round, top; `outer` runs underside, wrist corner, top corner, top, round.
  const far = K.centre.filter(([y, z]) => y < length + (z > 0 ? 1 : -1) * r * Math.sin(b) - 1e-3), i = far.findIndex((p, k) => k > 0 && p[1] > 0 && far[k - 1][1] < 0);
  const near = K.outer.filter(([y, z]) => y > (z > 0 ? -1 : 1) * r * Math.sin(a) + 1e-3);
  return { ears: [...far.slice(0, i), ...roundEnd(length, r, c, 1, -b), ...far.slice(i)], tongue: [...near, ...roundEnd(0, r, c, -1, a)], top: K.top, under: K.under };
}

/**
 * Solve the loop and check it. One half, 12 o'clock side, in the (y, z) plane; the 6 o'clock half is the same turned half a turn
 * about Z. Returns { pins, heading, headHeading, seam, turns, s, len, bends, failures, summary, band }. Piece k (0 to 9 full links,
 * 10 the half link) runs from pins[k] to pins[k + 1] along heading[k]; bends[k] = { bendA, bendB }; the clasp's link runs from the
 * last pin to the seam, level.
 */
export function solveBand(o = BAND) {
  const f = (k) => run(o, k).seam[0], failures = [], need = (ok, t) => { if (!ok) failures.push(t); };
  let lo = -0.95, hi = 0.95, flo = f(lo);
  if (flo * f(hi) > 0) throw new Error(`bracelet loop cannot close: seam y is ${flo.toFixed(2)} to ${f(hi).toFixed(2)}`);
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2, v = f(m); if (v * flo <= 0) hi = m; else { lo = m; flo = v; } }
  const L = run(o, (lo + hi) / 2), r = o.thicknessUp, turn0 = Math.atan(SLOPE) - o.heading0;
  const at = (k) => Math.abs(k === 0 ? turn0 : L.turns[k - 1]), bends = L.len.map((_, k) => ({ bendA: at(k), bendB: at(k + 1) }));
  need(Math.abs(L.seam[0]) < 0.01, `the seam misses the centre line by ${L.seam[0].toFixed(3)}`);
  need(Math.abs(L.headHeading + Math.PI) < 1e-9, 'the clasp is not level');
  need(o.segments === 10, `${o.segments} links a half, not the ten counted`);
  need(Math.abs(L.pins[0][1] - o.pin0[1]) < 0.003, `the written pin0 is not the one hung from the lugs' slope, z ${L.pins[0][1].toFixed(3)}`);
  need(turn0 > 0, 'the first link leaves above the end link\'s line');
  L.turns.forEach((t, k) => { need(t < 0, `joint ${k + 1} bends backwards`); need(Math.abs(t) <= o.maxTurn, `joint ${k + 1} bends ${(Math.abs(t) / DEG).toFixed(1)} degrees, more than a link allows`); });
  L.pins.forEach(([y, z], k) => need(!(k > 0 && Math.abs(y) < D.lugTipY && z + r > D.backZ), `pin ${k} is inside the head`));
  // The kit's band check wants one pitch, so it is given the ten full links; the half link follows the same rule.
  const P = L.len.map((l, k) => linkProfiles(l, bends[k].bendA, bends[k].bendB, o)), M = { ...L, pins: L.pins.slice(0, o.segments + 1), heading: L.heading.slice(0, o.segments), headHeading: L.heading[o.segments] };
  const place = (name) => P.slice(0, o.segments).map((p, k) => placeLink(L, k, p[name]));
  const band = checkBand(M, { outer: place('ears'), centre: place('tongue'), thickness: 2 * r, turn0 });
  failures.push(...band.failures);
  const f1 = (v, n = 2) => +v.toFixed(n), ys = L.pins.map(p => p[0]), low = L.seam[1];
  const summary = {
    failures, band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam }, pin0: L.pins[0].map(v => f1(v, 3)), seam: L.seam.map(v => f1(v, 3)), links: 2 * (o.segments + 1), pitch: o.pitch, length: f1(2 * L.length, 1),
    turnsDeg: L.turns.map(t => f1(-t / DEG, 1)), widthAtLug: f1(bandWidth(0, o)), widthAtClasp: f1(bandWidth(L.s[L.s.length - 1], o)), widest: f1(Math.max(...ys) + r, 1), lowest: f1(low - r, 1), inside: [f1(2 * (Math.max(...ys) - r), 1), f1(D.backZ - low - r, 1)],
  };
  return { ...L, bends, profiles: P, band, failures, summary };
}

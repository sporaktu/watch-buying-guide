// The Ushio diver's titanium bracelet as numbers: its written figures, the three rows, where each piece of a link sits along
// the chain, and the solved loop. Pure maths (no three.js, no canvas), so node checks the loop before a link is modelled.
// bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// How this bracelet is made. A link is one rigid piece of three bars, two outer bars and a wide centre bar set further
// along, joined to the next by one pin, so the chain turns once a link and the layout is kit/knuckle.js's (r is half the
// thickness):
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r
// Each half has seven links, counted on the side-on picture. After the last pin comes the clasp: on the 6 o'clock half a
// U-shaped end piece, on the 12 o'clock half a short link that slides into the cover, and the curved cover over both. They
// lie on one arc and do not bend, so the loop treats them as a rigid HEAD (headArc), and the seam sits level under the watch.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D } from './dims.js';

/** Written figures, mm. */
export const BAND = {
  pitch: 8.3,            // [R] pin to pin: 8.36, 8.25, 8.31 and 8.17, 8.44, 8.54 on the two halves of the side-on picture
  segments: 7,           // [R] full links a half
  head: 24.7,            // [R] half the straight distance between the two last pins, 49.6 on the picture
  headBend: 22 * DEG,    // [R] half the angle of the arc the clasp lies on: the cover's own bow, radius 61, carried to the pins
  pin0: [24.62, -1.42],  // [R] (y, z) of the first pin, from two pictures (24.69, 24.57, 24.64; -1.52, -1.52, -1.32)
  heading0: -60 * DEG,   // [R] the first link leaves pointing down by this much: its outer face falls at 61.3 and 62
  turnEnd: -56 * DEG,    // [R] the line of the end link's centre where it meets the first link
  maxTurn: 26 * DEG,     // [R] the most a joint opens on the side-on picture is 24
  widthLug: 20.8,        // [R] the first link, in a 21 gap [M]
  widthClasp: 18.2,      // [R] beside the clasp, whose cover is 18.9
  taperLength: 48,       // [R] spent by the sixth link
  taperOffset: 0,
  thickness: 2.9,        // [R] 2.85 on the side-on picture; r is half of it
  rowCentre: 10.05,      // [R] the centre row keeps its width; the outer rows take the taper
  lineIn: 1.3,           // [R] a fine cut line this far in from each edge of the centre row
  rowGap: 0.07,          // [E] between neighbouring rows
  endGap: 0.14,          // [E] between a crisp end and the round it faces
  coverWidth: 18.9,      // [R]
  cover6: 20.2, cover12: 20.2,   // [R] length of the cover along the arc from the seam towards 6 and towards 12: 40.4 in all
  coverThick: 4.6,       // [R] height of the cover's side, wrist face to outer face
  // where along the half the turn is tightest, and how flat the rest is (kit/loop.js)
  // fitted to the pins of the side-on picture, both halves averaged: 1 mm rms, no joint over 22 degrees
  peak: 0.55, spread: 0.26, peak2: 0.93, spread2: 0.12, second: 0.8, base: 0.08,
};

/** Rows left to right at width w: [{ index, outer, x0, x1 }], each already inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const c = o.rowCentre / 2, g = o.rowGap / 2;
  return [{ index: 0, outer: true, x0: -w / 2, x1: -c - g }, { index: 1, outer: false, x0: -c + g, x1: c - g }, { index: 2, outer: true, x0: c + g, x1: w / 2 }];
}

/** Distances along the chain from pin 0 of link k's bars: { outer: [s0, s1], centre: [s0, s1] }. */
export const barsOf = (k, o = BAND) => knuckleBars(k, { pitch: o.pitch, r: o.thickness / 2, gap: o.endGap });

/** Bracelet width at a distance s from pin 0. */
export const bandWidth = (s, o = BAND) => widthAt(Math.max(0, s), o);

/**
 * The head's arc in the half's own (y, z) plane. a(t), for t = 0 at the last pin to o.head at the seam (and past it, on to
 * the other half), gives { p: [y, z], th }: the point of the pin line there and its heading. The arc hangs below the chord
 * by its sagitta, so its ends are the loop's last pins.
 */
export function headArc(L, o = BAND) {
  const R = o.head / Math.sin(o.headBend), zN = L.pins[o.segments][1], c = zN + R * Math.cos(o.headBend);
  const at = (t) => { const phi = o.headBend * (1 - t / o.head); return { p: [R * Math.sin(phi), c - R * Math.cos(phi)], th: -Math.PI + phi }; };
  at.R = R; at.centre = [0, c]; at.arc = R * o.headBend;     // the radius, the middle, and half the true length
  return at;
}

/** Solve the loop and check it: { L, head, turnEnd, failures, summary }; summary goes to report.bracelet. */
export function solveBand(o = BAND) {
  const L = solveLoop(o), N = o.segments, r = o.thickness / 2, head = headArc(L, o);
  // checkLoop sees the last joint against the level chord, so it gets the arc's share on top; every joint's own turn is checked below
  const failures = checkLoop({ ...L, opts: { ...o, maxTurn: o.maxTurn + o.headBend } });
  // the last joint turns from the last full link onto the arc's end, not onto the level chord
  const turnEnd = -L.turns[N - 1] - o.headBend;
  if (turnEnd < -0.5 * DEG) failures.push('the joint before the clasp bends backwards');
  if (o.widthLug > D.lugGap - 0.15) failures.push('the first link is wider than the gap between the lugs');
  if (o.heading0 > o.turnEnd + 1e-9) failures.push('the first link leaves above the line of the end link');
  L.pins.forEach(([y, z], k) => { if (z + r > D.backZ && Math.abs(y) < D.lugTipY - 1.2) failures.push(`pin ${k} sits inside the head`); });
  if (bandWidth(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  if (o.cover6 > head.arc || o.cover12 > head.arc) failures.push('the cover is longer than the arc between the last pins');
  const turnsDeg = L.turns.map((t, i) => +((i === N - 1 ? turnEnd : -t) / DEG).toFixed(1));
  if (Math.max(...turnsDeg) > o.maxTurn / DEG) failures.push('a joint opens too far');
  const widest = Math.max(...L.pins.map((p) => p[0]));
  const summary = {
    failures, pin0: L.pins[0].map((v) => +v.toFixed(3)), seam: L.seam.map((v) => +v.toFixed(4)), pins: (N + 1) * 2, links: N * 2, turnsDeg,
    widthAtLug: +bandWidth(0, o).toFixed(2), widthAtClasp: +bandWidth(L.s[N], o).toFixed(2),
    lastPin: L.pins[N].map((v) => +v.toFixed(3)), widest: +widest.toFixed(2), claspZ: +(head(o.head).p[1] - r).toFixed(2),
    // round the inside, where a wrist would be: the pin line less half the thickness, closed across the back
    inside: +(2 * (N * o.pitch + head.arc) + 2 * o.pin0[0] - 2 * Math.PI * r).toFixed(1),
  };
  return { L, head, turnEnd, failures, summary };
}

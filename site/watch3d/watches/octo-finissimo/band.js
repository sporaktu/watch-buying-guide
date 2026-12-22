// The bracelet's figures and its loop, mm. Sources and how each was read: research/watch3d/octo-finissimo.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// No three.js here: tools/watch3d-loopcheck.mjs runs this in node.
//
// The link: one flat satin block the full width of the band, cut in at the end nearer the watch, so that it has two EARS and
// a NOTCH between them. A narrower polished TONGUE at the other end reaches into the next link's notch, a little below the
// satin, and the pin through both is the only hinge: the band turns once a link. That is kit/knuckle.js's layout with the
// ears as its outer bars and the body with its tongue as its centre bar.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { bandLine } from '../../kit/knuckle.js';
import { D, endFaceZ, facetSlope } from './dims.js';

export const BAND = {
  segments: 9,           // [R] links on each half, counted on the maker's picture of the closed watch
  pitch: 5.6,            // [R] pin to pin
  head: 8.6,             // [R] one half of the clasp, from the last pin to the seam under the wrist
  pin0: [23.38, -2.25],   // [R] the pin between the end link and the first link, (y, z)
  heading0: -42 * DEG,   // [R] slope of the first link
  peak: 0.1, spread: 0.4, second: 0.6, peak2: 0.9, spread2: 0.25, // [E] shape of the drape
  maxTurn: 24 * DEG,     // [E]
  r: 1.08,               // [R] half the thickness: 2.16
  gap: 0.09,             // [R] the fine open line between one link's ears and the link before
  // widths by distance along the chain from pin 0 [R]; the links near the clasp are all alike, so that they can be taken out
  widths: [[-2, 30.2], [0, 29.7], [12, 26.3], [24, 23.0], [34, 20.9], [40, 20.5], [70, 20.5]],
  earW: 0.166,           // [R] an ear's width over the band's
  tongueDrop: 0.28,      // [R] the tongue lies this far below the satin
  slot: 0.95,            // [R] of the notch's length (along the band), the dark gap behind the tongue, at rest
  widthClasp: 20.5, widthLug: 30.2, taperLength: 40,
};

/** Width of the bracelet at a distance s along the chain from pin 0 (monotone cubic through BAND.widths). */
export function bandWidth(s) {
  const P = BAND.widths, n = P.length;
  if (s <= P[0][0]) return P[0][1];
  if (s >= P[n - 1][0]) return P[n - 1][1];
  const d = i => (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]);
  const m = i => {
    if (i === 0) return d(0);
    if (i === n - 1) return 0;
    const a = d(i - 1), b = d(i);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  };
  let i = 0; while (s > P[i + 1][0]) i++;
  const h = P[i + 1][0] - P[i][0], t = (s - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m(i + 1);
}

/** Turn at pin 0, from the end link's face to the first link (radians, positive when the band turns down). */
export const TURN0 = Math.atan(facetSlope) - BAND.heading0;

/** The solved half loop, its failed checks, and the plain figures the stage reports. */
export function solveBand(over = {}) {
  const o = { ...BAND, ...over }, L = solveLoop(o);
  const failures = checkLoop(L);
  const ys = L.pins.map(p => p[0]), zs = L.pins.map(p => p[1]);
  const wide = 2 * (Math.max(...ys) + o.r), low = Math.min(...zs, L.seam[1]) - o.r;
  if (Math.abs(wide - 62) > 4) failures.push(`the loop is ${wide.toFixed(1)} wide, not about 62`);
  if (Math.abs(D.glassTop - low - 47) > 5) failures.push(`the watch is ${(D.glassTop - low).toFixed(1)} high over all, not about 47`);
  // the first link's outer face must carry on the line of the end link's, and start clear of the lugs
  const h = o.heading0, top = [o.pin0[0] - o.r * Math.sin(h), o.pin0[1] + o.r * Math.cos(h)], off = top[1] - endFaceZ(top[0]);
  if (Math.abs(off) > 0.12) failures.push(`the first link stands ${off.toFixed(2)} off the line of the end link's face`);
  if (o.pin0[0] - o.r * Math.cos(h) < D.s3 - D.lugInX - 1.3) failures.push('the first link starts between the lugs');
  const summary = {
    failures, pin0: L.pins[0], seam: L.seam, pins: 2 * L.pins.length, links: 2 * o.segments, length: 2 * L.length,
    maxTurnDeg: Math.max(...L.turns.map(Math.abs)) / DEG, widthAtLug: bandWidth(0), widthAtClasp: o.widthClasp, wide, high: D.glassTop - low,
  };
  return { L, line: bandLine(L, TURN0), failures, summary };
}

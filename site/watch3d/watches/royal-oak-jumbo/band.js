// The bracelet's figures and its loop, mm. Sources and how each was read: research/watch3d/royal-oak-jumbo.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate. Shared by the steel and the yellow gold watch.
// No three.js here: tools/watch3d-loopcheck.mjs runs this in node.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D, lugTop } from './dims.js';

export const BAND = {
  segments: 8,          // [R] links on each half, counted on a side-on picture
  pitch: 6.4,           // [R] pin to pin
  slit: 0.35,           // [R] open slit between two links
  head: 7.9,            // [R] a clasp block, from the last pin to the seam under the wrist
  pin0: [23.85, -0.71], // [R] the pin in the lug, (y, z)
  heading0: -54 * DEG,  // [R] slope of the first link: it hangs steeper than the lug
  peak: 0.2, spread: 0.4, second: 0.1, // [E] shape of the drape: an even curve that flattens a little towards the clasp
  maxTurn: 30 * DEG,    // [E]
  thickLug: 2.5, thickClasp: 2.05, // [R]
  // widths by distance along the chain from pin 0 [R], the last [E]
  widths: [[0, 25.5], [6.4, 23.5], [12.8, 21.2], [19.2, 18.9], [25.6, 17.5], [32, 16.6], [38.4, 16.0], [51.2, 15.6], [60, 15.6]],
  bevelLug: 0.7, bevelClasp: 0.55, bevelDrop: 0.55, // [R] polished side bevels: width from the front, and height
  studWidth: 0.145,     // [R] a stud's width over the band's
  studApart0: 12.3, studApartSlope: 0.105, studApartMin: 9.4, // [R] centre to centre, falling along the chain
  studArc: 3.6,         // [R] radius of a stud's rounded ends
  studHalfTop: 1.7, studHalfMid: 2.1, // [R] half its length, on top and at mid thickness
  notch: 2.35, notchLug: 3.4, web: 1.35, // [R]
  widthClasp: 15.6, widthLug: 25.5, taperLength: 51.2,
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

const along = (a, b, s) => a + (b - a) * Math.min(1, Math.max(0, s / (BAND.segments * BAND.pitch)));
/** Thickness, side bevel width, stud width and stud spacing at a distance s along the chain. */
export const bandThick = s => along(BAND.thickLug, BAND.thickClasp, s);
export const bandBevel = s => along(BAND.bevelLug, BAND.bevelClasp, s);
export const studWidth = s => BAND.studWidth * bandWidth(s);
export const studApart = s => Math.max(BAND.studApartMin, BAND.studApart0 - BAND.studApartSlope * s);

/** The solved half loop, its failed checks, and the plain figures the stage reports. */
export function solveBand(over = {}) {
  const L = solveLoop({ ...BAND, ...over });
  const failures = checkLoop(L);
  const ys = L.pins.map(p => p[0]), zs = L.pins.map(p => p[1]);
  const wide = 2 * (Math.max(...ys) + BAND.thickLug / 2), low = Math.min(...zs, L.seam[1]) - BAND.thickClasp / 2;
  if (Math.abs(wide - 63) > 3) failures.push(`the loop is ${wide.toFixed(1)} wide, not about 63`);
  if (Math.abs(7.2 - low - 47) > 3) failures.push(`the watch is ${(7.2 - low).toFixed(1)} high over all, not about 47`);
  for (let k = 0; k <= BAND.segments; k++) {
    const s = k * BAND.pitch, w = bandWidth(s);
    if (studApart(s) + studWidth(s) > w - 2 * bandBevel(s)) failures.push(`the studs at pin ${k} run into the side bevels`);
  }
  // the first pin must sit inside the lug's metal
  const [y0, z0] = L.pins[0];
  if (z0 > lugTop(y0) - 0.6 || y0 > D.lugEndY + 0.2) failures.push('the first pin is outside the lug');
  const summary = {
    failures, pin0: L.pins[0], seam: L.seam, pins: 2 * L.pins.length, links: 2 * BAND.segments, length: 2 * L.length,
    maxTurnDeg: Math.max(...L.turns.map(Math.abs)) / DEG, widthAtLug: bandWidth(0), widthAtClasp: BAND.widthClasp, wide, high: 7.2 - low,
  };
  return { L, failures, summary };
}

// The five-row bracelet as numbers: its written figures, the five rows, which rows each segment carries, how the outline
// steps in from link to link, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is
// checked before a link is drawn. bracelet.js (links and end links, by kit/jubilee.js) and clasp.js both build from
// solveBand(). Where each figure comes from is in research/watch3d/black-bay-one-41.md.
//
// How the real one is laid out [R]: rows 1, 3 and 5 have their joints side by side every 7.1 mm; rows 2 and 4 are half a
// link further on (their valleys lie midway between the outer joints on Tudor's long front picture). So the chain turns
// twice a visible link: it is a chain of half-link segments, rows 2 and 4 on the even ones, rows 1, 3 and 5 on the odd.
// Seen from the side a link is not the Jubilee's half-moon but a lens: curved on the wrist side as well, its two points
// at mid-height (the sibling's side picture, and the bright side faces on the 79680's own bracelet close-up). See lens().
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D, lugSlope, underLugTop } from './dims.js';


/** Written figures, mm. */
export const BAND = {
  pitch: 3.55,           // [R] pin to pin, half of the 7.1 between two outer joints: 7.0 on Tudor's long front picture and
                         //     7.1 on its launch photograph, both read 3% large for the depth; 7.3 on the sibling's side
  segments: 13,          // [E] per half: six whole outer links; closes round a wrist of about 18 cm
  head: 18.2,            // [S] rigid half of the clasp, from pin 13 to the seam
  pin0: [22.692, 0.755], // (y, z) of the end link's pin; solveBand() derives it from the lug top, this is its value
  heading0: -46 * DEG,   // [S] the first segment leaves the end link this far down: 48 on the sibling's side picture
  widthLug: 21.9,        // [P] 22 between the lugs, a hairline less
  widthClasp: 17.0,      // [E] 18.1 four links from the case [R]; the taper is taken to be spent one link later
  taperOffset: 0,
  taperLength: 35.5,     // [R] 0.97 narrower at each link, five links long
  taperLinear: 1,
  stepShare: 0.44,       // [R] this share of a link's taper is a step at its joint, the rest runs along the link
  thicknessUp: 1.6,      // [S] links 3.2 thick, 2.1 to 1 seen from the side, the pins at mid-height
  thicknessDown: 1.6,
  rowCentre: 3.35,       // [R] rows 2, 3 and 4 (polished) keep this width to the clasp
  rowOuter: 5.925,       // [R] rows 1 and 5 (satin) at the lugs; they take all of the taper
  rowGap: 0.07,          // [E] between neighbouring rows
  endGap: 0.35,          // [S] between two links of a row, point to point: 0.3 to 0.5
  topGap: 0.12,          // [E] the end link's top sits this far below the lug tops
  pinBaseY: 24.2,        // [R] where along the lug-top curve the first pin is hung, so that the first outer joint is level with the lug tips
  // wrist shape for kit/loop.js, from a search in node for the smoothest loop that closes: the joints open evenly
  // from 5 degrees at the case to 13 underneath, and no two neighbours differ by more than 1.5
  peak: 0, spread: 0.35, second: 0, base: 0.05,
};

/** A link's side profile: half its length, and the power of the curve that carries it from point to point. */
export const LENS = { half: BAND.pitch - BAND.endGap / 2, power: 2, tip: 0.45 };   // [S] tip: radius of the blunt points

/** Height of a link's face above (or, negated, below) the pin line at a distance y from the link's middle. */
export function lens(y, thick = BAND.thicknessUp) {
  const u = Math.min(1, Math.abs(y) / LENS.half);
  return thick * Math.pow(1 - Math.pow(u, LENS.power), 1 / LENS.power);
}

/** Finish of the five rows, left to right: [P] "vertical brushed outer links and polished interior links". */
export const ROW_FINISH = ['brushed', 'polished', 'polished', 'polished', 'brushed'];

/** The five rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const outer = (w - 3 * o.rowCentre) / 2, rows = [];
  let x = -w / 2;
  for (let i = 0; i < 5; i++) {
    const isOuter = i === 0 || i === 4, rw = isOuter ? outer : o.rowCentre;
    rows.push({ index: i, outer: isOuter, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2 });
    x += rw;
  }
  return rows;
}

/** The rows segment k carries. Segment 0 and the last one carry rows 2 and 4, so end link and clasp hold rows 1, 3, 5. */
export const rowsOf = (k) => (k % 2 === 0 ? [1, 3] : [0, 2, 4]);

const straight = (s, o) => o.widthLug + (o.widthClasp - o.widthLug) * Math.min(1, Math.max(0, s / o.taperLength));

/**
 * Bracelet width at a distance s along the chain from pin 0. The outline is not one slope: every outer link narrows a
 * little along its length and the next one starts narrower again, 0.2 mm a side, which gives Tudor's bracelet its
 * stepped edge from above. Outer link n lies from (2n + 0.5) to (2n + 2.5) pitches.
 */
export function bandWidth(s, o = BAND) {
  const p2 = 2 * o.pitch, u = (s - o.pitch / 2) / p2, n = Math.floor(u);
  if (n < 0) return o.widthLug;
  const a = straight(n * p2, o), b = straight((n + 1) * p2, o);
  return a - (a - b) * (o.stepShare + (1 - o.stepShare) * (u - n));
}

/** The first pin, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
export const firstPin = (o = BAND) => underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);

/** Solve the loop and check it: { L, failures, summary }, L being kit/loop.js's solution. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), L = solveLoop(o, { pin0: p0 }), failures = checkLoop(L), N = o.segments;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  if (N % 2 === 0) failures.push('the last segment must carry rows 2 and 4: segments must be odd');
  const rows = rowsAt(bandWidth(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[4].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  if (o.heading0 > Math.atan(lugSlope(o.pinBaseY)) + 25 * DEG) failures.push('the first segment stands more than 25 degrees off the line of the lug top');
  L.pins.forEach((p, k) => {
    if (p[1] + o.thicknessUp > D.backZ && Math.abs(p[0]) < D.backR) failures.push(`pin ${k} sits inside the case back`);
  });
  if (o.taperLength > L.s[N]) failures.push('the taper is not spent before the clasp');
  const summary = {
    failures,
    pin0: p0.map(v => +v.toFixed(3)),
    seam: L.seam.map(v => +v.toFixed(4)),
    pins: (N + 1) * 2,
    links: N * 2,
    length: +(2 * L.length).toFixed(1),
    maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +bandWidth(0, o).toFixed(2),
    widthAtClasp: +bandWidth(L.s[N], o).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)),
    widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { L, failures, summary };
}

// The Snowflake's bracelet as numbers: the written figures, the rows, and the solved loop. Pure maths (no three.js, no
// canvas), so node checks the loop before a link is modelled. bracelet.js and clasp.js both build from solveBand().
//
// A link is one rigid piece of three bars, two satin outer bars and a centre block set further along (kit/knuckle.js).
// The links turn on one pin each. Next to the clasp each half has a SHORT link, three quarters of the others' length,
// and after it the clasp. Short link, end piece and clasp lie nearly flat under the wrist, so the loop treats them as
// one rigid HEAD whose parts are laid on a shallow arc (headArc): the seam sits level under the watch.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const BAND = {
  pitch: 8.5,            // [R] pin to pin: 8.4 and 8.6 on the loose bracelet, scaled by the 9.9 mm centre block
  segments: 6,           // [R] full links a half, counted on the standing watch; with the short one it makes 190 mm
                         //     round, and the maker says 193
  shortPitch: 6.4,       // [R] the link beside the clasp: 0.72 to 0.79 of the others
  endPiece12: 5.8,       // [R] the clasp's end pieces, from the cover's edge to the pin: 12 o'clock half...
  endPiece6: 4.7,        // [R] ...and 6 o'clock half
  coverLen: 16.5,        // [R] the clasp's cover, 16.0 and 16.8 on two pictures
  head: 19.9,            // short link + end pieces and cover shared evenly: (2 * 6.4 + 5.8 + 4.7 + 16.5) / 2
  headBend: 10 * DEG,    // [E] half the angle of the arc the head's parts lie on
  pin0: [24.95, -2.7],   // [R] the first seam lies at the lug's tip, its top a little under the lug's
  heading0: -31 * DEG,   // [R] foreshortening of the first link in the maker's front picture, both ends compared
  maxTurn: 40 * DEG,
  widthLug: 19.8,        // [M] 20 less clearance
  widthClasp: 17.8,      // [R] 17.7 on the loose bracelet
  taperLength: 46,
  taperOffset: 0,
  taperLinear: 0.8,
  r: 1.3,                // [R] half the thickness: outer and centre seams lie 2.2 to 2.7 apart
  gap: 0.1,              // [E]
  centre: 9.9,           // [R] the centre block, the same width all along
  centreSatin: 6.9,      // [R] its satin middle; a polished strip 1.5 wide each side
  stripDrop: 0.1,        // [R] the polished strips lie a little lower
  rowGap: 0.07,
  // wrist shape for kit/loop.js
  peak: 0.78, spread: 0.3, second: 0, base: 0.13,   // the evenest turn at every joint: 27.8 to 21.3 deg, then 12.5 onto the clasp
};

/** Bracelet width at a distance s along the chain from pin 0. */
export const bandWidth = (s, o = BAND) => widthAt(Math.max(0, s), o);

/** The rows at band width w: outer bars [x0, x1] on the right (mirror for the left), centre half width. */
export function rowsAt(w, o = BAND) {
  return { outer: [o.centre / 2 + o.rowGap / 2, w / 2], centre: o.centre / 2 - o.rowGap / 2, satin: o.centreSatin / 2 };
}

/**
 * The head's arc in the half's own (y, z) plane. a(t) for t = 0 at the last pin to o.head at the seam (and past it, on
 * to the other half) gives { p: [y, z], th }: the point of the pin line there and its heading. The arc hangs below the
 * chord by its sagitta, so its ends are the loop's last pins.
 */
export function headArc(L, o = BAND) {
  const R = o.head / Math.sin(o.headBend), [yN, zN] = L.pins[o.segments], c = [0, zN + R * Math.cos(o.headBend)];
  return (t) => {
    const phi = o.headBend * (1 - t / o.head);          // angle from straight down, positive towards the last pin
    return { p: [c[0] + R * Math.sin(phi), c[1] - R * Math.cos(phi)], th: -Math.PI + phi, yN };
  };
}

/** Solve the loop and check it: { L, head, turnEnd, failures, summary }. */
export function solveBand(o = BAND) {
  const L = solveLoop(o), failures = checkLoop(L), N = o.segments, head = headArc(L, o);
  const parts = (2 * o.shortPitch + o.endPiece12 + o.endPiece6 + o.coverLen) / 2;
  if (Math.abs(parts - o.head) > 0.06) failures.push(`the clasp's parts make ${parts.toFixed(2)} a half, the head is ${o.head}`);
  // the last joint turns from the last full link onto the arc's end, not onto the level chord
  const turnEnd = -(L.turns[N - 1]) - o.headBend;
  if (turnEnd < -0.5 * DEG) failures.push('the joint before the clasp bends backwards');
  if (o.widthLug / 2 > D.lugInnerX - 0.1) failures.push('the first link is wider than the gap between the lugs');
  const seamTop = [o.pin0[0] - (o.r + o.gap / 2) * Math.cos(o.heading0) - o.r * Math.sin(o.heading0), o.pin0[1] - (o.r + o.gap / 2) * Math.sin(o.heading0) + o.r * Math.cos(o.heading0)];
  if (Math.abs(seamTop[0] - D.lugTipY) > 0.5) failures.push(`the first seam is at y ${seamTop[0].toFixed(2)}, not at the lug's tip`);
  L.pins.forEach(([y, z], k) => { if (k > 0 && z + o.r > D.backZ && Math.abs(y) < D.backR) failures.push(`pin ${k} sits inside the case back`); });
  if (bandWidth(L.s[N], o) > o.widthClasp + 0.05) failures.push('the taper is not spent before the clasp');
  const turnsDeg = L.turns.map((t, i) => +((i === N - 1 ? turnEnd : -t) / DEG).toFixed(1));
  if (Math.max(...turnsDeg) > o.maxTurn / DEG) failures.push('a joint opens too far');
  const low = head(o.head).p[1];
  return {
    L, head, turnEnd, failures,
    summary: {
      failures, pin0: o.pin0, pins: 2 * (N + 2), links: `${N} and a short one a half`, turnsDeg, seamTop: seamTop.map((v) => +v.toFixed(2)),
      widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(2), claspZ: +low.toFixed(2),
      // round the inside, where a wrist would be: the pin line less one thickness, closed across the back
      inside: +(2 * (N * o.pitch + o.head) + 2 * o.pin0[0] - 2 * Math.PI * o.r).toFixed(1),
      last: L.pins[N].map((v) => +v.toFixed(3)), seam: L.seam.map((v) => +v.toFixed(4)),
    },
  };
}

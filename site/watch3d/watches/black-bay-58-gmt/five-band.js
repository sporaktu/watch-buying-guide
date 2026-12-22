// The five-link bracelet as numbers (ref. M7939G1A0NRU-0003): its figures, its five rows, the lugs' line it starts from and the solved
// loop. Pure maths, so node can check it. The links are made by families/tudor/five-link.js, the clasp by families/tudor/tfit-clasp.js.
//
// Read on Tudor's front picture (19.25 px/mm on the bracelet, which lies lower than the bezel) and on its flat picture of the clasp
// (28.3 px/mm, by the centre rows, which keep their width). The construction is the Black Bay Chrono's: rows 2 to 4 polished and
// each 0.148 of the width at the lugs (0.145 there), rows 1, 3 and 5 in step and rows 2 and 4 half a link off, all of the
// taper in the outer rows. The links are not: 8.05 long on a band of 20, where the Chrono's are 5.6 on one of 22.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, lugTop, lugSlope, lugUnder } from './dims.js';
import { claspArc } from './band.js';

/** mm and radians. [R] read off pictures, [E] chosen. */
export const FIVE = {
  pitch: 4.025,         // [R] pin to pin; a visible link is two of them: 156 px on the front picture, 227 on the flat one
  segments: 17,         // [R] per half: eight outer links on each side, counted on two pictures (one shows nine at 12)
  head: 21,             // [R] half the clasp, pin to pin: 41.1 over all on the flat picture, whose cover ends 2.8 short of the pin
  heading0: -56 * DEG,  // [E] the first segment goes on down the line of the end link
  pin0: [22.135, 0.055],  // (y, z) of the end link's pin; solveFive() derives it, this is its value
  pinBaseY: 23.6,       // [E] where along the lugs' line the first pin is hung: the first link then starts at the lug's tip
  topGap: 0.04,         // [E] the end link's top lies this far under the lugs' line
  widthLug: 19.85,      // [R] 20.3 on the picture, where the link stands clear of the lugs; kept inside their 20 here
  widthEnd: 19.85,
  widthClasp: 17.85,    // [R] 17.7 to 17.9
  taperLength: 24.3, taperOffset: -2, taperLinear: 1,   // [R] straight, spent over the first three links
  thicknessUp: 1.75,    // [R] 3.4 thick against 8 long, from the links' ends in the side views
  thicknessDown: 1.65,
  rowCentre: 2.95,      // [R] 83.5 px of 28.3; 57.3 of 19.25
  rowGap: 0.07,         // [E]
  endGap: 0.13,         // [R] a hair more than on the Chrono's shorter links
  maxTurn: 30 * DEG,    // [E] links this round at both ends turn much further before they touch
  base: 0.32, peak: 0.24, spread: 0.2, second: 0.25, peak2: 0.8, spread2: 0.16,    // [E] the wrist's shape
  claspWidth: 19.7,     // [R] 557 px
  claspR: 80,           // as the three-link bracelet's
  claspOut: 2.35,
};
export const FINISH = ['brushed', 'polished', 'polished', 'polished', 'brushed'];
/** Links of each half that come out, [12 o'clock, 6 o'clock]: they show a screw. [R] */
export const SCREWS = [4, 4];

/** The five rows at width w, each inset by half the gap; the outer two take the taper. */
export function rowsAt(w, o = FIVE) {
  const side = (w - 3 * o.rowCentre) / 2, rows = [];
  let x = -w / 2;
  for (let i = 0; i < 5; i++) {
    const outer = i === 0 || i === 4, rw = outer ? side : o.rowCentre;
    rows.push({ index: i, outer, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2 });
    x += rw;
  }
  return rows;
}

/** Segment k carries rows 2 and 4 when even, rows 1, 3 and 5 when odd: end link and clasp hold their pins with rows 1, 3 and 5. */
export const rowsOf = (k) => (k % 2 === 0 ? [1, 3] : [0, 2, 4]);
export const bandWidth = (s, o = FIVE) => widthAt(s, o);

// The lugs' tops fall ever steeper to a point, which no bracelet follows: from BEND on the end link's line runs straight.
const BEND = 21.9, BEND_Z = lugTop(BEND), BEND_S = lugSlope(BEND);
const lineSlope = (y) => (y < BEND ? lugSlope(y) : BEND_S);
const underLine = (y, depth) => { const s = lineSlope(y), l = Math.hypot(1, s); return [y + s / l * depth, (y < BEND ? lugTop(y) : BEND_Z + BEND_S * (y - BEND)) - depth / l]; };
export const LUGS = { lugSlope: lineSlope, lugUnder, underLugTop: underLine };
/** The end link's figures for this case: its wall is at radius 19 between the lugs, the back's edge at 18.3. */
export const END = { in: 18.45, inOuter: 15.9, floor: 0.1, hold: -9, holdY: 0, knuckle: 1.2, from: 15, to: 27, ring: 18.42 };

export function solveFive(o = FIVE) {
  const p0 = underLine(o.pinBaseY, o.topGap + o.thicknessUp), L = solveLoop(o, { pin0: p0 }), failures = checkLoop(L), rho = (o.pitch - o.endGap) / 2, N = o.segments;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.01) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lugs' line, [${p0.map(v => v.toFixed(3))}]`);
  if (o.heading0 > Math.atan(lineSlope(o.pinBaseY)) + 1e-9) failures.push('the first segment leaves above the line of the end link');
  if (Math.max(widthAt(0, o), o.widthEnd) > D.lugGap - 0.1) failures.push('the bracelet is wider than the gap between the lugs');
  L.pins.forEach(([y, z], k) => { if (k && Math.abs(y) < D.backR + rho && z > D.backZ - o.thicknessUp) failures.push(`pin ${k} sits inside the case back`); });
  if (widthAt(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const summary = {
    failures, pin0: p0.map(v => +v.toFixed(3)), seam: L.seam.map(v => +v.toFixed(4)), pins: 2 * (N + 1), links: 2 * N, length: +(2 * L.length).toFixed(1),
    maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1), widthAtLug: +widthAt(0, o).toFixed(2), widthAtClasp: +widthAt(L.s[N], o).toFixed(2),
    widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2), turns: L.turns.map(t => +(-t / DEG).toFixed(1)),
  };
  return { L, failures, summary, clasp: claspArc(L, L, o) };
}

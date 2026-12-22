// Shared dimensions of the Serica 8315-2 Travel Chronometer, mm. Sources: research/watch3d/serica-8315.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 39 over the bezel's teeth, 12.3 thick with the crystal, 46.5 lug tip to lug tip, 20 between the lugs.
// No three.js here: node loads this file to run checkDims(). Every part file reads its sizes from here, so that parts
// built separately meet; each group names the file that owns it.

export const D = {
  // --- mid-case, lugs, crown, crystal (case.js). The outline is flankX(), the lugs' lines are the functions below ---
  caseR: 19.35,         // [R] half width of the mid-case at 3 and 9 (the maker's back view), just inside the bezel's 19.5
  caseTop: 4.85,        // [R] top of the brushed flank, under the bezel
  caseEndR: 19.3,       // [R] the case wall between the lugs, seen below the bezel in front of the end link
  lugGap: 20,           // [M] between the lugs' inner faces, x = +-10
  lugTipY: 23.25,       // [M] 46.5 tip to tip, reached at the inner corner; the end face slants back to y 22.1 outside
  lugTipOuterY: 22.1,   // [R]
  facetY: 12.4,         // [R] where the polished outer facet of a lug starts, as nothing
  underR: 18.2,         // [R] the polished underside slopes in from the flank's lower edge to here...
  underZ: -1.0,         // [R] ...at this height, where the case back begins
  crownZ: 2.1,          // [R] crown axis height; it points along +X
  crownR: 4.0,          // [M] 8 mm across the teeth
  crownRootR: 3.55,     // [R] floor of its flutes
  crownTeeth: 24,       // [R] 15 degrees apart on a square-on picture
  crownNeckR: 2.6,      // [R] neck between case and crown
  crownX0: 20.2,        // [R] toothed body from here...
  crownX1: 23.0,        // [R] ...to here, both ends chamfered
  crownX2: 23.6,        // [R] top of the plain polished dome on its end (no logo in any picture)
  crownDomeR: 3.1,      // [R] foot of the dome
  glassR: 15.25,        // [R] crystal's edge
  glassEdgeZ: 9.1,      // [R] height where its edge turns into the dome
  glassTop: 10.1,       // [M] 12.3 over all, less the back's 2.2
  glassUnder: 8.1,      // [M] 2 mm thick, domed on both faces
  glassDome: 112,       // [R] radius of the outer dome, from the two heights above
  // --- case back (back.js): everything below underZ inside underR ---
  backR: 17.8,          // [R] screwed steel back
  backZ: -2.2,          // [R] its flat face
  backDiscR: 14.3,      // [R] where the outer ring's grain changes to the disc's
  backNotches: 6,       // [R] square key notches at 30, 90, 150... from 12
  backNotchW: 2.2,      // [R]
  backNotchR0: 15.9,    // [R] from here out to the edge
  backNotchDeep: 0.6,   // [E]
  backTextR: 12.25,     // [R] middle of the inner ring of engraving
  backTextCap: 1.2,     // [R]
  backRefR: 15.8,       // [R] middle of "8315" and of the number opposite
  backRefCap: 1.1,      // [R]
  // --- bezel (bezel.js): it turns; everything from bezelZ0 up, outside glassR ---
  bezelZ0: 5.15,        // [R] underside; a dark gap shows between it and the flank
  bezelR: 19.5,         // [M] 39 over the teeth
  bezelRootR: 19.02,    // [R] floor between the teeth
  bezelTeeth: 184,      // [R] by the period of the teeth on the square-on picture (182 to 185 in different places)
  bezelToothZ0: 5.35,   // [R] the teeth run from here...
  bezelToothZ1: 7.95,   // [R] ...to here
  bezelRimR: 18.98,     // [R] thin polished rim just inside the teeth, around the insert
  insertR1: 18.88,      // [R] ceramic insert, outer edge...
  insertZ1: 8.02,       // [R]
  insertR0: 15.55,      // [R] ...and inner edge, which stands higher: it slopes up to the crystal
  insertZ0: 8.7,        // [R]
  bezelWallR: 15.35,    // [R] thin steel inner wall beside the crystal
  bezelClicks: 48,      // [E] not published. Two ways [P]
  // --- dial and rehaut (dial.js) ---
  dialZ: 5.45,          // [R] where it APPEARS through the sapphire: camera pose fitted to 21 points of the maker's tilted picture, 0.04 mm rms
  dialR: 13.75,         // [R] where the enamel ends and the polished cone starts
  rehautR: 15.05,       // [R] top of that cone; the crystal's grey edge shows from here up
  rehautZ: 7.4,         // [R] from the same tilted picture: the wall seen at the far side is this shallow
  glassSeatZ: 8.3,      // [E] top of the crystal's edge as seen from inside
  // --- hands (hands.js): [underside, top face] of each, lowest first: 24-hour, hour, minute, seconds ---
  gmtZ: [5.75, 5.9],
  hourZ: [6.12, 6.32],
  minuteZ: [6.55, 6.75],
  secondsZ: [7.0, 7.12],
  capTop: 7.35,
};

/** The dial's printing and markers, from the square-on picture, mm from the centre. */
export const DIAL = {
  ringR: 12.1, ringW: 0.11,                      // [R] thin white circle
  minuteR1: 13.05, minuteW: 0.09,                // [R] minute ticks stand outside it
  fiveR1: 13.5, fiveW: 0.15,                     // [R] every fifth a little longer and heavier
  oddR0: 11.0, oddW: 0.2,                        // [R] ticks INSIDE it at 15, 45, 75... degrees: the odd hours of the 24-hour hand
  shortR1: 12.45,                                // [R] the ticks at 28, 29, 31 and 32 minutes, over the words
  bar12: { r0: 7.4, r1: 11.3, w: 1.36 },         // [R] lume bars with gold edges at 12 and 6, over the gold
  bar3: { r0: 8.4, r1: 11.45, w: 1.06 },         // [R] the same at 3 and 9
  dotR: 7.87, dot: 0.81,                         // [R] round plots at 1, 2, 4, 5, 7, 8, 10, 11, over the gold
  pipR: 12.05, pip: 0.44, pipMinutes: [59, 1],   // [R] two small plots on the ring either side of 12
  gold: 0.11,                                    // [R] width of the gold edge
  raised: 0.2,                                   // [E] height of the lume over the enamel
  words: { depth: [-3.42, 0.72], chrono: [-4.42, 0.78], // [R] y of the middle and height of capitals: "200m = 660ft", "CHRONOMETRE" with its accent
    foot: [12.95, 0.4] },                        // [R] "SERICA" and "SWISS" either side of the 6 o'clock tick, on the circle
};

/** The bezel's scale: two twelve-hour halves. Angles are clock degrees. */
export const SCALE = {
  brown: [277.4, 83.3],                          // [R] the brown runs clockwise between these; both 6s stand on the ivory
  numR: 17.17, numH: 2.2,                        // [R] middle and height of 2 4 6 8 10 2 4 6 8 10, tops outwards, at 30, 60, 90...
  tickR0: 16.3, tickR1: 18.05, tickW: 0.16,      // [R] long ticks at 45, 75, 105, 135, 225, 255, 285, 315
  shortR0: 16.1, shortR1: 16.95,                 // [R] short ones at 15, 165, 195, 345
  dotR: 16.5, dot: 0.41,                         // [R] dots at 0 and 180
  wordR: 17.9, wordCap: 0.93,                    // [R] "ANTE MERIDIEM" centred on 0 and "POST MERIDIEM" on 180, tops outwards
  wordSpan: 43,                                  // [R] degrees each takes up
};

/** The hands, from the square-on picture and two macros. Lengths from the centre. */
export const HANDS = {
  hour: { tip: 6.95, barb: 3.46, barbHalf: 2.05, notch: 3.75, neckHalf: 0.36, hubHalf: 0.95, tail: 1.15, frame: 0.27 },
  minute: { tip: 11.8, wide: 2.2, half: 0.8, lume0: 2.3, lume1: 8.8, tail: 1.6, frame: 0.25 },
  seconds: { tip: 12.55, half: 0.09, tail: 3.95, tailHalf: 0.42, hub: 0.56 },
  gmt: { at: 10.0, ring: 1.03, fill: 0.8, half: 0.15 },
};

/** The fluted end link and the bar that carries the bracelet (bracelet.js). */
export const LINK = {
  flutes: 23.45,        // [R] in the 20 mm, measured in seven places: rounded ribs, sharp valleys
  depth: 0.24,          // [E]
  innerR: 19.6,         // [R] its hollow end, round the case
  outerY: 21.25,        // [R] its straight end, against the bar
  half: 9.95,           // [M] fits the 20 mm gap
  thick: 2.6,           // [E]
  barY: [21.32, 23.15], // [R] the bar's brushed top follows the lug's top line between these
};

const curve = (pts) => {                          // monotone cubic through the points: smooth, and never overshoots
  const n = pts.length, h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) { h[i] = pts[i + 1][0] - pts[i][0]; d[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1] + m[0] * (x - pts[0][0]);
    if (x >= pts[n - 1][0]) return pts[n - 1][1] + m[n - 1] * (x - pts[n - 1][0]);
    let i = 0; while (x > pts[i + 1][0]) i++;
    const t = (x - pts[i][0]) / h[i], u = 1 - t;
    return pts[i][1] * (1 + 2 * t) * u * u + m[i] * h[i] * t * u * u + pts[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h[i] * t * t * u;
  };
};
const flank = curve([[6.7, 18.12], [8.4, 17.32], [10, 16.52], [11.8, 15.82], [13.1, 15.3], [14.4, 14.84], [15.7, 14.42], [17, 14.05], [18.3, 13.7], [19.55, 13.35], [20.85, 13.0], [22.2, 12.6]]);
/** [R] Half width of the mid-case and lugs at a height y from the middle: a circle, then the lyre lugs' hollow line. */
export const flankX = (y) => { const a = Math.abs(y); return a <= 6.4 ? Math.sqrt(D.caseR ** 2 - a * a) : a >= 7.4 ? flank(a) : Math.sqrt(D.caseR ** 2 - a * a) * (7.4 - a) + flank(a) * (a - 6.4); };
const top = curve([[11, 4.93], [12, 4.92], [14, 4.85], [16, 4.62], [17.4, 4.25], [19, 3.5], [20.2, 2.75], [21.7, 1.55], [23.25, 0.15]]);
/** [R] Height of the lugs' brushed top at y: the end link and the bar share this line. */
export const lugTop = (y) => (Math.abs(y) <= 11 ? 4.93 : top(Math.abs(y)));
const edge = curve([[11, 4.85], [12.4, 4.84], [13.5, 4.72], [15, 4.4], [16.8, 3.75], [18.9, 2.6], [21, 1.0], [22.5, -0.4]]);
/** [R] Height of the flank's upper edge at y: below lugTop where the polished facet has opened. */
export const flankTop = (y) => (Math.abs(y) <= 11 ? D.caseTop : edge(Math.abs(y)));
/** [R] Half width at y of the ridge between a lug's brushed top and its polished facet. */
export const ridgeX = (y) => { const a = Math.abs(y); if (a <= D.facetY) return flankX(a); const t = Math.min(1, (a - D.facetY) / (23.1 - D.facetY)); return flankX(D.facetY) + (10.15 - flankX(D.facetY)) * (t + 0.12 * t * (1 - t)); };
const under = curve([[11, 0], [12, -0.02], [15, -0.25], [17.9, -1.05], [20, -1.9], [21.6, -2.45], [22.6, -2.6]]);
/** [R] Height of the lugs' underside at y; the tip is rounded off by about 1 mm. */
export const lugUnder = (y) => (Math.abs(y) <= 11 ? 0 : under(Math.abs(y)));

/** Everything that can be checked in numbers. Returns the failures; index.js puts them in report.warnings. */
export function checkDims() {
  const f = [], near = (name, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) f.push(`${name} is ${got.toFixed(2)}, should be ${want} (within ${tol})`); };
  const less = (name, a, b, gap = 0) => { if (!(a + gap <= b + 1e-9)) f.push(`${name}: ${a.toFixed(2)} should be at least ${gap} under ${b.toFixed(2)}`); };
  near('thickness with the crystal', D.glassTop - D.backZ, 12.3, 0.05);
  near('diameter', D.bezelR * 2, 39, 0.01);
  near('lug to lug', D.lugTipY * 2, 46.5, 0.01);
  near('crown', D.crownR * 2, 8, 0.01);
  near('crystal at the centre', D.glassTop - D.glassUnder, 2, 0.05);
  near('dome height at its edge', D.glassTop - (D.glassDome - Math.sqrt(D.glassDome ** 2 - (D.glassR - 0.6) ** 2)), D.glassEdgeZ, 0.12);
  less('mid-case under the bezel', D.caseR, D.bezelR, 0.05);
  less('flank under the bezel', D.caseTop, D.bezelZ0, 0.15);
  less('crown clear of the bezel', D.bezelR, D.crownX0, 0.3);
  less('insert inside its rim', D.insertR1, D.bezelRimR, 0.05);
  less('crystal inside the bezel', D.glassR, D.bezelWallR, 0.05);
  less('rehaut inside the crystal', D.rehautR, D.glassR, 0.02);
  less('dial under the lowest hand', D.dialZ + DIAL.raised, D.gmtZ[0], 0.1);
  for (const [a, b, n] of [[D.gmtZ, D.hourZ, 'hour over 24-hour hand'], [D.hourZ, D.minuteZ, 'minute over hour hand'], [D.minuteZ, D.secondsZ, 'seconds over minute hand']]) less(n, a[1], b[0], 0.1);
  const glassUnderAt = (r) => D.glassUnder - r * r / (2 * D.glassDome);
  less('hand cap under the crystal', D.capTop, D.glassUnder, 0.2);
  less('seconds tip under the crystal', D.secondsZ[1], glassUnderAt(HANDS.seconds.tip), 0.2);
  less('seconds hand inside the rehaut', HANDS.seconds.tip, D.dialR, 0.3);
  less('print inside the dial', DIAL.fiveR1, D.dialR, 0.1);
  less('numerals inside the insert', SCALE.numR + SCALE.numH / 2, D.insertR1, 0.3);
  less('numerals outside its inner edge', D.insertR0, SCALE.numR - SCALE.numH / 2, 0.3);
  for (let y = 0; y < 22; y += 0.25) {
    if (flankX(y + 0.25) > flankX(y) + 1e-6) { f.push(`the case outline swells at y ${y}`); break; }
    if (lugTop(y) < flankTop(y) - 1e-6) { f.push(`the lug's facet is upside down at y ${y}`); break; }
    if (lugTop(y) - lugUnder(y) < 2.0) { f.push(`the lug is only ${(lugTop(y) - lugUnder(y)).toFixed(2)} thick at y ${y}`); break; }
    if (y > D.facetY && ridgeX(y) < D.lugGap / 2) { f.push(`the lug's ridge runs into the gap at y ${y}`); break; }
  }
  return f;
}

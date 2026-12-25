// Shared dimensions of the Grand Seiko Evolution 9 "White Birch" of 2026 (SLGB009, and SLGH031, SLGH033, SLGH029), mm.
// Sources: research/watch3d/gs-birch.md. [M] maker, [P] press, [R] read off a picture, [E] estimate. The [R] figures come
// from three of the maker's own pictures of the SLGB009 whose cameras were solved together (front, three-quarter, back);
// they miss by about 0.1. None is taken from the earlier Evolution 9 case (gs-lake-suwa), which is another shape.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the mid-case, where the screwed
// back begins. Overall: 40 across, 11.7 thick with both crystals, 47.2 or 47.0 lug to lug (lugTipY()), 22 between the lugs.
// No three.js here: node loads this file to run checkDims().

export const D = {
  // --- mid-case, lugs, crown, front crystal (case.js, bezel.js). The outline is halfX(); the lugs' lines are functions below ---
  caseR: 20.0,          // [M] 40 across; the brushed flank at 3 and 9
  flankTopZ: 6.05,      // [R] upper edge of the upright brushed flank at 3 and 9; the polished facet starts here...
  collarR: 19.09,       // [R] ...and runs up to here, just under the bezel
  collarZ: 6.27,        // [R]
  wallR: 18.6,          // [E] the polished wall of the mid-case between the lugs at 12 and 6, hidden by the end links
  lugGap: 22,           // [M] band width 22: the lugs' inner faces are at x = +-11
  // the end of a lug is a polished five-cornered face a-b-c-d-e that leans outwards going down, and under it a second
  // polished cut d-e-f that runs back to the foot. Corners as [x, y, z] for the 47.2 long case; y moves with lugTipY()
  lugEnd: {
    a: [11.0, 22.99, 1.38],    // [R] inner corner of the brushed top
    b: [12.64, 22.2, 1.35],    // [R] brushed top meets the polished outer facet
    c: [13.3, 22.1, 0.4],      // [R] outer facet meets the flank
    d: [13.25, 22.29, -0.5],   // [R] foot of the end face on the flank
    e: [11.0, 23.6, -0.5],     // [M] foot of the end face at the inner side: the furthest point of the case
    f: [14.0, 20.25, -1.85],   // [R] foot of the flank, where the under-cut ends
  },
  holeY: 20.7,          // [R] drilled lug hole, through the lug along X
  holeZ: -0.45,         // [R]
  holeR: 0.45,          // [R]
  crownZ: 3.8,          // [R] crown axis height; it points along +X
  crownR: 3.47,         // [R] over the teeth
  crownRootR: 3.05,     // [E] floor between the teeth
  crownX0: 20.1,        // [R] toothed body from here...
  crownX1: 23.0,        // [R] ...to here, both ends of every tooth cut back to a point
  crownX2: 23.75,       // [R] outer edge of the smooth rounded cap that carries the raised GS on a grained ground
  crownCapR: 3.0,       // [R] radius of that cap
  crownFaceR: 2.55,     // [R] radius of the grained ground inside its rim
  glassR: 16.77,        // [R] box-shaped crystal: its upright wall
  glassEdgeZ: 8.9,      // [R] top of the wall, where the dome begins
  glassTop: 9.8,        // [M] 11.7 over all less the back's 1.9
  glassUnder: 8.78,     // [E] middle of its inner face
  glassInnerDome: 400,  // [E] radius of the inner face, nearly flat
  // --- bezel (bezel.js): fixed, everything outside glassR above the collar ---
  bezelZ0: 6.84,        // [R] foot of its low upright wall; a dark groove shows between it and the collar
  bezelR: 19.33,        // [R] its widest edge
  bezelWallZ: 7.2,      // [R] top of that wall, then the wide polished slope
  bezelTopR1: 18.33,    // [R] the slope ends and the flat ring begins, brushed straight from 12 to 6
  bezelTopZ: 8.27,      // [R]
  bezelTopR0: 17.03,    // [R] inner edge of the brushed ring, z 8.31; a polished lip falls from here to the crystal
  bezelLipZ: 8.0,       // [E] foot of that lip at glassR
  // --- dial and the ring round it (dial.js) ---
  dialZ: 6.94,          // [R] face of the dial between its ridges
  dialR: 14.9,          // [R] edge of the birch dial, where the flat minute ring begins
  ringZ: 7.3,           // [R] face of the minute ring
  ringR: 15.55,         // [R] its outer edge; from there a wall climbs out to the crystal's seat
  rehautZ: 8.0,         // [E] top of that wall, at glassR
  // --- hands (hands.js): [underside, highest point] of each, lowest first ---
  hourZ: [7.2, 7.42],   // [R]
  minuteZ: [7.62, 7.95],// [R]
  secondsZ: [8.08, 8.2],// [R]
  capTop: 8.46,         // [R]
  // --- case back (back.js): the screwed ring and its crystal, everything below z = 0. What differs by movement is in BACKS ---
  backR: 18.3,          // [E] its upright edge, inside the case's opening
  backRimR: 17.93,      // [R] outer edge of the slope that is seen...
  backRimZ: -1.08,      // [R] ...and its height
  backZ: -1.8,          // [R] the flat ring at the foot of the slope
  backNotches: 6,       // [R] square key notches cut into the slope, at 30, 90, 150... degrees
  backGlassZ: -1.9,     // [M] outermost point of the back crystal: 11.7 over all
  backGlassIn: -0.8,    // [E] its inner face
  // --- movements (movement-9rb2.js, movement-9sa5.js) ---
  moveZ0: 0.1,          // [E] rear of the rotor, from how far it sits behind the back crystal on the maker's tilted picture
  holderR: 17.4,        // [E] the steel ring round the movement, seen past its edge through the window
};

/** What the two calibres measure, across and high. */
// The two movements have two backs [R, both back pictures laid flat]: flatR where the slope ends, winR the window, textR the
// middle of the engraving: on the flat satin ring of the Spring Drive, on the slope between the notches of the Hi-Beats.
export const BACKS = {
  '9RB2': { flatR: 15.9, winR: 14.05, textR: 15.0, notchR: 16.25 },
  '9SA5': { flatR: 15.64, winR: 15.05, textR: 16.45, notchR: 15.95 },
};

export const MOVE = {
  '9RB2': { d: 30.0, h: 5.02 },   // [P] Monochrome
  '9SA5': { d: 31.6, h: 5.18 },   // [P] press release figures
};
/** Dial seat of a calibre: the rear stays put, the front follows its height. */
export const moveZ1 = (cal) => D.moveZ0 + MOVE[cal].h;

/** [M] Half the lug to lug length: 47.2 for the Spring Drive, 47.0 for the three Hi-Beats. */
export const lugTipY = (cal) => (cal === '9RB2' ? 23.6 : 23.5);

/** The hands, from the maker's front picture: along from the centre, widths across. */
export const HANDS = {
  hour: { tip: 8.97, tipW: 0.87, wide: 2.6, wideAt: 0.9, tail: 2.75, tailW: 0.62 },     // [R]
  minute: { tip: 14.65, tipW: 0.4, wide: 1.45, wideAt: 0.6, tail: 2.63, tailW: 0.33 },  // [R]
  seconds: { tip: 15.1, half: 0.08, hub: 0.62, tail: 4.95, tailW: 0.66, cap: 0.42 },    // [R]
};

/** Monotone cubic through the points: smooth, and never overshoots. Runs on straight past both ends. */
export const curve = (pts) => {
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
// All of the lines below are read as functions of |y| for the 47.2 case; the 0.1 the others are shorter is taken off the end alone.
const half = curve([[5, 19.36], [7.2, 18.78], [9.2, 18.1], [11.2, 17.33], [13.4, 16.42], [15.1, 15.75], [17, 15.05], [18.9, 14.4], [20.4, 13.87], [22.1, 13.3]]);
/** [R] Half width of the case and lugs (the upright brushed flank) at a height y from the middle. */
export const halfX = (y) => { const a = Math.abs(y); return a <= 5 ? Math.sqrt(D.caseR ** 2 - a * a) : half(a); };
const flankT = curve([[0, 6.05], [3.3, 5.93], [7.2, 5.5], [11.2, 4.8], [13.4, 4.2], [15.1, 3.65], [17, 2.93], [18.9, 2.08], [20.4, 1.32], [22.1, 0.4]]);
/** [R] Upper edge of the brushed flank at y. */
export const flankTop = (y) => flankT(Math.abs(y));
const ridgeT = curve([[8.6, 6.75], [10.3, 6.35], [12.5, 5.68], [14.6, 4.9], [16.6, 4.05], [17.7, 3.55], [20.2, 2.38], [22.2, 1.35]]);
/** [R] Height of the ridge between the wide polished outer facet and the brushed top of a lug. Inside |y| 8.6 the facet runs under the bezel. */
export const ridgeZ = (y) => ridgeT(Math.max(8.6, Math.abs(y)));
const ridgeR = curve([[8.6, 17.72], [10.3, 16.95], [12.5, 16.08], [14.6, 15.3], [16.6, 14.55], [17.7, 14.15], [20.2, 13.3], [22.2, 12.64]]);
/** [R] Half width at y of that ridge. */
export const ridgeX = (y) => ridgeR(Math.max(8.6, Math.abs(y)));
/** [R] Height of the brushed top at (x, y): flat across, a hair higher towards the end link. */
export const lugTop = (x, y) => ridgeZ(y) + 0.03 * Math.min(1, Math.max(0, (ridgeX(y) - Math.abs(x)) / 1.6));
const flankU = curve([[0, 0.9], [2, 0.89], [5, 0.75], [7.9, 0.45], [12, -0.08], [15.8, -0.95], [18.4, -1.55], [20.25, -1.85]]);
/** [R] Lower edge of the brushed flank at y. */
export const flankUnder = (y) => flankU(Math.abs(y));
const underT = curve([[0, 0], [7, -0.02], [10, -0.22], [12, -0.45], [15.8, -1.28], [18.4, -1.8], [20.25, -1.95]]);
/** [E] Lowest line of the polished bevel and underside at y; level with the back crystal at the lugs' feet. */
export const lugUnder = (y) => underT(Math.abs(y));
const endT = curve([[17.4, 6.5], [18.6, 6.0], [20.4, 4.4], [22, 2.35], [23.6, 0.05], [24.6, -1.65]]);
/** [E] Top line of the end link's raised centre at y. It leads on to the first link's round about pin 0. */
export const endTop = (y) => endT(Math.abs(y));

/** Everything that can be checked in numbers, for one calibre's watch. Returns the failures; index.js puts them in report.warnings. */
export function checkDims(cal = '9RB2') {
  const f = [], near = (name, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) f.push(`${name} is ${got.toFixed(2)}, should be ${want} (within ${tol})`); };
  const less = (name, a, b, gap = 0) => { if (!(a + gap <= b + 1e-9)) f.push(`${name}: ${a.toFixed(2)} should be at least ${gap} under ${b.toFixed(2)}`); };
  const under = (r) => D.glassUnder - r * r / (2 * D.glassInnerDome);
  near('thickness with both crystals', D.glassTop - D.backGlassZ, 11.7, 0.01);
  near('diameter', D.caseR * 2, 40, 0.01);
  near('lug to lug', lugTipY(cal) * 2, cal === '9RB2' ? 47.2 : 47.0, 0.01);
  near('the drawn lug end', D.lugEnd.e[1], 23.6, 0.01);
  less('collar under the bezel', D.collarZ, D.bezelZ0, 0.3);
  less('collar inside the flank', D.collarR, D.caseR, 0.4);
  less('crown clear of the case', D.caseR, D.crownX0, 0.05);
  less('crown under the bezel', D.crownZ + D.crownRootR, D.bezelZ0 + 0.05);
  less('crystal inside the bezel ring', D.glassR, D.bezelTopR0, 0.2);
  less('minute ring inside the crystal', D.ringR, D.glassR, 0.5);
  less('dial over the movement', moveZ1(cal), D.dialZ, 0.4);
  less('movement clear of the back crystal', D.backGlassIn, D.moveZ0, 0.4);
  less('movement inside its holder', MOVE[cal].d / 2, D.holderR, 1);
  less('holder inside the case', D.holderR, D.wallR, 0.5);
  less('back inside the case', D.backR, D.wallR);
  const B = BACKS[cal];
  if (B.textR < B.flatR) { less('window inside the engraving', B.winR, B.textR, 0.8); less('engraving on the flat ring', B.textR, B.flatR, 0.8); }
  else { less('engraving on the slope', B.flatR, B.textR, 0.7); less('engraving inside the rim', B.textR, D.backRimR, 0.7); }
  less('window inside the flat ring', B.winR, B.flatR, 0.5);
  less('hour hand over the dial', D.dialZ, D.hourZ[0], 0.2);
  less('hour hand inside the markers', HANDS.hour.tip, 10.05, 0.5);
  for (const [a, b, n] of [[D.hourZ, D.minuteZ, 'minute over hour hand'], [D.minuteZ, D.secondsZ, 'seconds over minute hand']]) less(n, a[1], b[0], 0.1);
  less('hand cap under the crystal', D.capTop, D.glassUnder, 0.2);
  less('seconds tip under the crystal', D.secondsZ[1], under(HANDS.seconds.tip), 0.2);
  less('minute hand inside the ring', HANDS.minute.tip, D.dialR);
  less('minute hand over the ring', D.ringZ, D.minuteZ[0], 0.2);
  for (let y = 0; y < 22; y += 0.2) {
    if (halfX(y + 0.2) > halfX(y) + 1e-6) { f.push(`the case outline swells at y ${y.toFixed(1)}`); break; }
    if (y > 8.6 && ridgeZ(y) < flankTop(y) + 0.6) { f.push(`the lug's polished facet closes up at y ${y.toFixed(1)}`); break; }
    if (y < 20.2 && flankUnder(y) < lugUnder(y) + 0.08) { f.push(`the bevel under the flank closes up at y ${y.toFixed(1)}`); break; }
    if (y > 12 && ridgeX(y) < D.lugGap / 2 + 1) { f.push(`the lug's ridge runs into the gap at y ${y.toFixed(1)}`); break; }
  }
  less('lug hole over the underside', lugUnder(D.holeY) + D.holeR, D.holeZ, 0.5);
  less('lug hole under the top', D.holeZ + D.holeR, flankTop(D.holeY), 0.5);
  return f;
}

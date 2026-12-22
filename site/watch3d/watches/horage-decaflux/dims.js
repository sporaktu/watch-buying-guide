// Shared dimensions of the Horage DecaFlux PR, Sunray Blue, mm. Sources and picture scales: research/watch3d/horage-decaflux.md.
// [M] maker, [P] press, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().
//
// Pictures the marks name:
//   F  the shop's straight-on front of the blue PR, 15.5 px/mm on the dial and 15.6 at the bezel, centre 600.1, 771.3
//   T  the shop's tilted view of the white PR: camera 34.9 degrees up, 20.2 px/mm, solved on the bezel and the crystal
//   Q  the shop's three-quarter of the blue PR: its camera was solved on the dial's markers and the crown (17.1 px/mm, 3 px
//      off at worst) and the near flank laid out flat, which gives a true side view of the case and the bracelet
//   B  the shop's back of the PR (DF0224), laid flat onto K; its centre lands within a pixel of K's
//   K  the maker's straight-on render of calibre K3 with the power reserve hand, 37.5 px/mm
//   S  the maker's render of the flank and crown; L the maker's line drawing (its labels only: it is not to scale)

export const D = {
  // ---- the whole
  bezelR: 20.0,        // [M] 40 across, measured over the bezel
  thickness: 9.98,     // [M] with both sapphires
  lugToLug: 46,        // [M] L
  lugGap: 22,          // [M] L

  // ---- heights. The total is [M]; its split is read off Q, laid out flat on the flank (z = 0 is the flank's lower edge)
  backZ: -2.18,        // the lowest point: the back's ring round the glass
  backGlassZ: -2.02,   // [E] the back sapphire's outer face, a little sunk in its ring
  backGlassIn: -0.8,   // [E] and its inner face
  caseTop: 5.0,        // [R] Q: the mid-case's upper edge, where the bezel sits
  bezelEdgeZ: 5.9,     // [R] Q: the bezel's widest line
  bezelTopZ: 7.38,     // [R] Q, T: the bezel's inner, upper edge, 1.4 to 1.5 above its widest line
  glassTop: 7.8,       // the crystal's flat top: what is left of 9.98
  glassIn: 6.45,       // [E] and its underside
  dialZ: 5.05,         // [R] Q, T: the markers' tops look level with the bezel's edge; the sapphire lifts them by 0.5 to 0.7

  // ---- mid-case and lugs
  caseR: 19.75,        // [R] F: the flank, just inside the bezel
  flankPts: [[16.35, 11.05], [15.45, 13.6], [14.55, 16.0], [14.0, 17.8], [13.5, 20.0], [12.95, 22.05]],   // [R] F: the lug's outer edge, (x, y)
  lugTipY: 23.0,       // [M] half of lug to lug, at the lug's inner corner
  lugTipOuterY: 22.05, // [R] F: the end is cut slanting, the outer corner stands back
  tipR: 0.8,           // [R] Q: the end is round in side view, about z = tipZ
  tipZ: -0.75,
  backR: 19.2,         // [R] B: the back's ring
  backBevelR: 18.6,    // [E] where its flat face turns down to the flank

  // ---- crown, at 3 o'clock
  crownZ: 2.45,        // [R] S, Q: on the middle of the flank
  crownR: 3.3,         // [R] F: 6.6 across the teeth
  crownX0: 20.0,       // [R] F: the teeth start here
  crownX1: 23.35,      // [R] F: the flat end
  crownTeeth: 12,      // [R] F and S: teeth 30 degrees apart
  crownFaceR: 2.35,    // [R] S: the satin disc with the H

  // ---- bezel, gasket, crystal
  bezelIn: 17.45,      // [R] F: inner edge of the brushed ring, 272 px at 15.6
  gasketR0: 17.0,      // [R] F: the blue ring round the crystal, 266 to 272 px
  gasketR1: 17.43,
  glassR: 17.05,       // [R] F
  glassBevel: 0.45,    // [E] the crystal's chamfer
  rehautR: 16.75,      // [R] F: the polished wall round the dial, 259 px

  // ---- dial, all [R] F
  tickR0: 15.15, tickR1: 15.87, tickW: 0.1,      // fitted over 37 ticks; width from the 3H close-up
  numeralR: 15.55, numeralH: 0.92,               // 60 05 10 ... 55
  markR0: 9.81, markR1: 14.71,                   // every marker, inner and outer end
  markW: 1.98,                                   // the four batons
  wedgeW0: 1.0, wedgeW1: 1.35,                   // the eight wedges, inner and outer end
  lumeW: 1.22, lumeW0: 0.27, lumeW1: 0.61,       // the lume in the batons, and in the wedges at each end
  lumeR0: 10.17, lumeR1: 14.32,
  markH: 0.42,                                   // [E] height above the dial
  logoY: 6.5, logoCap: 1.37,                     // the wordmark's middle and height
  nameY: -4.62, nameCap: 0.82, nameW: 6.3,       // DECA FLUX
  line1Y: -5.94, line1W: 5.72, lineCap: 0.63,    // CHRONOMETER
  line2Y: -6.83, line2W: 8.15,                   // OFFICIALLY CERTIFIED
  townR: 14.48, townCap: 0.46, townDeg: 13.4,    // BIEL and BIENNE, this far either side of 6 o'clock

  // ---- hands, all [R] F; heights [E]
  hourTip: 9.39, hourShoulder: 8.58, hourW: 1.6, hourLumeW: 0.78, hourLume: [1.93, 8.06],
  minuteTip: 15.0, minuteShoulder: 14.3, minuteW: 1.42, minuteLumeW: 0.61, minuteLume: [2.05, 13.8],
  hubR: 0.75,                                    // the seconds hand's dark hub
  secondsTip: 14.9, secondsTail: 4.65,
  hourZ: 5.54, minuteZ: 5.81, secondsZ: 6.08, handT: 0.16,   // each hand's underside, and its thickness

  // ---- movement: seen from the back with 12 up the crown is on the left. Radii [R] K and B, heights [E]
  moveR: 15.0,         // [M] 30 across
  moveTop: 4.65,       // its dial side; 4.2 thick [M]
  rotorZ: 0.45,        // the rotor's outer face
  bridgeZ: 1.15,       // the bridges' faces
  plateZ: 2.85,        // the deepest floor to be seen, in the balance's well
  backWallR: 15.6,     // the dark wall between the back's ring and the movement
  backGlassR: 15.55,   // [R] B: the back sapphire's visible edge, inside the ring's pale polished lip
  rotorRest: 155,      // [R] B, its camera solved: degrees anticlockwise from 3 o'clock, seen from the back, where the rotor's weight stands
};

/** A smooth curve through points [[at, value], ...], level at the first and going on straight past the last. */
function through(p) {
  const n = p.length, m = p.map((_, k) => (k === 0 ? 0 : k === n - 1 ? (p[k][1] - p[k - 1][1]) / (p[k][0] - p[k - 1][0]) : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0])));
  return (v) => {
    if (v <= p[0][0]) return p[0][1];
    if (v >= p[n - 1][0]) return p[n - 1][1] + m[n - 1] * (v - p[n - 1][0]);
    let i = 0;
    while (v > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (v - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
const OUT = through([[8, 5.0], [12, 4.78], [14, 4.4], [16, 3.8], [17.5, 3.15], [19.5, 2.0], [21, 0.8], [22.05, -0.3]]);   // [R] Q
const IN = through([[14, 5.0], [17, 4.75], [19, 3.85], [21, 2.4], [22.3, 1.0], [23, 0.1]]);                                // [R] Q
const LOW = through([[10, 0], [12, 0.06], [14, 0.16], [16, 0.0], [17.5, -0.42], [19, -1.0], [20.2, -1.4], [21.2, -1.55], [23, -1.55]]);   // [R] Q
/** Height of the lug's upper edge at y: `lugOut` where it meets the brushed flank, `lugTop` at its inner side by the bracelet. */
export const lugOut = (y) => OUT(Math.abs(y));
export const lugTop = (y) => IN(Math.abs(y));
/** Height of the lug's (and the mid-case's) underside at y. */
export const lugUnder = (y) => LOW(Math.abs(y));
/** Half width of the case and lugs at y, seen from the front: the flank's circle, running into the lug's outer edge. */
export function flankX(y) {
  const a = Math.abs(y), p = D.flankPts;
  if (a <= p[0][1]) return Math.sqrt(D.caseR ** 2 - a * a);
  if (a >= p[p.length - 1][1]) return p[p.length - 1][0];
  let i = 0;
  while (a > p[i + 1][1]) i++;
  // a cubic through the points, entered along the circle
  const slope = (k) => (k === 0 ? -p[0][1] / p[0][0] : k === p.length - 1 ? (p[k][0] - p[k - 1][0]) / (p[k][1] - p[k - 1][1]) : (p[k + 1][0] - p[k - 1][0]) / (p[k + 1][1] - p[k - 1][1]));
  const h = p[i + 1][1] - p[i][1], t = (a - p[i][1]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p[i][0] + (t3 - 2 * t2 + t) * h * slope(i) + (3 * t2 - 2 * t3) * p[i + 1][0] + (t3 - t2) * h * slope(i + 1);
}

/** The end link's top line, a hair under the lugs'; it runs on past them to the first joint. */
export const endTop = (y) => lugTop(y) - 0.08;
export const endSlope = (y) => { const a = Math.abs(y); return -(endTop(a + 1e-4) - endTop(a - 1e-4)) / 2e-4; };   // positive: falling outward
/** The point d under the end link's top at y, measured square to it. Returns [y, z]. */
export function underEndTop(y, d) {
  const a = Math.atan(endSlope(y));
  return [y - d * Math.sin(a), endTop(y) - d * Math.cos(a)];
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, f = (v) => v.toFixed(2);
  need(Math.abs(D.glassTop - D.backZ - D.thickness) < 0.02, `thickness is ${f(D.glassTop - D.backZ)}, not ${D.thickness}`);
  need(Math.abs(2 * D.lugTipY - D.lugToLug) < 0.02, `lug to lug is ${f(2 * D.lugTipY)}, not ${D.lugToLug}`);
  need(Math.abs(2 * D.bezelR - 40) < 0.02, `the bezel is ${f(2 * D.bezelR)} across, not 40`);
  need(Math.abs(D.moveTop - D.rotorZ - 4.2) < 0.02, `the movement is ${f(D.moveTop - D.rotorZ)} thick, not 4.2`);
  const zs = ['backZ', 'backGlassZ', 'backGlassIn', 'rotorZ', 'bridgeZ', 'plateZ', 'moveTop', 'dialZ', 'hourZ', 'minuteZ', 'secondsZ', 'glassIn', 'bezelTopZ', 'glassTop'];
  zs.slice(1).forEach((n, i) => need(D[n] > D[zs[i]], `${n} (${D[n]}) is not above ${zs[i]} (${D[zs[i]]})`));
  need(D.dialZ - D.moveTop >= 0.3, 'the dial touches the movement');
  need(D.hourZ > D.dialZ + D.markH, 'the hour hand touches the markers');
  need(D.minuteZ - D.hourZ - D.handT >= 0.1 && D.secondsZ - D.minuteZ - D.handT >= 0.1, 'less than 0.1 of air between two hands');
  need(D.glassIn - D.secondsZ - D.handT >= 0.2, 'the seconds hand is under 0.2 from the crystal');
  const rs = ['secondsTip', 'tickR0', 'tickR1', 'rehautR', 'gasketR0', 'gasketR1', 'bezelIn', 'caseR', 'bezelR'];
  rs.slice(1).forEach((n, i) => need(D[n] >= D[rs[i]], `${n} (${D[n]}) is inside ${rs[i]} (${D[rs[i]]})`));
  need(D.markR1 < D.tickR0 && D.numeralR - D.numeralH / 2 > D.markR1, 'a marker runs into the minute track');
  need(D.moveR < D.backGlassR && D.backGlassR <= D.backWallR && D.backWallR < D.backBevelR && D.backBevelR < D.backR && D.backR < D.caseR, 'the back\'s radii are out of order');
  need(flankX(D.lugTipOuterY) > D.lugGap / 2 + 1.5, 'the lug tips are under 1.5 wide');
  need(D.crownZ - D.crownR > D.backZ && D.crownZ + D.crownR < D.bezelTopZ, 'the crown stands out past the watch');
  for (let y = 0; y < D.lugTipOuterY; y += 0.5) need(lugOut(y) - lugUnder(y) > (y > 21.5 ? 0.9 : 1.6), `the lug is only ${f(lugOut(y) - lugUnder(y))} thick at y ${y}`);
  return bad;
}

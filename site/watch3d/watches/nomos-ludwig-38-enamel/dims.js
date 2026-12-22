// Shared dimensions of the NOMOS Ludwig 38 enamel white, in mm. Sources: research/watch3d/nomos-ludwig-38-enamel.md.
// [M] the maker's page; [R] read off a named picture at a stated scale; [P] press; [E] estimate.
//   front  the maker's straight front picture, 24.0 px a mm        back  its steel back, 23.4 to 23.8 px a mm
//   low    detail_3, its camera solved from the minute track (0.26 px over 661 points): plane figures good to 0.1, heights to 0.3
//   side   the side-on picture of refs. 234 and 235, the same case, 53.5 px a mm in the middle plane
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock (the crown) is +X; z = 0 is the underside of the mid-case, where the back meets it.
// Seen from behind with 12 up the crown is on the LEFT, as in the maker's own pictures of both backs.
// No three.js here: node loads this file to run checkDims().

/** Straight-line reading of a table of [key, value] rows, held flat past both ends. */
export function read(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  for (let i = 1; i < n; i++) if (k <= table[i][0]) {
    const [a, u] = table[i - 1], [b, v] = table[i];
    return u + (v - u) * (k - a) / (b - a);
  }
  return table[n - 1][1];
}

/** The same with a smooth monotone curve through the rows: for edges a reflection runs along. */
export function curve(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  if (k >= table[n - 1][0]) return table[n - 1][1];
  let i = 0; while (k > table[i + 1][0]) i++;
  const d = (j) => (table[j + 1][1] - table[j][1]) / (table[j + 1][0] - table[j][0]);
  const m = (j) => { if (j === 0) return d(0); if (j === n - 1) return d(n - 2); const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = table[i + 1][0] - table[i][0], t = (k - table[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * table[i + 1][1] + (t3 - t2) * h * m(i + 1);
}

/** What is the same on both versions. */
const CASE = {
  caseD: 37.5, lugToLug: 47.5, lugWidth: 19,          // [M]
  caseR: 18.75,          // [M] the mid-case's upright band: 450.0 px on front
  // the mid-case: one upright band that rolls under into a bowl. [radius, z] from the joint under the bezel to the back's seam. [R] side
  bowl: [[18.75, 3.97], [18.75, 3.1], [18.66, 2.62], [18.5, 2.15], [18.27, 1.7], [17.98, 1.25], [17.6, 0.78], [17.14, 0.38], [16.6, 0.12], [15.9, 0]],
  bandTop: 3.97,         // [R] side
  // the bezel: a smooth rounded shoulder, no crease. [radius, z] from the joint up and in to the crystal. [R] side
  bezel: [[18.68, 4.02], [18.73, 4.1], [18.73, 4.3], [18.71, 4.58], [18.66, 4.9], [18.5, 5.19], [18.13, 5.45], [17.75, 5.55], [17.45, 5.58], [17.3, 5.56]],
  bezelTop: 5.58,        // [R] side: 0.15 to 0.17 under the crystal's top
  glassR: 17.25,         // [R] front, the dark line round the crystal: 422.5 px less the 0.35 of the bezel's lip
  glassFlatR: 16.95,     // [R] side: the crystal stands out of the bezel with a small sloping edge...
  glassEdge: 5.7,        // [R] ...and is flat to the eye from here in
  glassTop: 5.75,        // [M] with either back this makes the maker's thickness
  glassT: 0.8,           // [E]
  // the ring between dial and crystal: a polished upright wall that mirrors the minute track, then the crystal's speckled seat. [R] front
  dialR: 16.95, wallR: 17.05, seat0: 17.05, seat1: 17.25,
  dialTop: 3.95,         // [R] low puts it 0.1 over to 0.3 under the joint; [E] within that
  dialT: 0.4,            // [E]
  // --- the dial's print: radii [R] low, flattened, and the macro of ref. 234, which agree; front's track is narrower and is not followed
  trackIn: 15.34, trackOut: 16.19, trackW: 0.065,      // the two rings' middles and their width ([R] 234's macro, 81.8 px a mm: 0.05 of full black)
  tick: 0.065, tick5: 0.225,                           // [R] the same macro: a minute's line, and every fifth (19 px)
  hourIn: 11.0, hourOut: 14.62,                        // the hour marks and numerals, end to end
  hourW: 0.185,                                        // [R] the same macro: 15 px
  subY: -6.55,           // [R] low 6.52, wrist_047 and detail_1 0.455 of the hour marks' reach; the movement's fourth wheel stands there. front has 7.12
  subR: 5.15, subDepth: 0.17,                          // [R] low: the sunk floor of the seconds dial and how deep it lies
  subIn: 3.58, subOut: 4.4, subW: 0.08, subW3: 0.22,   // [R] low, widths off the same macro: its marks; those at 60, 15, 30 and 45 are the wide ones
  nameY: 6.61, nameCap: 0.93, nameW: 8.07,             // [R] front: NOMOS, its middle, height and width...
  townY: 5.31, townCap: 0.64, townW: 6.0,              // [R] ...and GLASHUETTE under it
  madeR: 16.58, madeCap: 0.4, madeHalf: 14.7,          // [R] front: MADE IN GERMANY, outside the track, between -14.7 and 14.7 degrees of 6
  // --- hands: height of each one's underside over the dial's face, its thickness, lengths from the pivot
  hourUp: 0.22, hourT: 0.13, minuteUp: 0.54, minuteT: 0.13, pinTop: 0.86,        // [R] low: the pin's end 0.83 up; [E] the split
  hourLen: 10.42, minuteLen: 15.92, hourWide: 0.4, minuteWide: 0.4, point: 0.55, // [R] front
  hourHub: 1.11, minuteHub: 0.86, pinR: 0.39,                                    // [R] front
  smallUp: 0.0, smallT: 0.09, smallLen: 4.4, smallTail: 1.5, smallWide: 0.25, smallHub: 0.57, smallPin: 0.2,   // [R] low
  // --- lugs, one corner (x to 3 o'clock, y to 12); mirror for the rest. Straight slabs with parallel sides
  lugIn: 9.6, lugOut: 10.9,         // [R] front: 685 and 654 px, the strap's 19 between them with 0.1 a side
  lugTip: 23.75,                    // [M] half of 47.5
  lugTop: [[15.31, 3.91], [15.87, 3.8], [16.6, 3.56], [17.69, 3.19], [18.6, 2.85], [19.51, 2.46], [20.24, 2.15], [20.97, 1.8], [21.7, 1.41], [22.42, 0.99], [23.15, 0.43], [23.52, 0.13], [23.73, -0.17]],       // [R] side: [y, z] of the top's outer edge
  lugEnd: [[23.73, -0.17], [23.75, -0.48], [23.73, -1.0], [23.59, -1.44], [23.15, -1.8], [22.6, -2.02], [22.3, -2.04], [22.06, -1.99]],                                                          // [R] side: round the tip to the underside
  lugFoot: [[14.52, 1.21], [15.14, 1.12], [15.87, 0.9], [16.78, 0.6], [17.69, 0.24], [18.78, -0.2], [20.24, -0.96], [21.33, -1.57], [22.06, -1.99]],                                                 // [R] side: its underside
  barY: 21.48, barZ: -0.21, barR: 0.75, barHole: 0.52,     // [R] side: the hole right through the lug and the bar's end in it; [E] the bar between the lugs
  // --- the crown, on its round boss
  crownZ: 1.7, crownR: 2.45, crownX0: 19.0, crownX1: 21.1, crownTeeth: 24,       // [R] side and front; [R] teeth counted on the side picture, 24 or 25
  bossR: 1.75,           // [R] back: the case swells into a round boss under the crown
  // --- the back's seam, the movement
  backR: 15.65,          // [R] back: 372.4 px at 23.8
  moveD: 23.3, moveT: 2.6,          // [M]
  moveBottom: 0.45,      // [E] its bridges' face, well up inside the case behind the glass (237's picture shows a deep wall)
};

/** The two versions the maker sells: ref. 236 with the closed steel back, ref. 237 with the glass one. */
export const MODELS = [
  { ref: '236', back: 'steel', glass: false, thick: 6.7 },        // [M]
  { ref: '237', back: 'sapphire', glass: true, thick: 6.8 },      // [M]
];

export function makeDims(model = MODELS[0]) {
  const D = { ...CASE, ...model };
  D.backZ = +(D.glassTop - D.thick).toFixed(3);                   // the back's lowest point: -0.95, or -1.05 for the glass
  D.windowR = 12.35;                                              // [R] 237's picture: the glass, at the seam's scale
  D.backGlassT = 0.8;                                             // [E]
  /** The back's outside at radius r: an upright edge 0.45 deep at the seam, then a shallow dome (236) or a flatter ring (237). */
  const low = D.glass ? D.backZ + 0.08 : D.backZ, rim = -0.47;    // [R] side: the ring stands 0.1 back from its glass
  D.backFace = (r) => (D.glass ? rim + (low - rim) * Math.min(1, Math.max(0, (15.45 - r) / (15.45 - D.windowR))) ** 0.62 : low + (rim - low) * (Math.min(r, 15.45) / 15.45) ** 2);
  D.bowlR = (z) => curve([...D.bowl].reverse().map(([r, h]) => [h, r]), z);
  D.lugTopZ = (y) => curve(D.lugTop, y);
  D.lugFootZ = (y) => curve(D.lugFoot, y);
  D.subFloor = D.dialTop - D.subDepth;
  D.hourZ = D.dialTop + D.hourUp; D.minuteZ = D.dialTop + D.minuteUp; D.smallZ = D.dialTop + D.smallUp;
  /** The crystal's outer and inner faces at radius r. */
  D.glassOut = (r) => (r > D.glassFlatR ? D.glassEdge - (r - D.glassFlatR) * 0.55 : D.glassTop - (D.glassTop - D.glassEdge) * (r / D.glassFlatR) ** 2);
  D.glassIn = () => D.glassTop - D.glassT;
  D.moveR = D.moveD / 2; D.moveTop = D.moveBottom + D.moveT;
  return D;
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims(D = makeDims()) {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (v, w, by, what) => need(Math.abs(v - w) <= by, `${what} is ${v.toFixed(2)}, not ${w}`);
  // the maker's own figures
  near(D.glassTop - D.backZ, D.thick, 0.02, 'the thickness');
  near(2 * Math.max(...D.bowl.map((p) => p[0]), ...D.bezel.map((p) => p[0])), D.caseD, 0.05, 'the case across');
  near(2 * Math.max(...D.lugEnd.map((p) => p[0])), D.lugToLug, 0.05, 'lug to lug');
  need(2 * D.lugIn - D.lugWidth >= 0.1 && 2 * D.lugIn - D.lugWidth < 0.4, 'the 19 mm strap does not fit between the lugs');
  // the stack: back, movement, dial, hands, crystal
  need(D.moveBottom - (D.backZ + D.backGlassT) >= 0.1, 'the movement touches the back');
  need(D.dialTop - D.dialT - D.moveTop >= 0, "the movement stands in the dial");
  need(D.subFloor > D.dialTop - D.dialT + 0.1, 'the seconds dial is cut through the dial');
  need(D.smallZ - D.subFloor >= 0.1, 'the small seconds hand touches its dial');
  need(D.hourUp - D.smallUp - D.smallT >= 0.1, 'the hour hand touches the small seconds hand');
  need(D.minuteUp - D.hourUp - D.hourT >= 0.1, 'the hour and minute hands have no air between them');
  need(D.minuteUp + D.minuteT < D.pinTop, 'the pin does not come through the minute hand');
  need(D.glassIn(0) - (D.dialTop + D.pinTop) >= 0.1, 'the hands touch the crystal');
  // print and hands inside each other
  need(D.hourOut < D.trackIn && D.trackIn < D.trackOut && D.trackOut < D.dialR, 'the print is out of order');
  need(D.hourLen < D.minuteLen && D.minuteLen < D.trackOut && D.minuteLen > D.trackIn, "the minute hand does not end inside the track");
  need(-D.subY + D.subR < D.trackIn && -D.subY - D.subR > D.hourHub, 'the seconds dial runs into the track or under the hubs');
  need(D.smallLen <= D.subOut + 0.05, 'the small seconds hand is longer than its marks');
  need(D.dialR < D.glassR && D.glassR < D.caseR && D.windowR < D.backR && D.backR < D.caseR, 'the radii are out of order');
  // lugs and crown
  for (let y = 15.4; y < 23; y += 0.4) need(D.lugTopZ(y) - (y > 22.06 ? -2 : D.lugFootZ(y)) > 1.6, `the lug is thin or inside out at y ${y.toFixed(1)}`);
  need(D.barZ + D.barHole < D.lugTopZ(D.barY) - 0.3 && D.barZ - D.barHole > D.lugFootZ(D.barY) + 0.3, 'the spring bar is not inside the lug');
  need(D.crownZ + D.crownR < D.bezelTop && D.crownZ - D.crownR > D.backZ - 0.1, 'the crown does not lie between crystal and back');
  need(D.barY - D.barR > D.caseR + 1, 'no room for the strap between the bar and the case');
  return bad;
}

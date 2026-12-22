// Shared dimensions of the Oris ProPilot X Kermit Edition, ref. 01 400 7778 7157-Set, in mm.
// Sources: research/watch3d/oris-propilot-x-kermit.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().
export const D = {
  // --- the head's outline ---
  caseTop: 5.2,         // [R] the shoulder under the bezel
  lugTipY: 23.5,        // [P] 47 lug to lug
  lugTipX: 12.0,        // [R] the lug's outer corner at its tip
  lugRidgeY: 22.4,      // [R] where the lug's top breaks and falls to the tip
  lugRidgeZ: 1.8,       // [R] height of that ridge
  lugLowZ: -1.4,        // [R] the lug's lowest point
  gapX: 10.0,           // [M] 20 between the lugs
  // --- bezel ---
  bezelR: 19.5,         // [M] 39.00 across the teeth
  bezelRootR: 19.05,    // [E] bottom of the slots between the teeth
  bezelRingR: 18.3,     // [R] outer edge of the brushed ring
  bezelInR: 16.75,      // [R] its inner edge
  bezelTopZ: 8.1,       // [R]
  toothTopZ: 7.3, toothLowZ: 5.5,   // [R] the toothed band
  teeth: 114,           // [R] counted over a full turn at four radii
  // --- crystal, rehaut ---
  glassR: 16.7,         // [R]
  glassTop: 8.5,        // [P] with backZ: 11.8 over all
  glassIn: 7.0,         // [E] underside of the crystal at the middle
  rehautR: 16.4, rehautFootR: 15.0,   // [R]
  // --- dial (radii from picture A, about the print's own centre) ---
  dialZ: 4.6, dialThick: 0.35,        // [E] thin enough for the date disc to turn between it and the movement
  dialR: 15.3,          // [E] runs under the rehaut
  barIn: 8.77, barOut: 13.12, barW: 0.42,       // [R] the long hour bars, full width
  blockIn: 13.4, blockOut: 14.67, blockW: 0.3, // [R] the lume blocks outside them
  tickIn: 13.43, tickOut: 14.62, tickW: 0.11, tickShort: 13.87,   // [R] short: where the two beside SWISS and MADE end
  twelveX: 0.36,        // [R] each of the two bars at 12 stands this far from the middle
  sixIn: 8.8, sixOut: 10.57,          // [R] the short bar at 6
  sixDotIn: 14.44, sixDotOut: 14.71,  // [R]
  dateY: -12.52, dateW: 2.35, dateH: 3.05, dateFrame: 0.21,   // [R] the window, and the bevel round it
  logoY: 5.82, logoW: 5.15, logoCap: 1.35,       // [R] ORIS
  line1Y: -5.86, line2Y: -6.85, lineCap: 0.59,     // [R] PROPILOT X, 5 DAYS
  // --- hands (lengths from the axis) ---
  handT: 0.2,           // [E]
  hourZ: 5.05, minuteZ: 5.4, secondZ: 5.75,     // [E] undersides
  hourLen: 8.7, minuteLen: 13.5, secondLen: 13.9, secondTail: 3.1,   // [R]
  hourW: 1.7, minuteW: 1.56,           // [R] greatest widths
  capTop: 6.1,          // [E]
  // --- crown ---
  crownZ: 2.4,          // [R] height of its axis
  crownR: 3.6, crownX0: 19.6, crownX1: 22.6,    // [R]
  guardX: 20.6,         // [R] how far the crown guards reach
  // --- back ---
  backRingZ: -1.5,      // [R] underside of the toothed ring
  backZ: -3.3,          // [R] the lowest point
  backR: 18.6,          // [E] the toothed ring of the back
  windowR: 13.9,        // [R] clear opening of the back glass (straightened back picture, 40 px/mm)
  backRingR: 17.4,      // [R] outer edge of the engraved ring, inside the teeth
  notches: 6,           // [R]
  movementR: 15.0,      // [M] 30.00 across
  movementLow: -2.3, movementTop: 4.15,         // [E] its place in the case
};

/** Height of the lug's top at distance y from the middle: level under the bezel, then a straight fall, then the tip. */
export function lugTopZ(y) {
  const a = Math.abs(y), from = 14;
  if (a <= from) return D.caseTop;
  if (a <= D.lugRidgeY) return D.caseTop + (D.lugRidgeZ - D.caseTop) * (a - from) / (D.lugRidgeY - from);
  return D.lugRidgeZ + (D.lugLowZ - D.lugRidgeZ) * (a - D.lugRidgeY) / (D.lugTipY - D.lugRidgeY);
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims(d = D) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(d.glassTop - d.backZ - 11.8) < 0.05, `thickness is ${(d.glassTop - d.backZ).toFixed(2)}, not 11.8`);
  need(Math.abs(2 * d.bezelR - 39) < 0.05, `the bezel is ${(2 * d.bezelR).toFixed(2)} across, not 39`);
  need(Math.abs(2 * d.lugTipY - 47) < 0.05, `lug to lug is ${(2 * d.lugTipY).toFixed(2)}, not 47`);
  need(Math.abs(2 * d.gapX - 20) < 0.05, 'the lugs are not 20 apart');
  need(Math.abs(2 * d.movementR - 30) < 0.05, 'the movement is not 30 across');
  need(d.rehautFootR < d.rehautR && d.rehautR < d.glassR && d.glassR < d.bezelInR && d.bezelInR < d.bezelRingR && d.bezelRingR < d.bezelRootR && d.bezelRootR < d.bezelR, 'bezel radii are out of order');
  need(d.caseTop < d.toothLowZ && d.toothLowZ < d.toothTopZ && d.toothTopZ < d.bezelTopZ && d.bezelTopZ < d.glassTop, 'bezel heights are out of order');
  need(d.dialR > d.rehautFootR + 0.2, 'the dial does not run under the rehaut');
  need(d.barOut < d.blockIn && d.blockOut < d.rehautFootR && d.sixDotOut < d.rehautFootR, 'the dial print runs under the rehaut');
  need(-d.dateY - d.dateH / 2 - d.dateFrame > d.sixOut && -d.dateY + d.dateH / 2 + d.dateFrame < d.sixDotIn, 'the date window touches the marks at 6');
  need(d.movementTop <= d.dialZ - d.dialThick + 0.001, 'the movement stands into the dial');
  need(d.hourZ - d.dialZ >= 0.2, 'the hour hand is too near the dial');
  need(d.minuteZ - d.hourZ - d.handT >= 0.1 && d.secondZ - d.minuteZ - d.handT >= 0.1, 'less than 0.1 between two hands');
  need(d.capTop >= d.secondZ + d.handT && d.glassIn - d.capTop >= 0.2, 'less than 0.2 under the crystal');
  need(d.secondLen < d.rehautFootR && d.minuteLen < d.blockOut && d.hourLen <= d.barIn + 0.05, 'a hand is too long');
  need(d.crownX0 > d.bezelR && d.guardX < d.crownX1 && d.crownZ + d.crownR < d.bezelTopZ && d.crownZ - d.crownR > d.backZ, 'the crown is out of place');
  need(d.backZ < d.movementLow && d.windowR < d.movementR && d.movementR < d.backRingR && d.backRingR < d.backR, 'the back is out of order');
  need(d.crownZ > d.movementLow && d.crownZ < d.movementTop, 'the stem misses the movement');
  return bad;
}

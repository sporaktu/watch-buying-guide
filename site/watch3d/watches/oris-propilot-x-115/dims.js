// Shared dimensions of the Oris Big Crown ProPilot X Calibre 115, ref. 01 115 7759 7153-Set7 22 01TLC, in mm.
// Sources: research/watch3d/oris-propilot-x-115.md. [M] maker, [P] press, [R] read off pictures, [E] estimate.
// [R3]: a point found in space from three or four pictures at once, good to about 0.2.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lowest point of the lugs' tips.
// No three.js here: node loads this file to run checkDims().
export const D = {
  // --- the stack, front to back ---
  glassTop: 10.8,       // [M] with backZ: 12.5 over all [P]
  dialZ: 7.7,           // [R3] the dial's face. Everything in front of it and behind it was measured from here
  dialThick: 0.45,      // [E]
  moveTop: 7.24,        // [R3] highest part of the calibre under the dial: power reserve bridge and pointed bridge
  bridgeZ: 0.2,         // [R3] the bridges' face, seen from the back. z falls toward the wearer's wrist
  backZ: -1.7,          // [P] the lowest point: the back glass and the ring round it
  // --- bezel, crystal, flange ---
  bezelR: 22.0,         // [M] 44 across: the bezel's lower, widest edge
  bezelLowZ: 7.0,       // [R3]
  fluteLowR: 21.9, fluteLowZ: 7.45, // [R3] lower edge of the fluted cone
  fluteR: 20.5, fluteZ: 9.2,        // [R3] upper edge of the fluted cone, just under the smooth face
  flutes: 120,          // [R] counted by period on three pictures
  fluteLean: 2.5,       // [R] degrees they turn, anticlockwise seen from the front, from the cone's top to its foot
  faceOutR: 20.48, faceOutZ: 9.26,  // [R3] outer edge of the smooth brushed face
  faceBreakR: 20.16, faceBreakZ: 9.68,  // [R3] a break in it: a narrow steep rim outside, the wide face inside
  faceInR: 18.97, faceInZ: 9.84,    // [R3] its inner edge
  glassR: 18.92, glassEdgeZ: 9.84,  // [R3] the crystal is domed on both sides [M]
  glassInEdge: 9.3, glassInTop: 9.6,            // [E] its underside at the edge and in the middle
  flangeTopR: 18.8, flangeTopZ: 9.1,            // [R3] the sloped ring between crystal and dial
  flangeBreakR: 17.25, flangeBreakZ: 8.2,       // [R3] outside this it is cut by slots, inside it is plain and steeper
  flangeLowR: 16.68, flangeLowZ: 7.74,          // [R3]
  flangeRibs: 60,       // [R] slots: their inner ends stand at the minutes, their outer ends 1.8 degrees clockwise of them
  // --- dial ---
  dialR: 17.0,          // [E] the plate runs under the flange
  tickR: 15.65,         // [R] middle of the minute strokes; the scale of every front measurement
  secX: -6.07, secY: -5.51,         // [R3] small seconds, at half past seven [M]
  secRingIn: 2.98, secRingOut: 4.53,  // [R] its ring
  pwrX: 7.51, pwrY: 0.02,          // [R3] power reserve, at 3 [M]
  // --- hands: lengths from their own axes, and heights of their undersides and tops ---
  secHand: 3.88, secHandZ: 7.92, secHandTop: 8.05,     // [R], [R3]
  pwrHand: 6.22, pwrHandZ: 7.92, pwrHandTop: 8.05,     // [R], [R3]
  smallHubTop: 8.13,    // [R3] tops of the two small hands' hubs
  hourLen: 10.25, hourZ: 8.24, hourTop: 8.42,         // [R], [E]
  minuteLen: 15.78, minuteZ: 8.53, minuteTop: 8.7,    // [R], [E]
  capTop: 8.85,         // [R3] the polished cap over the hands' axis
  // --- mid-case, lugs, end link: corners in the +x, +y quarter; the other three are mirrored ---
  lugGap: 11.05,        // [M] 22 between the lugs, and a hairline
  lugCreaseIn: [11.05, 24.3, 3.85],   // [R3] where the lug's long upper facet turns down to its tip facet, at the gap
  lugCreaseOut: [13.65, 23.75, 2.8],  // [R3] the same crease at the outer side
  lugTipIn: [11.05, 25.8, 0.02],      // [R3] the tip's lowest corners
  lugTipOut: [13.4, 25.1, 0],         // [R3]
  endHalf: 10.9,        // [R3] half the end link's width
  endTop: [6.9, 21.95, 6.7],          // [R3] the wide middle facet's edge under the bezel
  endCrease: [6.95, 25.4, 4.55],      // [R3] the crease across the end link, at the edge of the middle facet
  endCreaseSide: [10.9, 24.5, 3.6],   // [R3] and at the end link's side
  endLow: [7.1, 27.9, -1.0],          // [R3] its lower edge, at the edge of the middle facet
  endLowSide: [10.9, 26.5, -0.6],     // [R3] and at the side
  // --- crown ---
  crownZ: 3.8,          // [R3] height of its axis
  crownR: 3.87, crownX0: 22.5, crownX1: 24.85,        // [R3] the fluted barrel
  crownFaceX: 26.1, crownFaceR: 2.9,  // [R3] the fluted chamfer runs in to a flat face with ORIS on it
  // --- back ---
  windowR: 16.7,        // [R] clear opening
  backRimR: 17.0, backRimZ: -1.6,     // [R3] inner edge of the brushed ring, beside the glass
  backRidgeR: 18.3,     // [R] a ridge: inside it the ring is nearly level, outside it a cone carries the engraving
  backFluteR0: 20.5, backFluteZ0: 0.0,                // [R3] where the cone ends and the ring's own flutes begin
  backFluteR1: 21.7,    // [R]
  backNotches: 6,       // [R] key slots
  // --- calibre 115 ---
  moveR: 17.0,          // [M] 34 across
};

/**
 * Landmarks of the calibre, mm, x as seen from the FRONT, z in the watch's own height. [R3], good to 0.15 across and 0.3 in height.
 * front: solved on five pictures; back: solved on four. A part that shows on both sides has one entry.
 */
export const AT = {
  barrel: [-0.92, 6.02],          // the barrel's axis: ruby in front (its face at z 5.8), ratchet wheel's core behind (z 0.2)
  balance: [-1.02, -11.82],       // the balance staff: shock setting in front at z 5.68, behind at z 1.3
  frontRubySix: [-1.6, -5.93, 6.56],
  pwrScrewUp: [5.81, 2.95, 7.24], pwrScrewLow: [7.94, -3.03, 7.32],
  pointPin: [-4.8, 1.42, 7.23], pin9: [-8.71, -0.85, 5.88],
  springPost: [7.87, -11.15, 5.62],
  coverHole: [3.23, -2.14, 7.24],
  balanceHoleL: [-2.69, -12.9, 6.49], balanceHoleR: [1.0, -11.71, 6.49],
};
/** The same from behind: x as seen from the BACK (12 o'clock up, so the crown is on the left), height over the bridges' face. */
export const BACK_AT = {
  screws: [[14.77, 2.28], [13.37, -6.88], [9.54, -12.19], [-6.71, -13.57], [-15.22, 1.37], [-9.41, 11.82]],   // six large slotted ones
  lowScrew: [9.75, -5.01, -1.67],                                    // on the lower bridge, sunk
  rubies: [[-10.77, 2.8], [-6.19, -3.44], [-9.38, -5.3], [-12.56, -6.66], [-9.51, -9.38], [-5.36, -9.61], [-4.05, -8.13]],
  lowRuby: [6.18, -5.59, -2.11],
  crownWheel: [-10.17, 7.93],
};

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, d = D;
  need(Math.abs(d.glassTop - d.backZ - 12.5) < 0.05, `thickness is ${(d.glassTop - d.backZ).toFixed(2)}, not 12.5`);
  need(Math.abs(2 * d.bezelR - 44) < 0.05, 'the watch is not 44 across');
  need(Math.abs(2 * d.moveR - 34) < 0.05, 'the calibre is not 34 across');
  need(Math.abs(2 * d.lugTipIn[1] - 51.6) < 0.1, `lug to lug is ${(2 * d.lugTipIn[1]).toFixed(1)}, not 51.6`);
  need(d.lugGap >= 11 && d.lugGap < 11.2 && d.endHalf < d.lugGap - 0.05 && d.endHalf > d.lugGap - 0.3, 'the end link does not fill the 22 between the lugs');
  need(d.bezelLowZ < d.fluteZ && d.fluteZ < d.faceOutZ && d.faceOutZ < d.faceBreakZ && d.faceBreakZ < d.faceInZ && d.faceInZ <= d.glassEdgeZ && d.glassEdgeZ < d.glassTop, 'bezel heights are out of order');
  need(d.faceInR < d.faceBreakR && d.faceBreakR < d.faceOutR && d.faceOutR < d.fluteR && d.fluteR < d.fluteLowR && d.fluteLowR < d.bezelR && d.glassR < d.faceInR, 'bezel radii are out of order');
  need(d.flangeLowR < d.flangeTopR && d.flangeTopR < d.glassR && d.dialR > d.flangeLowR + 0.2, 'the flange does not close the gap between dial and crystal');
  need(d.flangeTopZ < d.glassInEdge && d.flangeLowZ > d.dialZ, 'the flange cuts the crystal or the dial');
  need(d.moveTop <= d.dialZ - d.dialThick + 1e-9, 'the calibre stands into the dial');
  need(d.secHandZ - d.dialZ >= 0.1 && d.pwrHandZ - d.dialZ >= 0.1, 'a small hand touches the dial');
  need(d.hourZ - d.smallHubTop >= 0.1, 'the hour hand touches the small hands');
  need(d.minuteZ - d.hourTop >= 0.1, 'less than 0.1 between hour and minute hands');
  need(d.capTop > d.minuteTop && d.glassInTop - d.capTop >= 0.2, 'the cap is under the minute hand or touches the crystal');
  need(d.minuteLen < d.flangeLowR - 0.5, 'the minute hand reaches the flange');
  need(Math.hypot(d.secX, d.secY) + d.secRingOut < d.tickR - 0.5, 'the small seconds runs into the minute strokes');
  need(d.crownX0 > d.bezelR && d.crownZ + d.crownR > d.bezelLowZ && d.crownZ - d.crownR < 0.2, 'the crown is not beside the case as pictured');
  need(d.crownX0 < d.crownX1 && d.crownX1 < d.crownFaceX && d.crownFaceR < d.crownR, 'the crown is out of order');
  need(d.windowR < d.backRimR && d.backRimR < d.backRidgeR && d.backRidgeR < d.backFluteR0 && d.backFluteR0 < d.backFluteR1 && d.backFluteR1 < d.bezelR, 'the back is out of order');
  need(d.windowR < d.moveR && d.bridgeZ - d.backRimZ > 0.5, 'the back window shows past the calibre or cuts it');
  need(d.crownZ > d.bridgeZ + 1 && d.crownZ < d.moveTop - 1, 'the stem misses the calibre');
  need(d.lugTipIn[1] > d.lugCreaseIn[1] && d.lugCreaseIn[2] > d.lugTipIn[2] + 2 && d.lugCreaseOut[2] < d.lugCreaseIn[2], 'the lug tips are out of order');
  need(d.endLow[1] > d.lugTipIn[1] && d.endLow[2] < d.lugTipIn[2], 'the end link does not reach past the lugs');
  for (const [x, y] of BACK_AT.screws.concat(BACK_AT.rubies)) need(Math.hypot(x, y) < d.moveR - 0.6, `a screw or ruby at ${x}, ${y} is off the calibre`);
  return bad;
}

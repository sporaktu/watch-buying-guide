// Shared dimensions of the Royal Oak "Jumbo" Extra-Thin (calibre 7121, 39 mm), mm. Sources, scales and how each figure
// was read: research/watch3d/royal-oak-jumbo.md. The steel and the yellow gold watch are the same size and share this file.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X. z = 0 is the lower edge of the case back's upright band; the
// case's own flat underside is at caseUnder. 39 across the bezel, 8.1 from the back's face to the top of the crystal.
// No three.js here: node loads this file to run checkDims().
export const DEG = Math.PI / 180;

export const D = {
  // --- mid-case and lugs (case.js) ---
  caseTop: 4.45,      // [R] flat top of the case, where the gasket sits
  caseUnder: 0.5,     // [R] flat underside, bead-blasted, round the case back
  caseX: 19.3,        // [R] the flank at 3 and 9 o'clock, a hair inside the bezel
  cornerX: 18.5,      // [R] the flank's upright edge, under the bezel's corner...
  cornerY: 7.75,      // [R] ...at this |y|: the middle facet runs between the two
  bendY: 19.75,       // [R] the top folds down here, in one straight line across the case
  bendX: 14.35,       // [R] the flank's |x| at the fold
  lugAngle: 40.6 * DEG, // [R] slope of the lug faces
  lugEndY: 24.35,     // [R] upper edge of the lug's end...
  lugEndZ: 0.51,      // [R] ...and its height
  lugEndX: 13.1,      // [R] the flank's |x| there: the case is 26.2 wide where the bracelet starts
  lugHeelY: 22.95,    // [R] lower edge of the lug's end...
  lugHeelZ: -1.9,     // [R] ...and its height: the lug is 2.75 thick
  underBendY: 19.9,   // [R] the underside folds down here
  chamferStartY: 8.5, // [R] the polished bevel along the top edge of the flank grows from nothing here...
  chamferBend: 0.78,  // [R] ...to this width (seen from the front) at the fold...
  chamferEnd: 0.9,    // [R] ...and this at the lug's end
  chamferDrop: 0.6,   // [R] height of that bevel over its width
  lugScrewY: 22.0, lugScrewZ: 0.7, lugScrewR: 0.75, // [R] slotted screw head in the flank, one at each lug end
  // --- crown (case.js) ---
  crownZ: 2.6,        // [R] its axis
  crownFlats: 4.65,   // [R] across the flats: the hexagon stands on a flat, points to 12 and 6
  crownR: 2.57,       // [R] the turned circle that trims the hexagon's points
  crownX0: 19.75,     // [R] inner end of its body
  crownX1: 22.55,     // [R] its flat outer face
  crownBossR: 1.6,    // [R] the round boss that carries the engraved AP...
  crownBossX: 22.95,  // [R] ...and its end
  // --- bezel, gasket, crystal (bezel.js) ---
  gasketZ0: 4.45, gasketZ1: 4.95, // [R] the black gasket showing as a line all round, between case and bezel
  gasketIn: 0.35,     // [R] how far it stands back from the bezel's edge
  bezelZ0: 4.95,      // [R] underside of the bezel
  bezelBandZ: 5.67,   // [R] top of its upright band; the bevel starts here
  bezelTop: 7.0,      // [R] the flat brushed face
  bezelCorner: 20.2,  // [R] outer octagon, from the axis to a corner (corners at 22.5 deg and every 45 from there)...
  bezelMid: 19.5,     // [M] ...and to the middle of a side: 39.0 across. The sides are shallow arcs
  faceCorner: 18.85,  // [R] the same two for the face's edge, inside the polished bevel
  faceMid: 18.0,      // [R]
  bezelOpenR: 15.2,   // [R] the round opening
  screwR: 17.25,      // [R] radius the eight screws stand on, at the octagon's corners
  screwFlats: 1.85,   // [R] hexagonal heads, a corner pointing outwards
  screwSlot: 0.27,    // [R] width of the slot, square to the radius ("aligned")
  screwTop: 7.03,     // [R] a hair above the face
  glassR: 15.08,      // [R]
  glassTop: 7.2,      // [M] with backZ: 8.1 over all; a flat crystal 0.2 proud
  glassUnder: 5.75,   // [E] 1.45 thick
  glassChamfer: 0.33, // [R] the bright ring at its edge
  // --- dial (dial.js) ---
  dialZ: 4.05,        // [E] top of the raised squares
  grooveZ: 3.93,      // [E] floor of the grooves between them
  dialUnder: 3.65,    // [E]
  dialR: 14.05,       // [R] where the dial ends and the inner ring starts
  rehautR: 14.55,     // [R] top of the inner ring...
  rehautZ: 5.6,       // [E] ...and its height
  tilePitch: 0.93,    // [R] of the squares, both ways; a groove runs through the dial's centre both ways
  tileTop: 0.52,      // [R] flat top of a square
  tileFoot: 0.68,     // [R] its foot
  tickR0: 12.2, tickR1: 12.87, tickW: 0.12, // [R] printed minute marks, none at the hours
  markerR0: 8.25, markerR1: 12.95, markerW: 0.72, // [R] applied batons
  marker12W: 0.66, marker12Gap: 0.16, // [R] the pair at 12
  markerTop: 4.5,     // [E]
  dateX0: 9.58, dateX1: 13.0, dateH: 1.47,  // [R] outer edge of the window's sloped frame: x, x, half its height
  dateInX0: 10.05, dateInX1: 12.65, dateInH: 1.1, // [R] its opening
  dateZ: 3.6,         // [E] the date disc's face
  nameBase: 4.44, nameW: 9.5,                     // [R] AUDEMARS PIGUET: baseline and width; the tall A and P come out 1.22 high (1.25 on the photograph)
  autoBase: 3.49, autoCap: 0.58, autoW: 4.76,     // [R] AUTOMATIC
  logoTop: -3.88, logoBase: -6.36,                // [R] the applied AP, 2.8 wide
  swissR: 11.65, swissCap: 0.46, swissDeg: 8.1,   // [R] SWISS and MADE, set on the circle either side of the 6 o'clock baton
  // --- hands (hands.js): undersides and tops, in the order they are stacked ---
  hourZ0: 4.62, hourZ1: 4.84,
  minuteZ0: 4.96, minuteZ1: 5.18,
  capZ: 5.42,         // [E] top of the centre cap, 0.33 under the crystal
  hubR: 0.78,         // [R]
  handStart: 1.25,    // [R] the wide part of both hands starts here
  hourLen: 7.9, hourW: 0.84,     // [R]
  minuteLen: 12.3, minuteW: 0.64, // [R]
  // --- case back (back.js) ---
  backZ: -0.9,        // [M] with glassTop: the ring's flat face
  backBandZ: 0.0,     // [R] the ring's upright band runs from the case down to here; the polished bevel from here to backZ
  backCorner: 19.95, backMid: 19.1,         // [R] its outer octagon
  backFaceCorner: 18.7, backFaceMid: 18.0,  // [R] edge of its flat face
  backOpenR: 13.9,    // [R] the glass's opening
  backScrewR: 1.18,   // [R] round slotted heads, on screwR
  backGlassZ0: -0.82, backGlassZ1: 0.05,    // [E]
  backTextR: 15.8,    // [R] middle of "Royal Oak", 9.0 wide in a straight line at 12; the serial number stands at 6
  // --- calibre 7121 (movement.js) ---
  moveR: 14.8,        // [M] 29.6 across
  moveZ0: 0.35,       // [E] the rotor's face, 0.3 inside the glass...
  moveZ1: 3.55,       // [M] ...and the dial side: 3.2 thick
};

const L45 = Math.PI / 4;

/** The lug-top line: height of the case's top at |y|: flat, then straight down at lugAngle. */
export function lugTop(y) {
  return D.caseTop - Math.max(0, Math.abs(y) - D.bendY) * Math.tan(D.lugAngle);
}
/** Its underside: flat, then down to the heel. */
export function lugUnder(y) {
  const s = (D.lugHeelZ - D.caseUnder) / (D.lugHeelY - D.underBendY);
  return D.caseUnder + Math.max(0, Math.abs(y) - D.underBendY) * s;
}
/**
 * Outer edge of the case seen from the front, as a positive x at y. The middle facet is a shallow arc like the bezel's
 * side; an upright edge at cornerY; then a slightly hollow sweep to the fold and straight on down the lug.
 */
export function flankX(y) {
  const a = Math.abs(y);
  if (a <= D.cornerY) {
    const sag = D.caseX - D.cornerX, R = (D.cornerY ** 2 + sag ** 2) / (2 * sag);
    return D.caseX - R + Math.sqrt(R * R - a * a);
  }
  const end = (D.lugEndX - D.bendX) / (D.lugEndY - D.bendY);          // slope at and below the fold
  if (a >= D.bendY) return D.bendX + end * (a - D.bendY);
  const n = D.bendY - D.cornerY, start = 2 * (D.bendX - D.cornerX) / n - end; // slope at the edge, so that both ends meet
  const t = a - D.cornerY;
  return D.cornerX + start * t + (end - start) * t * t / (2 * n);
}
/** Width, seen from the front, of the polished bevel along the case's top edge at y. */
export function chamferW(y) {
  const a = Math.abs(y);
  if (a <= D.chamferStartY) return 0;
  if (a >= D.bendY) return D.chamferBend + (D.chamferEnd - D.chamferBend) * Math.min(1, (a - D.bendY) / (D.lugEndY - D.bendY));
  const t = (a - D.chamferStartY) / (D.bendY - D.chamferStartY);
  return D.chamferBend * t ** 1.15;
}
/**
 * The octagon with shallow curved sides that the bezel, its gasket and the case back share: `corner` from the axis to a
 * corner, `mid` to the middle of a side. Anticlockwise [x, y] points, `steps` to a side, starting at the corner at
 * 22.5 degrees; point k * steps is a corner. The side after corner k faces 45 + 45 k degrees.
 */
export function octagon(corner, mid, steps = 12) {
  const half = corner * Math.sin(L45 / 2), foot = corner * Math.cos(L45 / 2), sag = mid - foot, out = [];
  const R = (half * half + sag * sag) / (2 * sag), a = Math.asin(half / R);
  for (let k = 0; k < 8; k++) {
    const face = L45 + k * L45, c = Math.cos(face), s = Math.sin(face);
    for (let i = 0; i < steps; i++) {
      const t = -a + 2 * a * i / steps, u = mid - R + R * Math.cos(t), v = R * Math.sin(t);
      out.push([u * c - v * s, u * s + v * c]);
    }
  }
  return out;
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, e) => Math.abs(a - b) <= e;
  need(near(2 * D.bezelMid, 39, 0.05), `the bezel is ${(2 * D.bezelMid).toFixed(2)} across, not 39`);
  need(near(D.glassTop - D.backZ, 8.1, 0.02), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 8.1`);
  need(near(D.moveZ1 - D.moveZ0, 3.2, 0.02), 'the movement is not 3.2 thick');
  need(near(2 * D.moveR, 29.6, 0.02), 'the movement is not 29.6 across');
  need(near(lugTop(D.lugEndY), D.lugEndZ, 0.03), `the lug's end is at ${lugTop(D.lugEndY).toFixed(2)}, not ${D.lugEndZ}`);
  need(near(lugUnder(D.lugHeelY), D.lugHeelZ, 0.01), 'the lug heel is off the underside line');
  need(near(flankX(D.cornerY + 1e-6), D.cornerX, 1e-3) && near(flankX(D.bendY - 1e-6), D.bendX, 1e-3) && near(flankX(D.lugEndY), D.lugEndX, 1e-6), 'the flank does not join up');
  const cx = D.bezelCorner * Math.cos(22.5 * DEG), cy = D.bezelCorner * Math.sin(22.5 * DEG);
  need(near(cy, D.cornerY, 0.05) && cx - D.cornerX > 0 && cx - D.cornerX < 0.3, 'the case edge is not under the bezel corner');
  need(D.bezelMid > D.caseX && D.backMid < D.caseX, 'bezel, case and back are out of order at 3 o\'clock');
  const z = [D.backZ, D.backBandZ, D.caseUnder, D.caseTop, D.gasketZ1, D.bezelBandZ, D.bezelTop, D.glassTop];
  for (let i = 1; i < z.length; i++) need(z[i] > z[i - 1], 'the case heights are out of order');
  need(D.gasketZ0 === D.caseTop && D.gasketZ1 === D.bezelZ0, 'the gasket does not fill the gap under the bezel');
  need(D.faceCorner < D.bezelCorner && D.faceMid < D.bezelMid && D.bezelOpenR < D.faceMid && D.glassR < D.bezelOpenR, 'the bezel radii are out of order');
  need(D.screwR - D.screwFlats / 2 > D.bezelOpenR && D.screwR + D.screwFlats / Math.sqrt(3) < D.faceCorner - 0.2, 'a bezel screw leaves the face');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR && D.rehautZ < D.glassUnder, 'dial, inner ring and crystal are out of order');
  need(D.markerR1 < D.dialR && D.tickR1 < D.dialR && D.dateX1 < D.dialR, 'something printed or applied leaves the dial');
  need(D.dialUnder - D.moveZ1 >= 0.05 && D.moveZ0 - D.backGlassZ1 >= 0.2, 'the movement touches the dial or the back glass');
  need(D.markerTop <= D.hourZ0 - 0.1 && D.minuteZ0 - D.hourZ1 >= 0.1 && D.capZ > D.minuteZ1, 'the hands are under 0.1 apart');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 between the hands and the crystal');
  need(D.minuteLen < D.dialR - 1 && D.hourLen < D.markerR0, 'a hand is too long');
  need(D.crownZ + D.crownFlats / 2 <= D.bezelZ0 + 0.01 && D.crownZ - D.crownFlats / 2 > 0, 'the crown is taller than the case');
  need(D.crownX0 > D.bezelMid && D.crownBossX > D.crownX1, 'the crown starts inside the bezel');
  need(D.backOpenR < D.screwR - D.backScrewR && D.screwR + D.backScrewR < D.backFaceCorner, 'a case-back screw leaves the ring');
  return bad;
}

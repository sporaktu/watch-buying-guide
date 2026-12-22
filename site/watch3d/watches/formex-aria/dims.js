// Shared dimensions of the Formex Aria Manufacture Chronometer, Ardesia Grey, ref. 0513.1.5133.100, in mm.
// Sources: research/watch3d/formex-aria.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the brushed flank at 3 and 9.
// No three.js here: node loads this file to run checkDims().
export const D = {
  // --- the head's outline ---
  caseR: 20.0,          // [M] 40 across; bezel and mid-case reach it together at 3 and 9
  lugTipY: 22.725,      // [M] 45.45 lug to lug
  caseTop: 3.1,         // [R] the shoulder the bezel sits on (side-on picture, 28.9 px/mm)
  lugTopZ: -0.2,        // [R] the lug's top at its tip, at the edge of the brushed top
  lugCrown: 0.4,        // [R] the brushed top stands this much higher on the centre line there
  lugLowZ: -2.3,        // [R] the lug's lowest point
  lugLowY: 20.7,        // [R] and where it is: the lug's end face leans in under the tip at 45 degrees
  flankLowY: 14.0,      // [R] the flank's lower edge is level to here, then falls straight to the tip
  chamferDrop: 0.54,    // [R] height of the polished chamfer between top and flank
  chamferW0: 0.35, chamferW1: 1.2,   // [R] its width seen from above, at 3 and 9 and from 13 mm up to the tip
  underH: 0.83,         // [R] height of the polished bevel under the flank at 3 and 9; none left at the lug's tip
  underIn: 0.6,         // [R] and how far it goes in
  recessX: 9.85,        // [R] half the gap between the lugs behind, where the bracelet's end tab lies
  skin: 0.9,            // [E] thickness of the case's top above that recess
  // --- bezel and crystal ---
  bezelZ0: 3.2,         // [R] underside of the bezel; the thin dark line to the case is 0.1
  bezelBandZ: 3.91,     // [R] top of the brushed upright band
  bezelTopZ: 4.88,      // [R]
  bezelTopR: 18.85,     // [R] outer edge of the brushed top; the polished slope runs from here to caseR
  bezelInR: 17.35,      // [R] inner edge of the brushed top
  glassR: 17.33,        // [R] the crystal, with a polished bevel in to glassFlatR
  glassFlatR: 16.9,     // [R]
  glassTop: 5.1,        // [M] with backZ: 6.9 over all
  glassIn: 4.05,        // [E] underside of the crystal
  dialOpenR: 16.35,     // [R] the dial's visible edge, foot of the rehaut; the rehaut leans out to glassFlatR
  // --- dial: lengths from the maker's square-on picture, where the dial's edge stands at 16.32 (Worn & Wound 03 made them 1.5% larger) ---
  dialZ: 2.5,           // [E] the dial's face
  dialThick: 0.4,       // [E]
  dialR: 16.6,          // [E] runs a little under the rehaut
  markerIn: 11.72, markerOut: 15.76, markerW: 0.915, markerNeckW: 0.56,   // [R] radii of its ends; half widths, head and neck
  markerNeck0: 12.87, markerNeck1: 13.12,    // [R] the slanted shoulders between neck and head
  markerTop: 2.95,      // [E]
  lumeIn: 11.98, lumeOut: 15.16, lumeW: 0.3,   // [R] the lume bar in it, half width
  tickIn: 14.3, tickOut: 15.38, tickW: 0.11,    // [R] printed minute ticks
  logoY: 8.0,          // [R] centre of the applied logo
  subY: -6.5, subR: 4.55, subFloor: 2.28,       // [R], [R], [E] small seconds: centre, radius of the sunk disc, its floor
  subTickIn: 3.2, subTickOut: 4.2,              // [R]
  // --- hands (lengths from their own axis) ---
  subHandZ: 2.72, subHand: 4.2,                 // [E], [R]
  hourZ: 3.12, handT: 0.2, hourLen: 11.6,      // [E], [E], [R]
  minuteZ: 3.47, minuteLen: 14.5,               // [E], [R]
  capTop: 3.82,         // [E] the polished pin on the hands' axis
  // --- crown ---
  crownZ: 0.7,          // [R] height of its axis, the movement's own
  crownR: 2.55, crownX0: 20.35, crownX1: 22.6,  // [R]
  stemR: 1.5,           // [R] the neck between case and crown
  // --- back ---
  backZ: -1.8,          // [R] the lowest point: the ring round the back glass, and the glass
  backPlateZ: -1.0,     // [R] the cushion plate's face at its edge, where the screws sit
  backX: 19.3, backY: 18.9, backCorner: 15.1,   // [R] the cushion's half axes, and x = y at its corner
  screwXY: 13.8,        // [R] four slotted screws stand on this square
  screwR: 1.05,         // [R]
  windowR: 15.65,       // [R] clear opening of the back glass; its polished rim runs out to backGlassR
  backGlassR: 16.4,     // [R]
  backGlassT: 0.75,     // [E]
  movementR: 15.0,      // [M] 30 across
  movementLow: -0.85, movementTop: 2.05,        // [M] 2.9 high; the place is [E]
};

/** Half the case's width at height y up the head (outline of the flank). [R], square-on picture: round, then straight. */
export function caseHalf(y) {
  const a = Math.abs(y);
  return a < 8 ? D.caseR - 0.0203 * a * a : D.caseR - 0.0203 * 64 - 0.3248 * (a - 8);
}
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Width of the polished chamfer beside the brushed top at height y. */
export const chamferW = (y) => D.chamferW0 + (D.chamferW1 - D.chamferW0) * smooth(9, 14.5, Math.abs(y));
/** Half the width of the brushed top at height y: the outline less the chamfer. */
export const topHalf = (y) => caseHalf(y) - chamferW(y);
/** The crease across the top at x: inside it the shoulder is level, outside it falls to the lugs. */
export const creaseY = (x) => 20.05 - 0.0212 * x * x;
/** Height of the brushed top's end at the lug tip. */
export const tipTop = (x) => D.lugTopZ + D.lugCrown * Math.max(0, 1 - (x / 12.75) ** 2);
/** Height of the case's top at (x, y): level inside the crease, a ruled fall from crease to tip outside it. */
export function caseTopZ(x, y) {
  const a = Math.abs(y), c = creaseY(x);
  if (a <= c) return D.caseTop;
  return D.caseTop + (tipTop(x) - D.caseTop) * (a - c) / (D.lugTipY - c);
}
/** Height of the flank's lower edge at y. */
export function flankLow(y) {
  const a = Math.abs(y);
  return a <= D.flankLowY ? 0 : D.lugLowZ * (a - D.flankLowY) / (D.lugLowY - D.flankLowY);
}
/**
 * The notch in the end of the case and of every link, mm. hw is half the piece's width at that end. Its mouth reaches
 * `mouth` each side of the middle at the very end, its floor `floor`, `depth` further in. The polished bevel round it is
 * `bevel` wide seen from above and falls `drop`; `round` is the radius of its corners. depth is measured along the piece:
 * a link's is 2.05 [R]; the case's is given along y, 1.35 [R], because its top falls away steeply there.
 */
export function notch(hw, depth = 1.35) { return { mouth: hw - 3.1, floor: hw - 5.45, depth, bevel: 0.8, drop: 0.8, round: 0.55 }; }

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, d = D;
  need(Math.abs(d.glassTop - d.backZ - 6.9) < 0.05, `thickness is ${(d.glassTop - d.backZ).toFixed(2)}, not 6.9`);
  need(Math.abs(2 * d.caseR - 40) < 0.05, 'the case is not 40 across');
  need(Math.abs(2 * d.lugTipY - 45.45) < 0.05, `lug to lug is ${(2 * d.lugTipY).toFixed(2)}, not 45.45`);
  need(Math.abs(2 * d.movementR - 30) < 0.05 && Math.abs(d.movementTop - d.movementLow - 2.9) < 0.05, 'the movement is not 30 by 2.9');
  need(d.bezelZ0 > d.caseTop && d.bezelZ0 < d.bezelBandZ && d.bezelBandZ < d.bezelTopZ && d.bezelTopZ < d.glassTop, 'bezel heights are out of order');
  need(d.dialOpenR < d.glassFlatR && d.glassFlatR < d.glassR && d.glassR < d.bezelInR && d.bezelInR < d.bezelTopR && d.bezelTopR < d.caseR, 'bezel radii are out of order');
  need(d.dialR > d.dialOpenR + 0.2, 'the dial does not run under the rehaut');
  need(d.movementTop <= d.dialZ - d.dialThick + 0.051, 'the movement stands into the dial');
  need(d.subFloor > d.dialZ - d.dialThick && d.subFloor < d.dialZ, 'the small seconds is cut through the dial');
  need(d.subHandZ - 0.05 > d.dialZ && d.subHandZ + 0.15 < d.hourZ - 0.05, 'the small seconds hand touches its neighbours');
  need(d.hourZ - d.markerTop >= 0.1, 'the hour hand touches the markers');
  need(d.minuteZ - (d.hourZ + d.handT) >= 0.1, 'less than 0.1 between hour and minute hands');
  need(d.capTop >= d.minuteZ + d.handT, 'the pin is under the minute hand');
  need(d.glassIn - d.capTop >= 0.2, 'less than 0.2 under the crystal');
  need(d.minuteLen < d.dialOpenR - 0.5 && d.hourLen <= d.markerIn + 0.1, 'a hand is too long');
  need(d.markerOut < d.dialOpenR && d.tickOut < d.markerOut, 'the markers run under the rehaut');
  need(-d.subY + d.subR < d.markerIn, 'the small seconds runs into the marker at 6');
  need(d.crownZ + d.crownR < d.bezelBandZ && d.crownZ - d.crownR >= d.backZ - 0.1, 'the crown stands above the bezel or below the back');
  need(d.crownX0 > d.caseR && d.stemR < d.crownR, 'the crown is inside the case');
  need(d.movementR < d.windowR && d.windowR < d.backGlassR && d.backGlassR < d.backY, 'the back window is out of order');
  need(d.movementLow > d.backZ + d.backGlassT, 'the movement touches the back glass');
  need(d.crownZ > d.movementLow && d.crownZ < d.movementTop, 'the stem misses the movement');
  need(Math.abs(caseHalf(0) - d.caseR) < 1e-9 && caseHalf(d.lugTipY) > 13.6 && caseHalf(d.lugTipY) < 14.2, 'the lug tips are not 27.4 to 28.4 across');
  need(d.recessX < topHalf(d.lugTipY) - 1.5, 'no lug is left beside the bracelet');
  need(caseTopZ(0, d.lugTipY) > caseTopZ(12, d.lugTipY) && caseTopZ(13, d.lugTipY) > d.lugLowZ + 1.5, 'the lug tip is too thin');
  const n = notch(caseHalf(d.lugTipY));
  need(n.floor > 0 && n.mouth < topHalf(d.lugTipY) && d.lugTipY - n.depth - 0.05 > creaseY(0), 'the notch cuts the shoulder');
  return bad;
}

// Shared dimensions, mm. The dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X.
// z = 0 is the underside of the mid-case; the case back hangs below it and the crystal apex is the top.
// Overall: 41 mm across the bezel, 13.6 mm from the case back to the crystal apex, about 46.4 mm lug to lug.

export const D = {
  // mid-case
  caseR: 19.75,
  caseTop: 5.0,
  // case back
  backR: 17.6,
  backZ: -2.0,
  windowR: 12.4,
  // bezel: 56 scallops cut into a polished ring [R: counted on Breitling's front picture, AB0139241C1A1]
  bezelZ0: 5.05,
  bezelZ1: 8.4,
  bezelInR: 19.35,
  beads: 56,
  beadTop: 20.5,       // the lands between the scallops, 41 mm across [M]
  scallopDepth: 0.52,
  scallopHalf: 0.56,   // half the width of a scallop at the lands
  // crystal
  glassR: 19.27,
  glassWall: 8.95,
  glassApex: 11.6,
  // dial: a plate with a rolled edge, a dark gap, then the slide rule ring climbing outward like the side of a bowl
  dialZ: 7.0,
  dialR: 15.8,
  ringR0: 15.95,
  ringZ0: 6.96,
  ringR1: 18.45,
  ringZ1: 7.6,         // [E] about 14 degrees: on the near side the ring hides behind the bezel in the press's low shots
  fixedR0: 14.03,      // the white circle inside the fixed scale
  // registers, each on two levels below the dial [E: the depths; R: the radii]
  subOff: 7.82,
  subR: 4.73,
  subInnerR: 3.6,
  subDrop: 0.22,
  subInnerDrop: 0.42,
  dateDrop: 0.92,
  // lugs
  lugGap: 22,
  lugTipY: 23.1,       // at the inner corner; the end face slants back to y 22 outside [R]
  // crown and pushers
  sideZ: 2.4,
  crownR: 3.45,
  pusherAngle: 29.7,
  pusherR: 1.85,
};

/** Heights that must stay in order; one line for each that is not. */
export function checkDims(d = D) {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(`navitimer dims: ${text}`); };
  need(d.dialZ - d.dateDrop > d.caseTop + 0.3, 'the date disc is in the mid-case');
  need(d.subDrop < d.subInnerDrop && d.subInnerDrop < d.dateDrop, 'the levels of the 6 o\'clock register are out of order');
  need(d.subOff * Math.SQRT2 > 2 * d.subR, 'two registers touch');
  need(d.subOff + d.subR < 12.87, 'a register reaches the markers\' lume');
  need(d.dialR < d.ringR0 && d.ringR1 < d.bezelInR && d.glassR < d.bezelInR, 'dial, ring and bezel overlap');
  need(d.ringZ0 < d.ringZ1 && d.ringZ1 < d.bezelZ1, 'the slide rule ring stands above the bezel');
  need(Math.abs(d.glassApex - d.backZ - 13.6) < 0.01, 'the watch is not 13.6 mm thick');
  need(Math.PI * 2 * d.beadTop / d.beads > 2 * d.scallopHalf + 0.6, 'the scallops leave no land between them');
  return bad;
}

/** Height of the top of a lug (and of the end link between them) at a distance |y| from the centre. */
export function lugTop(y) {
  const t = Math.max(0, (Math.abs(y) - 13.5) / 9.6);
  return 4.55 - 4.0 * Math.pow(t, 1.5);
}

/** Slope dz/dy of the lug top for y > 0. */
export function lugSlope(y) {
  const t = Math.max(0, (Math.abs(y) - 13.5) / 9.6);
  return -(4.0 * 1.5 / 9.6) * Math.sqrt(t);
}

/** A point `depth` below the lug-top curve at y, measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of a lug. */
export function lugUnder(y) {
  const u = Math.max(0, (Math.abs(y) - 14) / 9.3);
  return -0.05 - 1.85 * Math.pow(u, 1.3);
}

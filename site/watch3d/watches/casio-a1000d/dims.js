// Shared dimensions of the Casio Vintage A1000D-7, mm. Sources: research/watch3d/casio-a1000d.md.
// [M] maker, [P] press or a named retailer, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().

// The face of this watch is one shape at growing sizes: a rectangle with its corners cut off steeply. Each tier is given
// as read off the maker's front picture: [half width, half height, y where the straight side ends, x where the straight
// top ends, corner radius]. The cuts are not true offsets of each other: the ring is narrower across the corners.
export const TIER = {
  pearl: [12.33, 10.74, 6.33, 10.09, 0.25],   // [R] the mother-of-pearl's edge
  inner: [13.58, 11.98, 6.60, 10.90, 1.40],   // [R] the bezel's inner edge
  ring: [15.88, 14.10, 5.70, 11.85, 1.30],    // [R] the brushed ring's outer edge
  step: [16.25, 14.55, 5.60, 12.00, 1.20],    // [R] the fine line between the two tiers of the polished band
  foot: [17.35, 15.80, 5.10, 12.55, 0.35],    // [R] where the polished band meets the case
};
/** A tier as eight corners, anticlockwise from the lower right, for roundPoly: [x, y, r]. d grows it on every side. */
export function tier(name, d = 0) {
  const [w, h, y, x, r] = TIER[name];
  // the cut from (w, y) to (x, h) moves out by d too: its normal, and where the moved cut meets the moved sides
  const l = Math.hypot(h - y, w - x), nx = (h - y) / l, ny = (w - x) / l, c = nx * w + ny * y + d;
  const W = w + d, H = h + d, Y = (c - nx * W) / ny, X = (c - ny * H) / nx, R = Math.max(0.05, r + d);
  return [[W, -Y, R], [W, Y, R], [X, H, R], [-X, H, R], [-W, Y, R], [-W, -Y, R], [-X, -H, R], [X, -H, R]];
}

export const D = {
  // over all
  caseW: 38.0, caseH: 39.6, thick: 7.3,   // [M]
  // heights, read off the side picture to about 0.2 and fitted to the maker's 7.3
  backZ: -1.6,        // [E] the raised plate of the back, the lowest point
  frameZ: -0.9,       // [E] the back's polished frame
  guardLow: 0.8,      // [R] the guards' under-bevel ends, their satin face begins
  guardHigh: 2.5,     // [R] the satin face ends, the polished bevel begins
  ledgeZ: 4.05,       // [R] the top of the mid-case, where the bezel stands on it
  stepZ: 5.15,        // [R] the fine line between the two tiers of the band round the bezel
  ringZ: 5.55,        // [R] the brushed ring
  glassZ: 5.70,       // [M] with backZ, 7.3; [E] that the glass stands 0.15 above the ring
  glassUnder: 4.75,   // [E] the glass is about 1 thick
  pearlZ: 4.10,       // [E] the face of the mother-of-pearl
  frameTop: 4.38,     // [E] the top of the window's steel frame
  digitZ: 3.62,       // [E] the liquid crystal
  groundZ: 3.42,      // [E] the reflector behind it: 0.2 lower, so that the digits throw their faint shadow
  // the lugs
  lugTipY: 19.8,      // [M] half of 39.6
  lugTipX: 10.75,     // [R] half the width there
  lugTipZ: 0.5,       // [R] the front face falls to here from the ledge, about 42 degrees
  lugLowY: 18.9,      // [R] the tip's lower edge
  lugLowZ: -1.75,     // [R]
  notchX: 9.0,        // [R] half the 18 mm notch for the end bar
  notchY: 18.0,       // [R] its bottom
  // the flank: one plane a side from the guards to the lug's tip, the line of the bezel's own cut
  bodyX: 17.5,        // [R] the mid-case's straight side at the ledge
  // the guards: [y from, y to, x of the satin face], the ends cut back over `guardCut`
  guardMid: [3.2, 4.4, 19.0, 17.9],   // [R] flat to 3.2, then back to x 17.9 at 4.4
  // the outer guard's satin face runs parallel to the bezel's cut, from a to b, then in to the flank at flankY; its notch begins at notchY
  guardOut: { a: [17.2, 8.5], b: [15.73, 11.8], flankY: 12.35, notchY: 7.5 },   // [R] front picture enlarged five times, mean of the four
  // the buttons
  btnR: 1.15,         // [R] 2.3 across
  btnY: 6.3,          // [R] above and below the middle
  btnZ: 1.95,         // [R] half-way up the guard
  btnX: 18.5,         // [R] how far they stand out
  btnAt: { light: [-1, 1], mode: [-1, -1], start: [1, -1] },   // [M] manual, [R] back picture: side, up or down. The notch at 2 is empty
  btnTilt: 20,        // [R] degrees: each points this far off 3 or 9 o'clock, square to the steel behind it
  btnTravel: 0.45,    // [E]
  // the display, from the dial's centre
  window: { w: 19.15, h: 9.4, r: 0.7, y: -0.60 },   // [R] inside the frame
  frame: { w: 20.2, h: 10.55, r: 1.3, y: -0.54 },   // [R] outside it
  // the back, seen from behind with 12 up. The photograph is turned 27.5 degrees (its CASIO is 4.7 to 1, the dial's 5.3), so
  // widths read on it are divided by 0.887
  back: { frameX: 16.05, frameY: 15.2, screwX: 9.8, screwY: 14.2, screwR: 1.1, ear: 1.4, plateR: 13.9, plateY: 13.05, band: 0.75, textR: 12.2 },   // [R]
};

/** The front face of a lug: its height at y, from the ledge to the tip (the line the first link carries on). */
export function lugTop(y) {
  const y0 = TIER.foot[1], t = (Math.abs(y) - y0) / (D.lugTipY - y0);
  return D.ledgeZ + (D.lugTipZ - D.ledgeZ) * t;
}
/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(D.glassZ - D.backZ - D.thick) < 0.05, `thickness is ${(D.glassZ - D.backZ).toFixed(2)}, not ${D.thick}`);
  need(Math.abs(2 * D.guardMid[2] - D.caseW) < 0.05, `width over the guards is ${(2 * D.guardMid[2]).toFixed(2)}, not ${D.caseW}`);
  need(Math.abs(2 * D.lugTipY - D.caseH) < 0.05, `lug tip to lug tip is ${(2 * D.lugTipY).toFixed(2)}, not ${D.caseH}`);
  const up = ['lugLowZ', 'backZ', 'frameZ', 'guardLow', 'guardHigh', 'ledgeZ', 'stepZ', 'ringZ', 'glassZ'];
  for (let i = 1; i < up.length; i++) need(D[up[i]] > D[up[i - 1]], `${up[i]} is not above ${up[i - 1]}`);
  const T = Object.keys(TIER);
  for (let i = 1; i < T.length; i++) {
    for (const k of [0, 1]) need(TIER[T[i]][k] > TIER[T[i - 1]][k] + 0.2, `the ${T[i]} tier is not outside the ${T[i - 1]} tier`);
  }
  need(D.glassUnder - D.frameTop >= 0.2, `only ${(D.glassUnder - D.frameTop).toFixed(2)} between the window's frame and the glass`);
  need(D.digitZ - D.groundZ >= 0.02 && D.pearlZ > D.digitZ + 0.1, 'the digits are not between the reflector and the mother-of-pearl');
  need(D.frame.w / 2 < TIER.pearl[0] && D.frame.h / 2 - D.frame.y < TIER.pearl[1], 'the window does not fit the dial');
  need(D.guardMid[1] < D.btnY - D.btnR && D.guardOut.notchY > D.btnY + D.btnR, 'a button does not fit its notch');
  need(D.btnZ + D.btnR < D.ledgeZ - 0.2 && D.btnZ - D.btnR > 0.2, 'a button is not inside the height of the case');
  const slope = Math.atan2(D.ledgeZ - D.lugTipZ, D.lugTipY - TIER.foot[1]) * 180 / Math.PI;
  need(Math.abs(slope - 42) < 2, `the lug falls ${slope.toFixed(1)} degrees, not about 42`);
  return bad;
}

// Sizes of the Horage Supersede Date, mm. No three.js here, so checks can run in node.
// [M] the maker, [P] named press, [R] read off a picture by us, [E] estimate. Sources: research/watch3d/horage-supersede.md.
// Axes: the dial faces +Z, 12 is +Y, 3 is +X, z = 0 is the underside of the mid-case.
const DEG = Math.PI / 180;

export const D = {
  // outside
  diameter: 39.5, lugToLug: 46.29, thickness: 10.28,          // [M]
  // mid-case
  caseZ0: 0, caseZ1: 3.8,                                     // [R] flat underside and flat top
  flankR: 28.3, flankCx: 9.63, flankY: 12.0, flankX: 16.0,    // [R] flank: arc about x = -+flankCx up to (flankX, flankY), then straight
  lugTipX: 10.8, lugTipY: 23.145, lugInX: 8.0,                // [M]/[R] tip corner; inner side of the lug
  creaseY: 19.95, fall: 43 * DEG,                             // [R] the top is flat to here, then falls straight to the tip
  chamferCrease: 0.9, chamferTip: 0.2,                        // [R] polished chamfer, wide and tall alike; 0 at (flankX, flankY)
  lugFootY: 21.0, lugFootZ: -1.9, lugTipZ: 0.3, footSweepY: 16.0,   // [R] slanted end face, and where the underside is level again
  lugScrewY: 20.9, lugScrewZ: 0.15, lugScrewR: 0.75,          // [R]
  caseHoleR: 16.2,                                            // [E] the round hole the bezel, dial and movement sit in
  // crown guards and crown
  guardY0: 9.6, guardRidgeX: 20.85, guardRidgeY: 5.35, guardEndX: 21.3, guardEndY: 3.15,   // [R]
  guardTopZ: 2.7, guardFootZ: 0.6,                            // [R] at the ridge
  crownZ: 0.65, crownR: 3.05, crownX0: 19.7, crownX1: 22.7, crownTeeth: 16,                // [R]
  // bezel
  bezelZ0: 3.85, bandZ1: 4.9, bandR: 19.55,                   // [R] plain polished band
  row1Z: [4.9, 5.9], row1R: [18.9, 19.75],                    // [M]/[R] lower row of teeth
  row2Z: [5.95, 6.95], row2R: [18.0, 18.85],                  // [R] upper row
  teeth: 60,                                                  // [R] a row; one points at 12
  insertR0: 15.75, insertR1: 17.85, insertZ0: 7.5, insertZ1: 7.2,   // [R] radius, and height at the inner and the outer edge
  greyR0: 16.1, greyR1: 17.75, greySink: 0.12,                // [R], depth [E]
  // glass and rehaut
  glassR: 15.68, glassEdgeZ: 7.55, glassTopZ: 8.23, glassUnderZ: 6.35,   // top [M] through the thickness, rest [E]
  rehautR0: 14.9, rehautR1: 15.6, rehautZ1: 6.3,              // [R]
  // dial
  dialR: 15.0, dialZ: 3.6, dialUnderZ: 3.2,                   // seen radius [R], heights [E]
  trackR1: 14.5, trackShort: 14.0, trackLong: 13.2, trackW: 0.1,   // [R]
  markR0: 10.05, markR1: 14.55, markW0: 1.3, markW1: 1.75, markH: 0.55, markBevel: 0.27,   // [R], height [E]
  markLumeR0: 10.55, markLumeR1: 14.1, markLumeW0: 0.45, markLumeW1: 0.75,                 // [R]
  dateX0: 9.75, dateX1: 14.6, dateY: 1.8, dateOpenX0: 10.75, dateOpenX1: 13.85, dateOpenY: 1.05, dateH: 0.5, discZ: 3.05,   // [R], heights [E]
  // hands: z of the underside, thickness at the ridge
  hourZ: 4.32, minuteZ: 4.82, secondsZ: 5.32, handT: 0.3,     // [E]
  hour: { len: 9.3, shoulder: 8.45, w1: 1.55, w0: 1.3, slot: [2.0, 3.95], lume: [4.4, 8.1], in: 0.75, hub: 1.45 },       // [R]
  minute: { len: 14.1, shoulder: 13.3, w1: 1.6, w0: 1.35, slot: [1.9, 5.65], lume: [6.15, 13.1], in: 0.75, hub: 1.12 },  // [R]
  seconds: { len: 14.7, w: 0.2, hub: 0.78, tail: 5.1, tailW: 0.6, box: 9.2, boxD: 2.4, lumeD: 1.65 },                    // [R]
  // back
  backZ: -2.05, ringR1: 18.0, ringR0: 16.3, bevelR0: 15.3, backGlassR: 15.2, backGlassIn: -1.0,   // [R], the last [E]
  // movement: seen from behind its top (the bridges) is at movementZ; 3.6 thick [M], 30 across [M]
  movementZ: -0.6, movementT: 3.6, movementR: 15.0,
};

/** Half width of the mid-case at a height y along the watch (the flank, without the crown guards). */
export function flankX(y) {
  const a = Math.abs(y);
  if (a <= D.flankY) return Math.sqrt(D.flankR ** 2 - a * a) - D.flankCx;
  return D.flankX + (D.lugTipX - D.flankX) * (a - D.flankY) / (D.lugTipY - D.flankY);
}
/** Height of the lug's top surface at y: level, then the fall. */
export const topZ = (y) => D.caseZ1 - Math.max(0, Math.abs(y) - D.creaseY) * Math.tan(D.fall);
/** Width (and height) of the polished chamfer between the top and the flank at y. */
export function chamfer(y) {
  const a = Math.abs(y);
  if (a <= D.flankY) return 0;
  if (a <= D.creaseY) return D.chamferCrease * (a - D.flankY) / (D.creaseY - D.flankY);
  return D.chamferCrease + (D.chamferTip - D.chamferCrease) * (a - D.creaseY) / (D.lugTipY - D.creaseY);
}

/** Lines of text for anything that does not add up. */
export function checkDims() {
  const f = [], near = (a, b, e, what) => { if (Math.abs(a - b) > e) f.push(`${what}: ${a.toFixed(2)}, should be ${b.toFixed(2)}`); };
  near(D.glassTopZ - D.backZ, D.thickness, 0.02, 'thickness');
  near(D.row1R[1] * 2, D.diameter, 0.01, 'diameter over the bezel teeth');
  near(D.lugTipY * 2, D.lugToLug, 0.01, 'lug to lug');
  near(flankX(D.flankY), D.flankX, 0.03, 'the flank arc meets its straight run');
  near(topZ(D.lugTipY) - D.lugTipZ, D.chamferTip, 0.35, 'lug tip: the top less the flank');
  const up = (names) => names.slice(1).forEach((n, i) => { const a = names[i]; if (!(a[1] + (n[2] ?? 0) <= n[1] + 1e-9)) f.push(`${n[0]} (${n[1]}) is not ${n[2] ?? 0} above ${a[0]} (${a[1]})`); });
  up([['the back glass', D.backGlassIn], ['the bridges', D.movementZ, 0.2], ['the dial\'s underside', D.dialUnderZ, 0.1], ['the dial', D.dialZ, 0.2],
    ['the markers\' tops', D.dialZ + D.markH], ['the hour hand', D.hourZ, 0.1], ['the hour hand\'s top', D.hourZ + D.handT], ['the minute hand', D.minuteZ, 0.1],
    ['the minute hand\'s top', D.minuteZ + D.handT], ['the seconds hand', D.secondsZ, 0.1], ['the seconds hub', D.secondsZ + 0.5], ['the glass', D.glassUnderZ, 0.2]]);
  if (D.movementZ + D.movementT > D.dialUnderZ) f.push('the movement runs into the dial');
  if (D.seconds.len > D.rehautR0 - 0.1) f.push('the seconds hand touches the rehaut');
  if (Math.hypot(D.dateX1, D.dateY) > D.dialR) f.push('the date frame runs off the dial');
  if (D.crownZ - D.crownR < -9) f.push('the crown would meet the wrist');
  return f;
}

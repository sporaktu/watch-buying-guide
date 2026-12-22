// Shared dimensions of the Damasko DK36/2, art. SW10263.6, mm. Sources: research/watch3d/damasko-dk36-2.md.
// [M] maker, [P] press or dealer, [R] read off a named picture at a stated scale, [E] estimate.
// front: the maker's front picture, 31.7 px/mm at the dial, 31.65 at the flank, 32.1 at the bezel's top, centre (1462, 1404).
// side: the maker's side picture of the DA37, the same case with another dial, 26.85 px/mm, camera 8.9 deg above the dial.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the case's flank at 3 and 9.
// No three.js here: node loads this file to run checkDims().
export const D = {
  // bezel and crystal, from the top down
  glassTop: 9.52,     // [R] side: the flat sapphire lies level with the bezel's top
  glassR: 16.95,      // [R] front
  glassThick: 1.7,    // [E]
  bezelIn: 17.0,      // [R] front: inner edge of the bezel's flat ring
  bezelFlat: 18.4,    // [R] front and side: the flat ring ends, the slope begins
  bezelR: 19.7,       // [R] front: the upright band, 0.3 inside the flank
  bezelSlopeZ: 7.87,  // [R] side: foot of the slope
  bezelZ0: 6.55,      // [R] side: foot of the band
  // mid-case
  flankTop: 6.47,     // [R] side
  flankR: 20.0,       // [M] 40 mm
  ringR: 19.0,        // [R] back picture: the hollow between the flank and the screwed back runs in to here
  ringZ: -1.13,       // [R]
  // solid screwed back
  backRimZ: -1.25,    // [R] side picture of the DA37: upper edge of the back's rim
  backR: 18.7,        // [R] back picture, camera fitted to the lug holes and the 40 mm flank (the lugs hide it from the side)
  backZ: -2.78,       // [M] 12.30 mm thick over all
  backFlatR: 15.5,    // [R] the flat face ends just outside the text, then slopes off
  notches: 6,         // [R] maker's back picture: key slots, one at each of 12, 2, 4, 6, 8 and 10 o'clock (see back.js)
  // dial side
  dialZ: 6.2,         // [E] the raised middle of the dial
  dialStepR: 14.2,    // [R] front: the raised middle ends here
  scaleZ: 5.85,       // [E] the sunken scale ring's face
  dialR: 15.93,       // [R] front: where the dial meets the steel ring
  rehautR: 16.9,      // [R] front: upper edge of the steel ring round the dial
  rehautZ: 7.82,      // [E] under the crystal
  // hands: undersides, each 0.1 or more clear of the next [E]
  hourZ: 6.72, minuteZ: 7.0, secondZ: 7.26, handThick: 0.15, pinTop: 7.56,
  // lugs
  lugIn: 10.05,       // [M] 20 mm strap, a hair of room [R]
  lugTip: 24.3,       // [M] 48.60 mm lug to lug
  tipOutY: 23.5, tipOutX: 12.0,   // [R] front: the outer corner of the tip; its end runs in to (lugIn, lugTip)
  barY: 22.28, barZ: -0.05, barR: 0.5,   // [R] side: the drilled hole for the spring bar
  // screwed crown between its guards
  crownZ: 2.8,        // [R] side
  crownR: 3.25,       // [R] front 6.37 and side 6.7 across the teeth
  crownIn: 19.92, crownFlute: 24.4, crownOut: 24.6,   // [R] front: along its axis, x
  guardX: 22.04,      // [R] front: the guards' flat outer face
  guardIn: 2.62, guardOut: 4.9, guardFoot: 7.8,      // [R] front: |y| of the crown's pocket, the outer corner, the blend into the flank
  guardTop: 4.45,     // [R] side: height of the guard's outer face; above it the top slopes in to the bezel
};

// The case and lugs seen from the front: half the width at a distance y from the middle [R], front picture, mean of
// both sides and both ends. Up to |y| 11.4 it is the round flank.
const OUT = [[11.4, 16.433], [12.2, 15.98], [12.87, 15.6], [14.14, 14.92], [15.4, 14.28], [16.7, 13.71], [18.05, 13.25], [19.35, 12.86], [20.65, 12.53], [21.95, 12.24], [23.5, 12.0]];
// The lug by |y|, z [R]: side picture. The outer edge of its top, where the flank ends; the inner edge, beside the
// bracelet, which is higher; and its lower edge.
const TOP = [[9, 6.47], [12.3, 6.45], [14.5, 6.25], [16.6, 5.79], [19.0, 4.82], [20.95, 3.66], [22.3, 2.5], [23.0, 1.62], [23.5, 0.6]];
const INNER = [[9, 6.5], [16.6, 6.5], [17.8, 6.42], [19.0, 5.87], [20.8, 4.55], [22.3, 3.36], [23.4, 2.15], [24.0, 1.0], [24.3, -0.6]];
const LOW = [[0, 0], [8, 0], [10, 0.08], [12.3, 0.15], [14.5, 0.04], [16.6, -0.26], [18.7, -0.84], [20.5, -1.3], [22, -1.78], [23.3, -2.07], [24.0, -1.98], [24.3, -1.7]];
// The case's side at 3 o'clock with the crown guards, x by |y| [R]: front picture.
const GUARD = [[4.9, 22.04], [5.0, 21.95], [5.22, 21.25], [5.86, 20.12], [6.5, 19.42], [7.13, 18.9], [7.8, 18.417]];

/** A smooth curve through a table (monotone cubic). */
export function curve(T) {
  const n = T.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (x) => {
    if (x <= T[0][0]) return T[0][1];
    if (x >= T[n - 1][0]) return T[n - 1][1];
    let i = 0; while (x > T[i + 1][0]) i++;
    const h = T[i + 1][0] - T[i][0], t = (x - T[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return T[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + T[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}
const outC = curve(OUT), topC = curve(TOP), inC = curve(INNER), lowC = curve(LOW), guardC = curve(GUARD);
/** Half the case's width at |y|, crown guards left out; past tipOutY it is the slanted end of the lug. */
export function outline(y) {
  y = Math.abs(y);
  if (y <= 11.4) return Math.sqrt(D.flankR * D.flankR - y * y);
  if (y <= D.tipOutY) return outC(y);
  return D.tipOutX + (D.lugIn - D.tipOutX) * Math.min(1, (y - D.tipOutY) / (D.lugTip - D.tipOutY));
}
/** Heights of the lug at |y|: the outer and the inner edge of its top, and its lower edge. */
export const lugTop = (y) => topC(Math.abs(y));
export const lugInner = (y) => inC(Math.abs(y));
export const lugLow = (y) => lowC(Math.abs(y));
/** The side at 3 o'clock, guards included, x by |y|. */
export const guardSide = (y) => { y = Math.abs(y); return y >= D.guardFoot ? outline(y) : guardC(y); };
/** Height of the guards' top at a distance x from the middle: level under the bezel, then sloping down to the outer face [R]. */
export const guardRoof = (x) => Math.min(D.flankTop, D.flankTop - (x - 18.7) * (D.flankTop - D.guardTop) / (D.guardX - 18.7));

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(2)}, not ${b}`);
  near(2 * D.flankR, 40, 0.01, 'the diameter');
  near(D.glassTop - D.backZ, 12.3, 0.01, 'the thickness');
  near(2 * D.lugTip, 48.6, 0.01, 'lug to lug');
  near(2 * D.lugIn, 20, 0.15, 'the lug width');
  const rise = (list, what) => need(list.every((v, i) => !i || v > list[i - 1]), `${what} are out of order: ${list.join(', ')}`);
  rise([D.backZ, D.backRimZ, D.ringZ, 0, D.scaleZ, D.dialZ, D.hourZ, D.minuteZ, D.secondZ, D.pinTop, D.rehautZ, D.bezelSlopeZ, D.glassTop], 'the heights');
  rise([D.dialStepR, D.dialR, D.rehautR, D.glassR, D.bezelIn, D.bezelFlat, D.bezelR, D.flankR], 'the radii');
  need(D.minuteZ - D.hourZ - D.handThick >= 0.1 && D.secondZ - D.minuteZ - D.handThick >= 0.1, 'the hands stand less than 0.1 apart');
  need(D.glassTop - D.glassThick - D.pinTop >= 0.2, 'the hands stand less than 0.2 under the crystal');
  need(D.barR < 0.9 && lugTop(D.barY) - D.barZ > 1 && D.barZ - lugLow(D.barY) > 1, 'the spring bar is not inside the lug');
  need(D.crownZ + D.crownR < D.flankTop && D.guardIn < D.crownR, 'the crown does not sit between its guards');
  need(Math.abs(guardC(D.guardFoot) - outline(D.guardFoot)) < 0.02, 'the crown guards do not run into the flank');
  need(Math.abs(outC(11.4) - outline(11.4)) < 0.02, 'the lugs do not run into the flank');
  return bad;
}

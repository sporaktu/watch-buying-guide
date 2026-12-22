// Shared dimensions of the Sinn 556 I, ref. 556.010, mm. Sources: research/watch3d/sinn-556-i.md.
// [M] maker, [P] press, [R] read off a picture at a stated scale, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the case's satin flank.
// No three.js here: node loads this file to run checkDims().
export const D = {
  // the case, from the crystal down
  glassTop: 7.53,     // [R] side picture: the crystal lies flush with the bezel's top
  glassR: 16.22,      // [R] front: the crystal's edge
  glassThick: 1.6,    // [E]
  bezelIn: 16.4,      // [R] front: inner edge of the bezel's flat ring
  bezelFlat: 17.72,   // [R] front: the flat ring ends and the slope begins
  bezelR: 19.0,       // [R] front and side: the bezel's upright band
  bezelSlopeZ: 6.45,  // [R] side: foot of the slope
  bezelZ0: 5.04,      // [R] side: foot of the upright band
  flankTop: 4.96,     // [R] side
  flankR: 19.25,      // [M] 38.5 across
  ringR: 18.6,        // [R] back and side: the stepped-in ring under the flank
  ringZ: -1.33,       // [R] side
  // the glass back
  backZ: -3.47,       // [M] 11.0 thick over all, from the glass's top
  backR: 17.5,        // [R] back picture at 24.0 px/mm: the screwed back's outer edge
  windowR: 12.2,      // [R] the glass
  backGlassZ: -3.3,   // [E] its outer face, just under the rim
  slotR: 15.85,       // [R] the key slots reach in to here
  slotHalf: 0.98,     // [R] half their width
  // dial side
  dialZ: 4.0,         // [E] the dial's face
  dialR: 15.2,        // [R] front
  rehautR: 15.8,      // [R] front: where the ring meets the crystal's seat
  rehautZ: 5.75,      // [E]
  // hands, each 0.1 or more clear of the next [E]
  hourZ: 4.62, minuteZ: 4.92, secondZ: 5.2, handThick: 0.14, pinTop: 5.42,
  // lugs
  lugIn: 10.0,        // [M] 20 mm between the lugs
  lugTip: 22.75,      // [P] 45.5 lug to lug (WatchBuys); 45.6 on Sinn's front picture without a band
  barY: 21.2, barZ: -0.69, barR: 0.45,   // [R] side: the drilled hole for the spring bar
  // crown, screwed down
  crownZ: 1.82,       // [R] side: the crown stands low in the flank
  crownR: 3.05,       // [R] front and side: tips of the teeth (6 mm across, [P])
  crownIn: 19.6, crownFlute: 22.3, crownOut: 23.75,   // [R] front: along its axis, x
  guardX: 20.58,      // [R] front: the guards' flat outer face
  guardIn: 2.07, guardOut: 4.96, guardFoot: 7.5,   // [R] front and side: |y| of the pocket's top corner, the shoulder, the blend
  guardTop: 4.45,     // [R] side: the guards' upper edge
  pocketR: 3.35,      // [R] side: the round pocket the crown sits in
  // movement (Sellita SW200)
  mvR: 12.8,          // [M] 25.6 across
  rotorZ: -1.45,      // [E] the rotor's outer face, 1.85 above the back glass's outer face
};

// The outline of the case and lugs seen from the front, half its width at a distance y from the middle [R]: front
// picture, mean of both sides. Up to |y| 10 it is the round flank.
const OUT = [[10, 16.45], [11, 15.83], [12, 15.25], [13, 14.66], [14, 14.14], [15, 13.68], [16, 13.27], [17, 12.91], [18, 12.61], [19, 12.35], [20, 12.13], [21, 11.95], [22, 11.8], [22.75, 11.72]];
// The lug by |y|, z [R]: side picture, y stretched 1.012 because the lugs stand a little further from the camera than the
// flank the scale was taken on. The outer edge of its top, the inner edge (higher: the top slopes outward), its underside.
const TOP = [[9, 4.96], [12, 4.96], [13.1, 4.93], [14.2, 4.8], [15.2, 4.65], [16.2, 4.4], [17.2, 4.08], [18.2, 3.72], [19.25, 3.33], [20.25, 2.87], [21.25, 2.15], [21.75, 1.65], [22.25, 0.95], [22.55, 0.2], [22.75, -0.6]];
const INNER = [[9, 4.96], [16, 4.96], [17.4, 4.9], [18.6, 4.68], [19.4, 4.38], [20.4, 3.68], [21.4, 2.72], [21.9, 2.15], [22.4, 1.35], [22.6, 0.85], [22.75, 0.1]];
const LOW = [[9, 0], [13.2, 0], [14.2, -0.1], [15.2, -0.35], [16.2, -0.65], [17.2, -1.0], [18.2, -1.4], [19.3, -1.8], [20.3, -2.2], [21.3, -2.5], [22, -2.58], [22.4, -2.42], [22.65, -2.05], [22.75, -1.6]];
// The case's side at 3 o'clock with the crown guards, x by |y| [R]: front picture.
const GUARD = [[0, 20.58], [4.88, 20.58], [5.02, 20.46], [6.0, 18.8], [6.5, 18.26], [7.5, 17.73]];

/** A smooth curve through a table (monotone cubic). */
function curve(T) {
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
/** Half the case's width at |y|, crown guards left out. */
export const outline = (y) => { y = Math.abs(y); return y <= 10 ? Math.sqrt(D.flankR * D.flankR - y * y) : outC(y); };
/** Heights of the lug at |y|: the outer and the inner edge of its top, and its underside. */
export const lugTop = (y) => topC(Math.abs(y));
export const lugInner = (y) => inC(Math.abs(y));
export const lugLow = (y) => lowC(Math.abs(y));

/** The side at 3 o'clock, guards included. */
export const guardSide = (y) => (Math.abs(y) >= 7.5 ? outline(y) : guardC(Math.abs(y)));

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(2)}, not ${b}`);
  near(2 * D.flankR, 38.5, 0.02, 'the diameter');
  near(D.glassTop - D.backZ, 11.0, 0.02, 'the thickness');
  near(2 * D.lugTip, 45.5, 0.15, 'lug to lug');
  near(2 * D.lugIn, 20, 0.001, 'the lug width');
  near(2 * D.mvR, 25.6, 0.02, 'the movement');
  const rise = (list, what) => need(list.every((v, i) => !i || v > list[i - 1]), `${what} are out of order: ${list.join(', ')}`);
  rise([D.backZ, D.backGlassZ, D.rotorZ, 0, D.dialZ, D.hourZ, D.minuteZ, D.secondZ, D.pinTop, D.rehautZ, D.bezelSlopeZ, D.glassTop], 'the heights');
  rise([D.windowR, D.mvR, D.dialR, D.rehautR, D.glassR, D.bezelIn, D.bezelFlat, D.bezelR, D.flankR], 'the radii');
  need(D.minuteZ - D.hourZ - D.handThick >= 0.1 && D.secondZ - D.minuteZ - D.handThick >= 0.1, 'the hands stand less than 0.1 apart');
  need(D.glassTop - D.glassThick - D.pinTop >= 0.2, 'the hands stand less than 0.2 under the crystal');
  need(D.barR < 0.9 && lugTop(D.barY) - D.barZ > 1 && D.barZ - lugLow(D.barY) > 1, 'the spring bar is not inside the lug');
  need(D.crownZ + D.crownR < D.flankTop && D.pocketR > D.crownR + 0.1, 'the crown does not fit its pocket');
  need(outline(D.lugTip) > D.lugIn + 1, 'the lug has no width at its tip');
  need(Math.abs(guardC(7.5) - outline(7.5)) < 0.02, 'the crown guards do not run into the flank');
  return bad;
}

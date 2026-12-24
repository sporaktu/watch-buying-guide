// Shared dimensions of the Patek Philippe 5172G, in mm. Sources: research/watch3d/patek-5172g.md.
// [M] the maker's page; [R] read off one of the maker's pictures at a stated scale; [E] estimate.
//   front  the straight front picture, 3840 px: 74.33 px a mm at the dial, 73.85 at the case's widest line; dial centre at pixel (1834, 1925)
//   side   the straight 9 o'clock side, 3840 px: 69.0 px a mm in the plane of the axis (the maker's 11.45 is 790 px); the lugs stand nearer the
//          camera and read about 3.5% large
//   back   the straight back, 3840 px;  calibre  the bare movement (movement-data.js says how that one is read)
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock (the crown) is +X; z = 0 is the underside of the mid-case, where the back cover meets it.
// Seen from behind with 12 up the crown is on the LEFT. The maker's back pictures have 6 o'clock up.
// No three.js here: node loads this file to run checkDims().

/** A smooth monotone curve through a table of [key, value] rows, held flat past both ends. */
export function curve(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  if (k >= table[n - 1][0]) return table[n - 1][1];
  let i = 0; while (k > table[i + 1][0]) i++;
  const slope = (j) => (table[j + 1][1] - table[j][1]) / (table[j + 1][0] - table[j][0]);
  const m = (j) => { if (j === 0) return slope(0); if (j === n - 1) return slope(n - 2); const a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = table[i + 1][0] - table[i][0], t = (k - table[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * table[i + 1][1] + (t3 - t2) * h * m(i + 1);
}

export const D = {
  caseD: 41, thick: 11.45, lugWidth: 20, lugToLug: 49.3,   // [M] [M] [R] front 738 px between the lugs, back 746 [R] one camera fitted to the front and both side pictures

  // --- the mid-case, all polished. [R] side: a lower bevel, an upright band, an upper bevel. [radius, z]
  body: [[19.1, 0.1], [20.5, 1.1], [20.5, 4.77], [19.36, 5.65]],
  caseR: 20.5,
  // --- the bezel: a polished slope from the mid-case up to the crystal [R] side
  bezelR: 19.35, bezelZ: 5.65, bezelTopR: 17.64, bezelTopZ: 6.82,  // [R] three pictures fitted with one camera (case.js). A dark line parts it from the mid-case at bezelZ
  // --- the box crystal [R] side: an upright wall, a round shoulder, then a shallow dome. [radius, z] from the foot to the middle
  glass: [[17.6, 6.3], [17.6, 6.92], [17.5, 7.25], [17.15, 7.62], [16.5, 7.94], [15.6, 8.1], [13, 8.38], [10, 8.62], [7, 8.8], [3.5, 8.93], [0, 8.96]],
  glassTop: 8.96, glassR: 17.6, glassT: 1.2,               // [E] its thickness

  // --- the dial [R] front
  dialR: 17.0, dialTop: 4.7, dialT: 0.45,                  // [E] radius under the bezel's ring; [E] height: the calibre's 5.35, the back glass and its air below it
  seenR: 16.6,                                             // [R] where the ring round the dial begins
  tachR: 15.4, trackR: 14.62,                              // [R] the two printed circles: 1144.7 and 1086.4 px
  subX: 8.05, subY: -1.77,                                 // [R] both sub-dials, 9 and 3 o'clock; front, the back's jewels and the dial side of the calibre agree to 0.05
  subOut: 4.99, subIn: 4.49, subStep: 5.45, subDeep: 0.16,  // [R] the railway ring's two circles; the sunk step's outer radius; its depth, from the step's near and far edges in a tilted macro
  raise: 0.32,                                             // [E] how high the applied numerals stand

  // --- hands: the underside's height over the dial, thickness, lengths from the pivot [R] front
  subUp: 0.35, hourUp: 0.75, minuteUp: 1.2, chronoUp: 1.68, handT: 0.2, chronoT: 0.13, pinTop: 2.05,   // [E]
  hourLen: 9.38, minuteLen: 14.4, chronoLen: 15.27, chronoTail: 5.18, subLen: 4.86, subTail: 1.92,

  // --- lugs, one corner (x towards 3 o'clock, y towards 12); mirror for the rest. The case's builder measures them again
  lugIn: 10.05,                                            // [R] front: the straight inner face
  lugTip: 24.66,                                           // [R]
  lugTop: [[17.5, 6.0], [19.0, 5.6], [19.8, 5.2], [20.7, 4.6], [21.5, 3.9], [22.4, 3.0], [23.2, 2.05], [24.06, 1.05], [24.7, 0.45]],   // [R] side: the outline's crest, [y, z]
  barY: 22.35, barZ: -0.35, barR: 0.75,                    // [E] the spring bar: where the strap leaves the lugs in the side view

  // --- crown and pushers, on the band's middle line
  crownZ: 3.45, crownX0: 19.75, crownX1: 22.6, crownR: 2.93,  // [R] side: 219 px across the teeth at the crown's end; front: to 24.7
  pusherAt: 24.5, pusherZ: 3.0, pusherR: 1.97, pusherX1: 24.5, pusherTravel: 0.5,    // [R] front: degrees either side of 3 o'clock to the pusher's end, seen from the middle; the end's distance; [E] travel

  // --- the back: a polished cover with a sapphire in it [R] side, back. [radius, z] from the glass out
  backZ: -2.49, backGlassR: 15.4,                          // the glass stands proud: its outer face is the watch's lowest
  cover: [[15.45, -2.2], [16.2, -2.13], [18.92, -1.0], [18.92, -0.64], [18.45, -0.55], [18.45, 0]],
  backGlassT: 1.1,                                         // [E]

  // --- the calibre: CH 29-535 PS, 29.6 by 5.35 [M]
  movementR: 14.8, movementH: 5.35, movementZ: 4.2,        // its dial side's height [E]; it hangs down from there to movementZ - movementH
};
const GLASS = [...D.glass].slice(1).reverse();
/** The crystal's outside at radius r, and its inside. */
D.glassOut = (r) => curve(GLASS, r);
D.glassIn = (r) => D.glassOut(Math.min(r * D.glassR / (D.glassR - D.glassT), D.glassR)) - D.glassT;
D.dialZ = D.dialTop;
D.lugTopZ = (y) => curve(D.lugTop, y);
/** The mid-case's outside radius at height z. */
D.bodyR = (z) => { const b = D.body; if (z <= b[0][1]) return b[0][0]; for (let i = 1; i < b.length; i++) if (z <= b[i][1]) return b[i - 1][0] + (b[i][0] - b[i - 1][0]) * (z - b[i - 1][1]) / (b[i][1] - b[i - 1][1]); return b[b.length - 1][0]; };
D.subZ = D.dialTop - D.subDeep;
/** Where a pusher's own axis lies: 2 o'clock is +1, 4 o'clock -1. */
D.pusherDir = (k) => [Math.cos(D.pusherAt * Math.PI / 180), k * Math.sin(D.pusherAt * Math.PI / 180), 0];

/** Returns a list of failures, empty when every check holds. */
export function checkDims(d = D) {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (v, w, by, what) => need(Math.abs(v - w) <= by, `${what} is ${v.toFixed(2)}, not ${w}`);
  near(d.glassTop - d.backZ, d.thick, 0.02, 'the thickness');
  near(2 * Math.max(...d.body.map((p) => p[0])), d.caseD, 0.02, 'the case across');
  near(2 * d.lugTip, d.lugToLug, 0.05, 'lug to lug');
  near(2 * d.lugIn, d.lugWidth, 0.25, 'the gap between the lugs');
  // the stack, from the back up: glass, calibre, dial, hands, crystal
  need(d.movementZ - d.movementH - (d.backZ + d.backGlassT) >= 0.15, 'the calibre touches the back glass');
  need(d.dialTop - d.dialT - d.movementZ >= 0.03, 'the dial lies in the calibre');
  need(d.movementR < d.dialR && d.dialR < d.bezelTopR, 'the calibre, dial and bezel are out of order');
  need(d.subUp >= 0.2 && d.hourUp - d.raise >= 0.2, 'a hand touches the dial or its numerals');
  need(d.hourUp - (d.subUp - d.subDeep + d.handT) >= 0.1, 'the hour hand touches the small hands');
  need(d.minuteUp - d.hourUp - d.handT >= 0.1, 'the hour and minute hands have no air between them');
  need(d.chronoUp - d.minuteUp - d.handT >= 0.1, 'the minute and stopwatch hands have no air between them');
  for (const [r, z, what] of [[d.minuteLen, d.minuteUp + d.handT, 'minute'], [d.chronoLen, d.chronoUp + d.chronoT, 'stopwatch'], [0, d.pinTop, 'pin']]) need(d.glassIn(r) - d.dialTop - z >= 0.2, `the ${what} hand is ${(d.glassIn(r) - d.dialTop - z).toFixed(2)} under the crystal`);
  need(d.trackR < d.tachR && d.tachR < d.seenR && d.seenR < d.dialR, 'the printed circles are out of order');
  need(d.subIn < d.subOut && d.subOut < d.subStep && d.subX + d.subOut < d.trackR && d.subStep < d.subX, 'the sub-dials do not fit');
  need(d.hourLen < d.minuteLen && d.minuteLen < d.trackR && d.chronoLen < d.tachR && d.subLen < d.subOut, 'a hand is too long for its scale');
  need(d.barZ + d.barR < d.lugTopZ(d.barY) - 0.4, 'the spring bar comes through the lug');
  need(d.barY - d.barR - 0.4 > d.caseR + 0.3, 'no room for the strap between the bar and the case');
  for (const z of [d.crownZ - d.crownR, d.crownZ + d.crownR]) need(z > d.backZ && z < d.bezelTopZ, 'the crown stands out over the case');
  need(d.cover.every((p) => p[1] >= d.backZ), 'the cover stands lower than its glass');
  return bad;
}

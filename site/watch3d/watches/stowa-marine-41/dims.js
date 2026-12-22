// Shared dimensions of the Stowa Marine Original 41, in mm. Sources: research/watch3d/stowa-marine-41.md.
// [M] the maker's page; [R] read off a named picture; [P] press; [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Seen from the back with 12 up, x runs to the left, so the crown is on the left there.
// Heights marked [R] come from the maker's two pictures solved together (straight front, three-quarter): the camera of each was
// found from the printed circles, and a line seen in both gives its height. They are good to about 0.2 mm.
// No three.js here: node loads this file to run checkDims().

/** Straight-line reading of a table of [key, value] rows, held flat past both ends. */
export function read(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  for (let i = 1; i < n; i++) if (k <= table[i][0]) {
    const [a, u] = table[i - 1], [b, v] = table[i];
    return u + (v - u) * (k - a) / (b - a);
  }
  return table[n - 1][1];
}

/** The same with a smooth (monotone cubic) curve through the rows. */
export function curve(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  if (k >= table[n - 1][0]) return table[n - 1][1];
  let i = 0; while (k > table[i + 1][0]) i++;
  const d = (j) => (table[j + 1][1] - table[j][1]) / (table[j + 1][0] - table[j][0]);
  const m = (j) => { if (j === 0) return d(0); if (j === n - 1) return d(n - 2); const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = table[i + 1][0] - table[i][0], t = (k - table[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * table[i + 1][1] + (t3 - t2) * h * m(i + 1);
}

export const D = {
  caseD: 41.0, thick: 12.1, lugToLug: 50.2, lugWidth: 22.0,      // [M] the page's own four figures

  // --- the case. The bezel's edge is the 41.0; the band below it stands a hair further in
  bezelR: 20.5,          // [M] 41.0 across
  bandR: 20.38,          // [R] the mid-case between the lugs, maker-gallery-3
  underZ: 0,             // the mid-case's underside
  bandTop: 5.85,         // [R] the mid-case's upper edge, under the bezel's shadow line
  bezelFoot: 6.05,       // [R] circle of radius 20.6 found at 5.8 to 6.3
  // the bezel's section, outside to inside: an upright foot, one long gently rounded slope, a round crest, a short fall to the glass
  bezelLine: [[20.5, 6.05], [20.5, 6.6], [20.12, 7.6], [19.55, 8.7], [19.05, 9.45], [18.72, 9.78], [18.42, 9.86], [18.16, 9.78], [18.0, 9.6], [17.84, 9.35]],   // [R] circles found at these radii and heights
  glassR: 17.95,         // [R] the crystal's edge, held inside the bezel
  glassEdge: 9.4,        // [R] where the crystal leaves the bezel
  glassTop: 10.25,       // [E] a low dome; "domed sapphire" in Worn & Wound's review. With backZ it makes the maker's 12.1
  glassT: 1.5,           // [E]
  rehautR: 18.05,        // [R] the wall between dial and crystal. It stands behind the bezel's lip (17.84), so that the feet of MADE IN GERMANY (17.9) show

  // --- the lugs, for one corner (x to 3 o'clock, y to 12); mirror them for the rest. Keyed by y.
  lugIn: 11.05,          // [M] 22.0 strap; 0.05 of air each side
  lugTip: 25.1,          // [M] 50.2 tip to tip
  lugOut: [[12.4, 16.35], [13, 15.96], [14, 15.42], [15, 14.98], [16, 14.57], [17, 14.23], [18, 13.95], [19, 13.69], [20, 13.49], [21, 13.33], [22, 13.23], [23, 13.17], [24.1, 13.1]],   // [R] maker-front.png: the outline, and the sharp line between the top and the side
  tipRound: 1.0,         // [R] the outer corner of the tip in the front view (outline 12.4 at y 24.5, 11.4 at y 25)
  lugTop: [[11, 5.85], [13, 5.7], [14, 5.5], [16, 5.05], [18, 4.3], [19.5, 3.8], [21, 2.9], [22.2, 1.9], [22.8, 1.2], [23.6, 0.3], [25.1, -1.2]],   // [R] both pictures, that same line's height
  lugFoot: [[10, 0], [12.5, 0], [14.5, -0.4], [17, -0.8], [19, -1.05], [21, -1.3], [23, -1.55], [25.1, -1.72]],   // [R] to y 19, [E] beyond
  barY: 22.3, barZ: 0.15, barR: 0.75,      // [E] half way through the lug where its tip begins to round

  // --- the crown: an onion of deep V flutes with a plain flat disc on its face, and a fluted collar at the case
  crownZ: 2.93,          // [E] half way up the band (the two pictures give 2.1 to 3.3)
  crownLine: [[20.75, 2.0], [20.75, 2.75], [21.0, 3.03], [21.4, 3.19], [21.8, 3.28], [22.2, 3.31], [22.6, 3.3], [23.0, 3.22], [23.4, 3.08], [23.8, 2.86], [24.05, 2.55], [24.25, 1.98], [24.35, 1.25]],   // [R] maker-front.png, [x, radius] over the flutes' ridges
  crownDisc: 1.25,       // [R] maker-gallery-2.png: the plain disc on its face
  crownCollar: { x0: 20.0, x1: 20.4, r: 3.3 },   // [R] the same: a short fluted ring against the case, then a dark gap
  crownFlutes: 36,       // [R] counted on maker-gallery-2.png, half of them seen

  // --- the dial and what stands on it
  dialTop: 6.3,          // [R] 0.65 under the plane it seems to lie in through the glass (6.95)
  dialT: 0.4,            // [E]
  dialR: 18.2,           // [E] runs in under the rehaut
  trackIn: 16.31, trackOut: 17.265,        // [R] maker-front.png, the two circles of the railroad track
  subY: -10.21,          // [R] the small seconds' centre; the movement's fourth wheel stands there
  subIn: 5.144, subOut: 5.495, subEdge: 5.72,   // [R] its two circles, and the step down to it
  subDeep: 0.18,         // [E] how far it is sunk
  centreHole: 0.66,      // [E] just round the pinion, hidden under the hour hand's hub
  // hands: height of each one's underside above the dial's face, and its thickness at the middle
  hourUp: 0.5, hourT: 0.2, minuteUp: 0.95, minuteT: 0.18, pinTop: 1.5,      // [E]
  secondUp: 0.28, secondT: 0.12,           // [E] over the sunk floor of the small seconds
  hourLen: 11.75, minuteLen: 16.9, secondLen: 5.2, secondTail: 2.19,        // [R] maker-front.png

  // --- the movement (Unitas 6498-1) and the back
  moveR: 18.3, moveT: 4.5,                 // [P] 36.6 across, 4.50 high
  moveTop: 5.9,          // [E] the dial's underside; its bridges are moveT lower
  casingR: 18.35,        // [E] the hole in the mid-case it sits in
  backR: 20.0,           // [R] press-monochrome-review-6.jpg: the screwed back's edge
  backZ: -1.85,          // [E] its lowest face. The bridges stand 3.3 under it on maker-gallery-3.png, 3.25 here
  backLine: [[20.0, -0.1], [20.0, -0.5], [19.75, -1.0], [19.3, -1.5], [18.8, -1.8], [18.4, -1.85], [17.75, -1.85], [17.55, -1.7]],   // [R] radii, [E] heights: a ring rounded down on its outside
  notches: 8, notchR: 18.35, notchHalf: 1.05,      // [R] eight key notches from the ring's edge in to this radius, at 0, 45, 90... degrees
  engraveR: 18.7,        // [R] the middle of the engraved letters, about 1.0 tall
  backGlassR: 17.55,     // [R]
  backGlassZ: -1.6, backGlassT: 1.3,       // [E]
};
D.moveBottom = D.moveTop - D.moveT;        // the bridges' faces: 1.4
D.lugGap = 2 * D.lugIn;
D.hourZ = D.dialTop + D.hourUp; D.minuteZ = D.dialTop + D.minuteUp; D.subFloor = D.dialTop - D.subDeep; D.secondZ = D.subFloor + D.secondUp;

/** The lug's outer line at y: x and height. The side face hangs from it, the top falls gently inward from it. */
export const lugEdge = (y) => {
  const over = y - (D.lugTip - D.tipRound), r = D.tipRound;
  const x = curve(D.lugOut, y) - (over > 0 ? r - Math.sqrt(Math.max(0, r * r - over * over)) : 0);
  return [x, curve(D.lugTop, y)];
};
export const lugFoot = (y) => curve(D.lugFoot, y);

const dome = (rise, R) => { const S = (R * R + rise * rise) / (2 * rise); return (r) => Math.sqrt(Math.max(0, S * S - r * r)) - (S - rise); };
const over = dome(D.glassTop - D.glassEdge, D.glassR), under = dome(D.glassTop - D.glassEdge - 0.15, D.glassR);
/** The crystal's outer and inner faces at a distance r from the middle. */
export const glassOut = (r) => D.glassEdge + over(r);
export const glassIn = (r) => D.glassEdge - D.glassT + 0.15 + under(r);

/** Returns a list of failures, empty when every check holds. */
export function checkDims(d = D) {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (v, w, by, what) => need(Math.abs(v - w) <= by, `${what} is ${v.toFixed(2)}, not ${w}`);
  // the maker's four figures
  near(d.glassTop - d.backZ, d.thick, 0.05, 'thickness over the crystal');
  near(2 * Math.max(...d.bezelLine.map((p) => p[0])), d.caseD, 0.02, 'the bezel');
  near(2 * d.lugTip, d.lugToLug, 0.02, 'lug to lug');
  near(2 * d.lugIn, d.lugWidth, 0.15, 'the gap between the lugs');
  // the stack: movement over the back's glass, dial on the movement, hands under the crystal
  need(d.moveBottom - (d.backGlassZ + d.backGlassT) >= 0.8, `the movement has no room over the back's glass for its wheels and cock (${(d.moveBottom - d.backGlassZ - d.backGlassT).toFixed(2)})`);
  near(d.dialTop - d.dialT, d.moveTop, 0.02, "the dial's underside against the movement's face");
  need(d.subDeep < d.dialT - 0.1, 'the small seconds is sunk through the dial');
  need(d.hourUp >= 0.3, 'the hour hand touches the dial');
  need(d.minuteUp - d.hourUp - d.hourT >= 0.1, 'the hour and minute hands have no air between them');
  need(d.subFloor + d.secondUp + d.secondT + 0.1 <= d.dialTop + d.hourUp, 'the hour hand runs into the seconds hand');
  need(glassIn(0) - (d.dialTop + d.pinTop) >= 0.2, 'the hands touch the crystal');
  need(glassIn(d.minuteLen) - (d.minuteZ + d.minuteT) >= 0.2, "the minute hand's tip touches the crystal");
  need(d.hourLen < d.minuteLen && d.minuteLen < d.rehautR - 0.5 && d.secondLen < d.subOut, 'the hands are out of order');
  // heights and radii in order
  const up = [d.backZ, d.backGlassZ, d.underZ, d.moveBottom, d.dialTop - 0.41, d.bezelFoot, d.dialTop, d.glassEdge, d.glassTop];
  need(up.every((v, i) => i === 0 || v > up[i - 1]), 'the heights of the case are out of order');
  need(d.trackOut < d.glassR && d.glassR < d.rehautR && d.rehautR < d.dialR && d.dialR < d.bandR && d.bandR < d.bezelR, 'the radii of the head are out of order');
  need(d.backGlassR < d.notchR && d.notchR < d.backR && d.backR < d.bandR && d.backGlassR < d.moveR, 'the radii of the back are out of order');
  need(-d.subY + d.subEdge < d.trackIn, 'the small seconds runs into the minute track');
  // the lugs, the crown and the bars
  for (let y = 13; y <= d.lugTip; y += 0.5) {
    const [x, z] = lugEdge(y);
    need(z > lugFoot(y) + 0.3, `the lug is upside down at y ${y}`);
    need(x > d.lugIn + 0.3, `the lug has no width at y ${y}`);
  }
  const crownR = Math.max(...d.crownLine.map((p) => p[1]));
  need(d.crownZ + crownR < d.bezelFoot + 0.3 && d.crownZ - crownR > -0.45, 'the crown does not fit between bezel and back');
  need(d.barZ - d.barR > lugFoot(d.barY) + 0.3 && d.barZ + d.barR < lugEdge(d.barY)[1] - 0.3, 'the spring bar is not inside the lug');
  return bad;
}

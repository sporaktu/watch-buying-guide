// Shared dimensions of the Casio Vintage ABL-100, mm. Sources and how each was measured: research/watch3d/casio-abl-100.md.
// [M] maker, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the resin case, where the steel back is
// screwed on. No three.js here: node loads this file to run checkDims().

/** A quarter of an outline, from 3 o'clock round to 12, mirrored to the whole: anticlockwise [x, y], closed (the first point is not repeated).
 *  cuts: how many times its corners are cut to make a smooth line; 0 keeps the quarter as it is, with its corners. */
export function round4(quarter, cuts = 2) {
  const q = cuts ? smooth(quarter, cuts) : quarter, last = q.length - 1, out = [];
  const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-6, put = (p) => { if (!out.length || !same(p, out[out.length - 1])) out.push(p); };
  for (let i = 0; i <= last; i++) put(q[i]);
  for (let i = last; i >= 0; i--) put([-q[i][0], q[i][1]]);
  for (let i = 0; i <= last; i++) put([-q[i][0], -q[i][1]]);
  for (let i = last; i >= 0; i--) put([q[i][0], -q[i][1]]);
  if (same(out[0], out[out.length - 1])) out.pop();
  return out;
}
/** Cuts the quarter's corners n times over (Chaikin), which never bends the line the wrong way: level at 12 and upright at 3. */
function smooth(q, n) {
  let p = [[q[1][0], -q[1][1]], ...q, [-q[q.length - 2][0], q[q.length - 2][1]]];
  for (let k = 0; k < n; k++) p = p.slice(1).flatMap((b, i) => [0.25, 0.75].map(t => [p[i][0] + (b[0] - p[i][0]) * t, p[i][1] + (b[1] - p[i][1]) * t]));
  p = p.filter(([x, y]) => x > 1e-6 && y > 1e-6);
  return [[p[0][0], 0], ...p, [0, p[p.length - 1][1]]];
}

// Outlines as quarters, traced on Casio's three-quarter picture of the ABL-100WE-1A laid flat at each one's own height [R]. The mean of the
// four quarters, which agreed to 0.05.
export const LINE = {
  white: [[13.99, 0], [13.98, 2.46], [13.94, 3.73], [13.88, 5.05], [13.80, 6.16], [13.62, 7.24], [13.23, 8.27], [12.69, 9.22], [12.12, 10.17], [11.53, 11.14], [10.77, 11.96], [9.58, 12.26], [8.31, 12.32], [5.79, 12.43], [3.35, 12.49], [0, 12.52]],   // the thin line's middle; it is 0.17 wide
  ringIn: [[14.47, 0], [14.44, 2.55], [14.41, 3.86], [14.36, 5.23], [14.26, 6.36], [14.06, 7.47], [13.64, 8.52], [13.08, 9.50], [12.49, 10.48], [11.88, 11.47], [11.09, 12.31], [9.95, 12.73], [8.62, 12.78], [6.01, 12.88], [3.47, 12.95], [0, 13.0]],
  ringOut: [[14.85, 0], [14.81, 2.61], [14.78, 3.96], [14.72, 5.36], [14.62, 6.52], [14.39, 7.65], [13.96, 8.72], [13.39, 9.73], [12.79, 10.73], [12.16, 11.74], [11.35, 12.60], [10.20, 13.06], [8.86, 13.14], [6.18, 13.25], [3.57, 13.31], [0, 13.36]],
  glass: [[15.68, 0], [15.66, 2.76], [15.62, 4.19], [15.55, 5.66], [15.42, 6.87], [15.14, 8.05], [14.67, 9.17], [14.06, 10.25], [13.42, 11.35], [12.74, 12.35], [11.85, 13.12], [10.65, 13.60], [9.28, 13.74], [6.60, 13.85], [3.40, 13.92], [0, 13.95]],   // the glass's edge and the bezel's inner one
  // the bezel's outer edge. Straight at 12, a sharp corner there, straight down the slant, then round into the side
  bezel: [[17.18, 0], [17.16, 3.02], [17.11, 4.58], [17.0, 6.19], [16.75, 7.46], [16.36, 8.70], [15.83, 9.89], [15.20, 11.04], [12.56, 15.50], [0, 15.50]],
};

export const D = {
  // over all
  length: 41.6, width: 37.9, thick: 8.2,   // [M]
  // heights. Casio gives only the whole; the rest from the three solved cameras [R], good to 1 mm, fitted to 8.2
  backZ: -0.95,       // [E] the raised disc of the steel back, the lowest point
  frameZ: -0.35,      // [E] the back's flat frame
  lugLow: -0.85,      // [E] the underside of the lugs
  plateZ: 6.35,       // [R] the face of the printed plate
  lcdZ: 4.75,         // [R] the liquid crystal: 1.6 under the plate, where Casio's two pictures agree on every digit
  groundZ: 4.45,      // [E] the reflector behind it; the gap throws the digits' faint shadow
  glassUnder: 6.60,   // [E]
  glassZ: 7.25,       // [M] with backZ, 8.2
  bezelIn: 7.05,      // [E] the bezel at the glass's edge
  bezelZ: 6.52,       // [R] its outer edge
  chamferZ: 5.25,     // [E] the foot of the slope outside the bezel, at the sides
  shelfZ: 4.55,       // [E] the ledge under it, out to the wall
  grooveZ: 4.75,      // [R] the groove between the two strips
  lugZ: 2.23,         // [R] the strips' lower edge, at the lug's end
  guardZ: 4.35,       // [E] the top of a guard
  // the strips at 12 and 6: [half the width, y] at the bezel's edge, the groove and the lug's end
  stripA: [12.56, 15.50], stripB: [12.31, 17.64], stripC: [11.07, 20.80],   // [R]; 20.8 is half of [M] 41.6
  groove: 0.10,       // [R] how wide the dark line between them is
  // the body, seen from the front: half its width between the guards, and the outline below the ledge from the guard to the lug
  bodyX: 18.45,       // [R]
  body: [[18.45, 0], [18.45, 6.0], [17.95, 7.9], [17.0, 9.75], [13.25, 16.5], [12.45, 18.4], [11.2, 20.80]],   // [R] front and back pictures
  bodyLow: [[17.6, 0], [17.6, 6.0], [17.1, 7.9], [16.25, 9.75], [12.65, 16.4], [11.9, 18.3], [10.85, 20.75]],   // [R] the same at the underside: the wall leans in
  notchX: 9.05,       // [R] half the 18 mm between the lugs
  notchY: 17.55,      // [R] back picture: the case's end behind the spring bar
  // the guards round the buttons, mirrored four times
  guard: { x: 18.95, y0: 3.3, y1: 9.75, step: 0.5, round: 2.2 },   // [R], [M] 37.9 across
  // the buttons
  btnY: 6.04, btnZ: 2.55, btnR: 1.22, btnX: 19.9,   // [R]
  btnAt: { adjust: [-1, 1], light: [1, 1], mode: [-1, -1], search: [1, -1] },   // [M] manual: A, B, C, D
  btnTravel: 0.4,     // [E]
  hole: { y: 19.27, z: 0.35, r: 0.55 },   // [R] the spring bar's hole through the lug
  // the window in the plate: straight sides, the corners cut
  window: { x: 10.12, y1: 6.68, y0: -6.88, cutX: 1.20, cutY: 1.20, r: 0.35 },   // [R]
  // the steel back, seen from behind with 12 up (its x is mirrored). 18.15 pixels a mm on Arno Welzel's picture
  back: { x: 17.07, y: 17.2, corner: [[17.07, 0], [17.07, 5.6], [16.7, 7.8], [15.7, 9.75], [12.1, 16.3], [10.6, 17.2], [0, 17.2]], discR: 15.15, stepR: 15.75, screw: [9.95, 15.35], screwR: 1.2 },   // [R]
};

/** The two strips' face: its height at y, from the bezel's edge to the end of the lug. */
export const stripZ = (y) => {
  const a = Math.abs(y), [y0, y1, y2] = [D.stripA[1], D.stripB[1], D.stripC[1]];
  return a <= y1 ? D.bezelZ + (D.grooveZ - D.bezelZ) * (a - y0) / (y1 - y0) : D.grooveZ + (D.lugZ - D.grooveZ) * (a - y1) / (y2 - y1);
};
/** The window's outline, anticlockwise from the lower right, for roundPoly: [x, y, r]. d grows it. */
export const windowLine = (d = 0) => {
  const { x, y0, y1, cutX, cutY, r } = D.window, X = x + d, A = y0 - d, B = y1 + d, u = cutX + d * 0.6, v = cutY + d * 0.6;
  return [[X, A + v, r], [X, B - v, r], [X - u, B, r], [-X + u, B, r], [-X, B - v, r], [-X, A + v, r], [-X + u, A, r], [X - u, A, r]];
};

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, far = (l) => Math.max(...l.map(p => p[0]));
  need(Math.abs(D.glassZ - D.backZ - D.thick) < 0.05, `thickness is ${(D.glassZ - D.backZ).toFixed(2)}, not ${D.thick}`);
  need(Math.abs(2 * D.stripC[1] - D.length) < 0.05, `lug to lug is ${(2 * D.stripC[1]).toFixed(2)}, not ${D.length}`);
  need(Math.abs(2 * D.guard.x - D.width) < 0.05, `width over the guards is ${(2 * D.guard.x).toFixed(2)}, not ${D.width}`);
  const up = ['backZ', 'lugLow', 'frameZ', 'lugZ', 'groundZ', 'lcdZ', 'plateZ', 'glassUnder', 'glassZ'];
  for (let i = 1; i < up.length; i++) need(D[up[i]] > D[up[i - 1]], `${up[i]} is not above ${up[i - 1]}`);
  need(D.bezelIn < D.glassZ && D.bezelIn > D.bezelZ && D.bezelZ > D.chamferZ && D.chamferZ > D.shelfZ && D.shelfZ > D.guardZ, 'the bezel, its slope, the ledge and the guards are not in order');
  const L = Object.keys(LINE);
  for (let i = 1; i < L.length; i++) {
    need(far(LINE[L[i]]) > far(LINE[L[i - 1]]) + 0.2, `the outline ${L[i]} is not outside ${L[i - 1]} at 3 o'clock`);
    const top = (n) => LINE[n][LINE[n].length - 1][1]; need(top(L[i]) > top(L[i - 1]) + 0.2, `the outline ${L[i]} is not outside ${L[i - 1]} at 12`);
  }
  need(D.glassUnder - D.plateZ >= 0.2, `only ${(D.glassUnder - D.plateZ).toFixed(2)} between the plate and the glass`);
  need(D.lcdZ - D.groundZ >= 0.02 && D.lcdZ < D.plateZ - 0.3, 'the display is not between the reflector and the plate');
  need(D.btnZ + D.btnR < D.guardZ - 0.3 && D.btnZ - D.btnR > 0.3, 'a button does not fit the height of its guard');
  need(D.btnY - D.btnR > D.guard.y0 + D.guard.step && D.btnY + D.btnR < D.guard.y1 - 1, 'a button is not within its guard');
  need(D.btnX > D.guard.x + D.btnTravel + 0.3, 'a button pressed in would sink into its guard');
  const fall = (a, b, za, zb) => Math.atan2(za - zb, b - a) * 180 / Math.PI;
  for (const [n, s] of [['upper', fall(D.stripA[1], D.stripB[1], D.bezelZ, D.grooveZ)], ['lower', fall(D.stripB[1], D.stripC[1], D.grooveZ, D.lugZ)]]) need(Math.abs(s - 39.5) < 2, `the ${n} strip falls ${s.toFixed(1)} degrees, not about 40`);
  need(D.hole.z - D.hole.r > D.lugLow + 0.3 && D.hole.y < D.stripC[1] - D.hole.r - 0.3, 'the spring bar is not inside the lug');
  need(D.back.x < D.bodyLow[0][0] && D.back.discR < D.back.stepR && D.back.stepR < D.back.x, 'the back does not fit the case');
  return bad;
}

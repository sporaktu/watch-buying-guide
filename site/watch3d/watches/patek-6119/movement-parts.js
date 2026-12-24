// The calibre 30-255 PS as plain numbers: outlines, axes, wheels, screws, stripes and lettering. No three.js, so node can check it.
// Axes: mm from the movement's middle (the centre pinion, which carries the hands), x right and y up AS THE BACK SHOWS IT with 12 up, so
// the crown's stem comes in from the LEFT (-x) and the seconds hand's wheel is straight below the middle. h is the height towards the
// glass back: 0 at the bridges' faces, negative into the watch. In the watch's own axes that is (-x, y) and z = D.moveBottom - h.
//
// [R] read off the maker's picture of the calibre (44.82 px a mm; its bridges' faces stand 0.05 right and 0.2 above the plate's middle,
// the camera's angle, which is taken out here) and laid back over it: every bridge's edge falls within 0.05. The centre jewel then falls
// on (0, 0) and the seconds' on y -7.53, which is where the front picture has the seconds hand (-7.54).
// The LETTERING is not the calibre picture's: on that later movement (no. 7578515) PATEK PHILIPPE stands the other way up. It is read off
// the maker's picture of the 6119R's own back (39.4 px a mm, no. 7205756), and SJX's photographs of a 6119R (no. 7250598) agree with it.
// [M] maker, [E] estimate.
export const DEG = Math.PI / 180;

export const RIM = 15.15;     // [R] the bridges' outer edge; [M] 15.2 is the room inside the case

/** The six bridges [M]. Each is a closed outline, clockwise or not as traced: a list of runs of points; two runs meet in a SHARP corner
 *  (the pointed horns of the bevels), points inside a run are on a smooth curve, 'rim' goes on along the circle RIM to the next run.
 *  The outline is the bevel's outer, lower edge. */
export const BRIDGES = {
  A: [   // over the left barrel
    [[-2.42, 15], [-2.05, 14.45], [-1.65, 13.77], [-1.25, 13], [-0.9, 12.22], [-0.55, 11.35], [-0.3, 10.6], [-0.12, 9.8], [0, 9], [0.07, 8.2], [0.08, 7.4], [0.03, 6.5], [-0.05, 5.75], [-0.2, 4.95], [-0.45, 4.1], [-0.8, 3.2], [-1.17, 2.42], [-1.65, 1.58], [-2.15, 0.83], [-2.65, 0.1], [-2.91, -0.28]],
    [[-2.91, -0.28], [-3.35, -0.12], [-3.85, -0.04], [-4.35, -0.01], [-4.85, -0.07], [-5.35, -0.2], [-5.95, -0.47], [-6.45, -0.8], [-6.95, -1.25], [-7.45, -1.85], [-7.85, -2.5], [-8.15, -3.18], [-8.35, -3.9], [-8.41, -4.5], [-8.35, -5.1], [-8.2, -5.65]],
    [[-8.2, -5.65], [-8.65, -6.3], [-9.15, -7.1], [-9.75, -8.15], [-10.25, -9.15], [-10.6, -9.95], [-10.87, -10.65]],
    'rim',
    [[-12.45, 8.66], [-11.65, 8.78], [-10.85, 9.05], [-10.15, 9.4], [-9.45, 9.87], [-8.85, 10.45], [-8.25, 11.17], [-7.8, 11.9], [-7.45, 12.65], [-7.2, 13.35]],
    'rim'],
  B: [   // over the right barrel and the winding wheel between the two
    [[-1.48, 15.1], [-1.05, 14.35], [-0.65, 13.6], [-0.25, 12.73], [0.05, 11.93], [0.35, 11], [0.57, 10.1], [0.75, 9.2], [0.85, 8.3], [0.88, 7.4], [0.87, 6.7], [0.93, 6.35], [1.1, 6], [1.4, 5.7], [1.8, 5.52], [2.05, 5.42], [2.25, 5.2], [2.3, 4.9], [2.2, 4.5], [2, 3.9], [1.88, 3.3], [1.83, 2.6], [1.85, 1.8], [1.95, 1], [2.15, 0.15], [2.45, -0.6], [2.85, -1.3], [3.35, -1.95], [3.95, -2.53], [4.65, -3.02], [5.35, -3.37], [6.05, -3.6], [6.75, -3.73], [7.45, -3.88], [8.05, -4.1], [8.65, -4.45], [9.25, -4.92]],
    [[9.25, -4.92], [10.45, -4.7], [11.45, -4.52], [12.75, -4.27], [13.75, -4.02], [14.68, -3.75]],
    'rim',
    [[15.1, 0.68], [14.55, 1.2], [13.95, 1.8], [13.45, 2.55], [13.1, 3.3], [12.9, 4.1], [12.8, 4.9], [12.82, 5.7], [12.9, 6.5], [13, 7], [13.15, 7.52]],
    'rim',
    [[4.97, 14.22], [4.92, 13.75], [4.7, 13.35], [4.3, 13], [3.8, 12.85], [3.25, 12.95], [2.85, 13.3], [2.6, 13.8], [2.6, 14.3], [2.8, 14.88]],
    'rim'],
  C: [   // over the centre pinion
    [[-1.18, -0.1], [-1.1, 0.42], [-0.75, 0.9], [-0.4, 1.13], [0, 1.22], [0.45, 1.13], [0.8, 0.92], [1.05, 0.55], [1.25, 0], [1.5, -0.7], [1.95, -1.6], [2.55, -2.4], [3.25, -3.1], [4.05, -3.65], [5.02, -4.13]],
    [[5.02, -4.13], [4.25, -4.3], [3.55, -4.6], [3.05, -4.9], [2.63, -5.25]],
    [[2.63, -5.25], [2.25, -4.9], [1.75, -4.55], [1.15, -4.28], [0.55, -4.15], [0.25, -4.18]],
    [[0.25, -4.18], [0.15, -3.8], [0.17, -3.4], [0.3, -3], [0.33, -2.4], [0.25, -1.9], [0.05, -1.5], [-0.25, -1.15], [-0.65, -0.9], [-1, -0.55]]],
  D: [   // over the second and third wheels
    [[-4.05, -3.15], [-4.6, -3.25], [-5.05, -3.55], [-5.65, -4.1], [-6.25, -4.7], [-6.95, -5.4], [-7.55, -6.1], [-8.15, -6.9], [-8.75, -7.9], [-9.25, -8.9], [-9.65, -9.9], [-10.03, -11.15]],
    'rim',
    [[-9.1, -12.28], [-8.8, -11.8], [-8.35, -11.4], [-7.85, -11.22], [-7.3, -11.35], [-6.9, -11.7], [-6.7, -12.2], [-6.85, -12.8], [-7.3, -13.4]],
    'rim',
    [[-2.65, -14.95], [-2.83, -14.1], [-2.9, -13.1], [-2.87, -12.1], [-2.8, -11.1], [-2.65, -10.1], [-2.5, -9.4], [-2.37, -8.9], [-2.35, -8.5], [-2.45, -8], [-2.65, -7.55], [-3, -7.25], [-3.35, -7.08], [-3.55, -6.85], [-3.6, -6.5], [-3.45, -6.05], [-3.2, -5.6], [-2.9, -5.1], [-2.75, -4.6], [-2.75, -4.1], [-2.95, -3.6], [-3.4, -3.27]]],
  E: [   // over the fourth and escape wheels
    [[0.05, -6.35], [-0.45, -6.47], [-0.9, -6.8], [-1.15, -7.3], [-1.35, -8.1], [-1.6, -9], [-1.8, -10], [-1.95, -11.1], [-2.02, -12.2], [-1.98, -13.2], [-1.85, -14.2], [-1.7, -15.03]],
    'rim',
    [[5.15, -14.23], [4.7, -13.75], [4.25, -13.32]],
    [[4.25, -13.32], [3.65, -13.05], [3.05, -12.65], [2.55, -12.15], [2.15, -11.6], [1.95, -11.2], [1.85, -10.7], [1.7, -10.3], [1.3, -10], [1.07, -9.7], [1, -9.2], [1.03, -8.6], [1.15, -8.1], [1.23, -7.7], [1.15, -7.2], [0.9, -6.75], [0.55, -6.45]]],
  F: [   // over the balance
    [[12.4, -5.33], [11.35, -5.6], [10.15, -5.83], [8.95, -6.18], [7.95, -6.5], [6.95, -6.8], [5.95, -7], [5.35, -7.15], [4.85, -7.4], [4.45, -7.8], [4.15, -8.3], [4.02, -8.9], [4.07, -9.4], [4.25, -9.85], [4.5, -10.2]],
    [[4.5, -10.2], [4.67, -9.98], [5.25, -10.1], [5.85, -10.17], [6.45, -10], [6.85, -9.7], [7.15, -9.4], [7.45, -9.22], [7.95, -9.25], [8.65, -9.55], [9.35, -9.95], [10.05, -10.45], [10.62, -10.9]],
    'rim',
    [[13.65, -6.65], [12.95, -6.35], [12.6, -6], [12.42, -5.7]]],
};
/** How wide the polished bevel is, by bridge [R]: about 0.16 to 0.2 along the inner edges, 0.08 along the rim. Rounded, not flat (SJX's macros). */
export const BEVEL = { inner: 0.18, rim: 0.08, drop: 0.16 };

/** Jewels in the bridges [R]: at, the stone's radius, the polished countersink's outer radius, the pivot's radius; gold: a gold ring round the stone. */
export const JEWELS = {
  barrelLeft: { at: [-5.45, 6.08], r: 0.75, sink: 0.91, pivot: 0.3 },
  barrelRight: { at: [7.82, 2.28], r: 0.75, sink: 0.91, pivot: 0.3 },
  winding: { at: [1.85, 6.5], r: 0.6, sink: 0.76, pivot: 0.23 },
  centre: { at: [0, 0], r: 0.79, sink: 0.95, pivot: 0.28 },
  second: { at: [-4.05, -4.48], r: 0.75, sink: 0.94, pivot: 0.19 },
  third: { at: [-3.6, -8.4], r: 0.7, sink: 0.87, pivot: 0.15 },
  fourth: { at: [0.02, -7.53], r: 0.6, sink: 0.76, pivot: 0.13 },
  escape: { at: [0.8, -10.95], r: 0.55, sink: 0.79, pivot: 0, gold: 0.64 },     // capped: no pivot shows; the only gold chaton
  balance: { at: [5.82, -8.85], r: 0.48, sink: 0.96, pivot: 0, gold: 0.8 },     // the shock setting: gold rim, steel lyre spring with three lobes
  pallet: { at: [3.27, -9.98], r: 0.3, sink: 0.36, pivot: 0.07 },               // in its own small steel-grey bridge, low down
};

/** Bridge screws [R]: at, and the slot's direction in degrees anticlockwise from +x. Head radius 0.74 with a chamfered rim, slot 0.17 wide, countersink 0.89. */
export const SCREW = { r: 0.74, sink: 0.89, slot: 0.17 };
export const SCREWS = [
  { at: [-2.92, 13.77], deg: 5 }, { at: [-12.93, 5.53], deg: -65 }, { at: [-9.62, -5.3], deg: -42 },
  { at: [0.45, 14.02], deg: 90 }, { at: [4.8, 9.65], deg: -45 }, { at: [13.78, -2.9], deg: 72 },
  { at: [1.5, -2.95], deg: 33 },
  { at: [-8.0, -9.8], deg: -75 }, { at: [-3.97, -13.5], deg: 73 },
  { at: [-0.75, -14.07], deg: -5 }, { at: [2.82, -13.8], deg: -30 },
  { at: [11.7, -7.3], deg: 2 },
];
/** The three screws that hold the movement in the case, in notches of the bridges, on the plate's level [R] both pictures. */
export const CASING = [{ at: [3.7, 13.85], deg: -25 }, { at: [13.5, -5.5], deg: -20 }, { at: [-7.87, -12.35], deg: -25 }];      // slots as in both of the maker's pictures of the watch's back

/** Small things in bridge A and F [R]: polished pins in rings, a small screw by the stem, the kidney-shaped opening with the click's pin. */
export const PINS = [{ at: [-9.71, -0.45], r: 0.2, sink: 0.3 }, { at: [10.55, -6.28], r: 0.27, sink: 0.33 }, { at: [11.08, -9.53], r: 0.27, sink: 0.33 }];
export const STEMSCREW = { at: [-14.25, -2.0], r: 0.33, sink: 0.45 };
export const KIDNEY = { from: [-13.72, 2.82], to: [-12.95, 1.95], r0: 0.4, r1: 0.4, pin: [-12.95, 1.95], pinR: 0.27 };   // r: half its width at each end

/** Wheels [R]: at, the teeth's tip radius, the number of teeth. The fourth turns once a minute with the seconds hand; it and the third
 *  stand to each other as 1 to 8, the escape wheel turns 12 times a minute. Which way each turns, seen from the back, is dir. */
export const WHEELS = {
  barrelLeft: { at: [-5.45, 6.08], tip: 6.64, root: 6.15, teeth: 106, cover: 5.9 },     // the cover: gold with a fine spiral brushing, raised over the teeth
  barrelRight: { at: [7.82, 2.28], tip: 6.64, root: 6.15, teeth: 106, cover: 5.9 },
  winding: { at: [1.85, 6.5], tip: 3.02, root: 2.62, teeth: 40, spokes: 5 },            // meshes with both ratchet wheels, over the barrels
  ratchet: { tip: 4.55 },                                                                // one on each barrel, under the bridges, all but hidden
  centre: { at: [0, 0], tip: 1.68, root: 1.3, teeth: 24 },                                      // steel pinion, both barrels drive it
  intermediate: { at: [-1.67, -2.65], tip: 1.74, root: 1.4, teeth: 26, ring: 0.97 },     // under the second wheel; a grey ball-bearing ring in it
  second: { at: [-4.05, -4.48], tip: 3.48, root: 3.2, rim: 2.86, teeth: 75, spokes: 5, hub: 2.2 },
  third: { at: [-3.6, -8.4], tip: 3.3, root: 3.05, rim: 2.75, teeth: 88, spokes: 5 },    // over the second and the fourth
  fourth: { at: [0.02, -7.53], tip: 3.32, root: 3.12, rim: 2.8, teeth: 96, spokes: 5 },  // under the balance
  escape: { at: [0.8, -10.95], tip: 2.4, teeth: 20 },
};
/** The Gyromax balance [R]: rim, four arms, a turning weight on each arm's end. Zero is the angle of the first arm in the pictures. */
export const BALANCE = { at: [5.82, -8.85], outer: 4.18, inner: 3.66, arms: [66, 155, 245, 335], weightAt: 3.22, weightR: 0.43, hz: 4, swing: 270 };

/** Geneva stripes [R]: straight, at 47 degrees, one pattern straight on across all six bridges. Measured across them (p = -x sin + y cos),
 *  a crisp line every 3.02 mm at p = 0.0, 3.0, 6.05 ... ; just above a line the metal is lightest, stays so for a third of the stripe, then
 *  falls smoothly to its darkest just under the next line. tone: brightness 0 to 1 along a stripe from one line up to the next.
 *  Over it lie fine bowed scratches at about 100 degrees where light, leaning to the stripe's own direction where dark. */
export const STRIPES = { deg: 47, pitch: 3.02, phase: 0.0,
  tone: [[0, 1], [0.35, 0.99], [0.45, 0.93], [0.55, 0.86], [0.65, 0.75], [0.75, 0.6], [0.85, 0.46], [0.93, 0.25], [1, 0.0]], light: 228, dark: 168, scratch: 100 };

/** Engravings, cut and filled with gold: [R] the 6119R's own back; every word was fitted to the picture by itself and lands within 0.03.
 *  cap: height of the capitals. The letters are lettering.js's (cutLine makes the strokes).
 *  at, turn: a straight line, its middle, how far it is turned (180: upside down with 12 up); x: its letters' own places.
 *  words: [word, its middle in degrees anticlockwise from +x, degrees from letter to letter, radius], round `middle`, tops to the middle, leaning by `lean`. */
export const ENGRAVED = [
  { text: 'PATEK PHILIPPE', at: [7.82, -0.815], cap: 0.72, turn: 180, stroke: 0.15, x: [11.58, 10.97, 10.36, 9.75, 9.15, 0, 7.88, 7.32, 6.78, 6.27, 5.76, 5.25, 4.68, 4.05] },
  { text: 'GENEVE', at: [7.81, 0.52], cap: 0.52, width: 2.96, turn: 180, stroke: 0.1 },
  { text: 'SWISS', at: [7.8, 4.07], cap: 0.44, width: 1.98, turn: 180, stroke: 0.095 },
  { words: [['ADJUSTED', 121.33, 2.211, 11.101], ['TO', 134.78, 2.24, 11.154], ['HEAT', 143.92, 2.21, 11.151], ['COLD', 155.18, 2.122, 11.121], ['ISOCHRONISM', 173.53, 2.135, 11.126]], cap: 0.41, stroke: 0.09 },
  { words: [['AND', 115.31, 1.757, 11.928], ['SIX', 122.24, 1.49, 11.921], ['6', 127.52, 1.724, 11.92], ['POSITIONS', 137.58, 1.557, 11.92], ['TWENTY-SEVEN', 157.21, 1.671, 11.931], ['27', 170.84, 1.596, 11.948], ['JEWELS', 180.05, 1.783, 11.918]], cap: 0.4, stroke: 0.09 },
  { words: [['30-255', 202.09, 2.695, 13.805]], cap: 0.78, stroke: 0.15 },
  { words: [['7205756', 153.17, 0.688, 40.014]], middle: [25.255, -26.116], lean: -3.9, cap: 0.42, stroke: 0.09 },
];
/** The Patek Philippe Seal: a shield with its roof's point at y0 and its foot's at y1, upside down like the words by it. */
export const SEAL = { at: [7.83, 6.26], h: 2.88, w: 2.42, turn: 180 };
/** On the balance bridge: F and S with a line each, the regulating mark (a ring with a slit weight in it) and two arrows [R]. */
export const REGULATE = { F: [9.69, -6.63], S: [7.9, -7.51], lineF: [[8.93, -6.6], [9.33, -7.29]], lineS: [[8.15, -6.92], [8.55, -7.57]], ring: { at: [9.13, -8.0], r: 0.53, inner: 0.2 },
  arrows: [{ line: [[9.35, -8.92], [9.75, -8.75], [10.05, -8.35]], tip: [10.1, -8.15], cross: [[9.63, -8.6], [9.62, -9.2]] }, { line: [[9.05, -8.95], [8.65, -8.75], [8.4, -8.55]], tip: [8.27, -8.42], cross: [[8.82, -8.65], [8.78, -9.3]] }], cap: 0.4, stroke: 0.09 };
/** Which way up F, S and the ring stand: read them off the picture, they lean with the bridge. */

/** Heights h of what shows, highest first [E], from SJX's diagram of the calibre and which part passes over which in its macros [P]. */
export const H = { bridge: 0, bridgeUnder: -0.42, winding: [-0.46, -0.62], third: [-0.5, -0.64], second: [-0.72, -0.86], balance: [-0.5, -0.86], ratchet: [-0.46, -0.6],
  barrelCover: -0.66, barrel: [-0.74, -1.75], intermediate: [-0.95, -1.2], centre: [-0.5, -1.7], fourth: [-0.98, -1.1], escape: [-1.2, -1.32], lever: [-1.15, -1.3], plate: -1.75, casing: -0.62 };

/** Bridges whose outline starts in the middle of a curve; the others start in a corner. */
const ROUND = { C: true, D: true, E: true };

/** Points along a bridge's outline, about step apart: [{ x, y, corner, rim }]. corner: a sharp corner is at this point; rim: on the circle RIM. */
export function outlineOf(key, step = 0.12) {
  const runs = BRIDGES[key].map((r) => r), out = [], n = runs.length, first = runs[0], last = runs[n - 1], shut = last !== 'rim', round = ROUND[key];
  if (shut) runs[n - 1] = [...last, first[0]];
  const put = (x, y, corner, rim) => { const r = Math.hypot(x, y), k = r > RIM ? RIM / r : 1; out.push({ x: x * k, y: y * k, corner, rim }); };
  const smooth = (p, before, after) => {   // Catmull-Rom through the points, even steps
    const q = [];
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i - 1] || before || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || after || p[i + 1], m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      const f = (t, u, v, w, z) => 0.5 * (2 * v + (w - u) * t + (2 * u - 5 * v + 4 * w - z) * t * t + (3 * v - u - 3 * w + z) * t * t * t);
      for (let j = 0; j < m; j++) q.push([f(j / m, a[0], b[0], c[0], d[0]), f(j / m, a[1], b[1], c[1], d[1])]);
    }
    return q;   // without the last point: the next run, or the start, brings it
  };
  runs.forEach((r, i) => {
    if (r === 'rim') {
      const p = runs[i - 1], a = p[p.length - 1], next = runs[i + 1] || first, b = next[0], t0 = Math.atan2(a[1], a[0]); let t1 = Math.atan2(b[1], b[0]);
      while (t1 > t0 + Math.PI) t1 -= 2 * Math.PI; while (t1 < t0 - Math.PI) t1 += 2 * Math.PI;
      const m = Math.max(2, Math.round(Math.abs(t1 - t0) * RIM / step));
      for (let j = 0; j < m; j++) { const t = t0 + (t1 - t0) * j / m; put(RIM * Math.cos(t), RIM * Math.sin(t), j === 0, true); }
    } else {
      const start = i === 0 && round, end = i === n - 1 && round;
      smooth(r, start ? last[last.length - 1] : null, end ? first[1] : null).forEach((q, j) => put(q[0], q[1], j === 0 && !start, false));
    }
  });
  return out;
}

/** Everything the pictures and the gearing both say, checked: returns a list of failures. */
export function checkMovement() {
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), W = WHEELS, J = JEWELS;
  const gears = [['barrelLeft', 'centre', 0.3], ['barrelRight', 'centre', 0.3]];
  for (const [a, b, e] of gears) { const d = far(W[a].at, W[b].at), sum = W[a].tip + W[b].tip; need(sum > d && sum - d < e + 0.15, `${a} and ${b}: teeth reach ${sum.toFixed(2)} over ${d.toFixed(2)} between axes`); }
  need(Math.abs(far(J.winding.at, J.barrelLeft.at) - far(J.winding.at, J.barrelRight.at)) < 0.06, 'the winding wheel is not midway between the ratchets');
  need(Math.abs(far(J.fourth.at, [0, -7.54])) < 0.05, 'the fourth wheel is not under the seconds hand');
  for (const k of Object.keys(BRIDGES)) for (const p of outlineOf(k)) need(Math.hypot(p.x, p.y) < RIM + 0.03, `bridge ${k} stands over the rim at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`);
  return [...new Set(bad)];
}

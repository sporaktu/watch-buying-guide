// Outlines of the calibre's dial side, as plain data (no three.js), so work/over.py can lay them over the photographs.
// Seen from the front, mm, dial centre at 0, 0. One export for each height, because a slanted picture shifts deeper parts.
// Heights are the watch's z. Traced on the picture turned square-on at that height; found from 10019, 10034, wa and 10039.
const R = Math.PI / 180;
export const pt = (c, r, deg) => [c[0] + r * Math.cos(deg * R), c[1] + r * Math.sin(deg * R)];
export const arc = (c, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => pt(c, r, a0 + (a1 - a0) * i / n));
export const ring = (c, r, n = 40) => Array.from({ length: n }, (_, i) => pt(c, r, 360 * i / n));
/** Rounds the corners that carry a third number, their radius. Points without one stay sharp. */
export function round(p, steps = 5) {
  const out = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r] = p[i];
    if (!r) { out.push([x, y]); continue; }
    const a = p[(i + n - 1) % n], b = p[(i + 1) % n];
    let ax = a[0] - x, ay = a[1] - y, bx = b[0] - x, by = b[1] - y;
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2;
    if (Math.PI / 2 - half < 0.02) { out.push([x, y]); continue; }
    const d = Math.min(r / Math.tan(half), la * 0.48, lb * 0.48), rr = d * Math.tan(half), m = Math.hypot(ax + bx, ay + by), k = rr / Math.sin(half) / m;
    const cx = x + (ax + bx) * k, cy = y + (ay + by) * k, s = Math.atan2(y + ay * d - cy, x + ax * d - cx);
    let t = Math.atan2(y + by * d - cy, x + bx * d - cx) - s; while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI;
    for (let j = 0; j <= steps; j++) out.push([cx + rr * Math.cos(s + t * j / steps), cy + rr * Math.sin(s + t * j / steps)]);
  }
  return out;
}
// BAR and BAL are AT.barrel and AT.balance of dims.js, repeated so that this file stands alone.
// NOT IN DIMS: plate faces at z 5.8 (main plate), 6.5 (bridge over the train), 4.1 and 4.75 (ledges), 4.9 (ground plate at 5).
const O = [0, 0], BAR = [-0.92, 6.02], BAL = [-1.02, -11.82];

/** z 5.8: the main plate's face. It is one piece: the rim, the barrel bridge with its A, the arms and the plate at 8 to 9. */
export const MAIN = {
  plate: {
    outline: ring(O, 16.85, 160),
    holes: [
      // the barrel seen left of the A, down to the bridge's long arm, and the open place at 9 beside the post
      round([[-1.12, 15.36], [-2.05, 11.4], [-3.25, 6.45, 0.3], [-10.15, 1.85], [-13.45, -0.35, 0.3], [-13.72, 1.0], [-13.62, 3.0, 0.15], [-14.6, 3.7, 0.2], ...arc(O, 15.1, 165, 100, 26)]),
      // inside the A: its foot is an arc round the arbor
      round([[-0.36, 13.45, 0.1], [-1.72, 8.25, 0.3], ...arc(BAR, 1.98, 100, 22, 12), [1.62, 6.42, 0.32], [2.02, 7.1, 0.2], [0.44, 13.45, 0.1], [0.3, 13.75, 0.15], [-0.2, 13.75, 0.15]]),
      // right of the A: the barrel, then the open place at 2 behind the plate that carries the bearing
      round([[1.27, 15.36], ...arc(O, 15.4, 84.5, 69.5, 8), ...arc(BAR, 10.75, 52.5, 21.5, 14), [10.75, 10.28, 0.25], [12.9, 8.3, 0.2], [13.72, 6.9, 0.2], ...arc(O, 15.1, 24, 17.5, 4), [10.6, 3.86], [7.35, 3.2, 0.2], [3.45, 5.3, 0.3], [2.1, 11.4]]),
      // the long three-cornered opening in the arm to 9; its right end lies under the pointed bridge [E]
      round([[-10.35, -0.05, 0.34], [-9.55, -0.42, 0.2], [-7.0, 0.16], [-5.0, 0.5, 0.2], [-4.75, 3.3, 0.3], [-5.3, 3.3, 0.2]]),
      // the lower half: round the centre wheel, the train at 4 to 6, the crescent at 8
      round([...arc(O, 4.05, 58, 188, 40), [-4.35, -1.2, 0.2], [-5.5, -2.2, 0.3], [-8.4, -2.9, 0.3], [-7.7, -5.0, 0.3], [-8.3, -6.4, 0.4], [-10.25, -7.0, 0.4],
        [-11.2, -5.4], [-11.88, -3.95, 0.25], [-12.2, -3.72, 0.2], [-12.5, -3.95, 0.25], [-12.9, -4.95, 0.35], [-12.6, -6.05, 0.3], [-11.9, -7.2], [-11.2, -8.2], [-10.35, -9.3], [-9.65, -10.0, 0.25],
        [-8.6, -10.02, 0.6], [-7.88, -10.65, 0.4], [-7.72, -11.3, 0.3], [-7.3, -11.85, 0.4], [-6.5, -12.2, 0.3], ...arc(O, 15.2, 242, 360, 50), [14.6, 1.0, 0.3], [13.1, 1.0, 0.1], [13.0, 1.56, 0.2], [8.7, 0.8, 0.2], [6.3, 1.4, 0.3], [5.1, 1.95]]),
    ],
  },
};
/** Round holes in the main plate, with what stands in them: a pin's polished end, or nothing. sink: how deep the pin's end lies. */
export const MAIN_HOLES = {
  pin9: { at: [-8.68, -0.92], r: 0.38, pin: 0.3, sink: 0.15 }, pin8: { at: [-13.75, -4.1], r: 0.52, pin: 0.34, sink: 0.6 },
  pin7: { at: [-8.77, -11.05], r: 0.49, pin: 0.33, sink: 0.6 }, small: { at: [-10.7, -2.27], r: 0.24, pin: 0.13, sink: 0.4 },
  post: { at: [-14.56, 2.23], r: 0.6, pin: 0.45, sink: 0.9 }, bearing: { at: [9.36, 11.69], r: 0.64, pin: 0.38, sink: 0.7 },
  three: { at: [10.6, 2.72], r: 0.67 }, half8: { at: [-13.75, -6.95], r: 0.5, blind: true },
};
/** z 4.1: lower ledges beside the barrel. The one at 2 is seen on a single picture [E]. */
export const LOW = {
  left: { outline: round([[-11.42, 8.72], [-11.55, 7.5], ...arc([-11.87, 7.12], 0.42, 42, 312, 16), [-11.6, 6.75], [-11.62, 5.3], [-13.45, 6.36, 0.2], [-14.0, 6.4, 0.35], [-14.75, 4.62, 0.35], [-13.95, 4.1], [-15.6, 3.6], ...arc(O, 16.0, 167, 141, 12), [-11.95, 9.2, 0.35]]) },
  step: { outline: round([[-15.4, 4.4], [-14.6, 4.0], [-13.25, 3.1, 0.15], [-12.85, 2.65, 0.2], [-13.0, 1.0], [-13.1, -0.6], [-15.4, -0.6]]) },
  right: { outline: round([...arc(BAR, 11.05, 21, -9, 12), [15.3, 4.2], ...arc(O, 16.0, 15.5, 42, 12)]), holes: [round([[11.9, 8.85, 0.1], [11.6, 7.2, 0.2], [12.7, 6.6, 0.2], [13.1, 7.7, 0.2]])] },
};
/** z 6.5: the bridge over train and balance, down to its scalloped edge at 6. What the dial's struts cover is joined up [E]. */
export const MIDDLE = {
  bridge: {
    outline: round([[-1.5, -4.02, 0.2], [0.9, -4.1], [2.45, -5.6, 0.4], [2.7, -8.0], [2.6, -9.6, 0.4], [1.85, -10.8, 0.3], [1.85, -12.6, 0.35], [2.3, -13.02, 0.2], [2.78, -13.38, 0.35], [3.2, -12.85, 0.25], [4.12, -12.8, 0.15],
      [4.0, -13.55], [3.42, -14.8], [3.1, -15.35, 0.2], [2.5, -15.45, 0.2], [2.2, -14.5, 0.25], [1.75, -14.12, 0.3], [1.15, -13.92, 0.4], [0.6, -14.28, 0.4], [-0.3, -14.68, 0.8], [-1.1, -14.74, 0.8], [-2.0, -14.45, 0.6], [-2.72, -14.02, 0.4], [-3.25, -13.92, 0.4], [-3.95, -14.2, 0.3],
      [-4.25, -14.65, 0.25], [-4.3, -15.3, 0.2], [-5.6, -14.95, 0.2], ...arc(BAL, 5.35, 212, 146, 18), [-6.75, -8.4, 0.3], [-7.55, -7.18, 0.25], [-5.0, -7.1, 0.5], [-3.9, -6.1, 0.4], [-2.6, -4.7]]),
    holes: [
      round([[-0.55, -6.32, 0.3], [-0.2, -6.68, 0.2], [0.9, -6.92], [2.0, -7.35, 0.15], [2.15, -5.9, 0.2], [0.0, -5.94, 0.25]]),
      round([[-0.52, -7.95, 0.3], [-0.3, -8.5, 0.3], [1.95, -9.0, 0.25], [1.95, -8.4, 0.2], [0.95, -7.96], [0.0, -7.7, 0.3]]),
      round([[-2.36, -8.1, 0.3], [-2.36, -9.0, 0.3], [-1.55, -9.0, 0.3], [-1.55, -8.1, 0.3], [-1.95, -7.72, 0.2]]),
      [...arc(BAL, 4.25, 157, 200, 12), ...arc(BAL, 3.05, 197, 160, 10)],
    ],
  },
  rubySix: { at: [-1.63, -5.94], r: 0.58 }, rubyFive: { at: [-5.45, -8.1], r: 0.5 },
  bore: { at: BAL, r: 1.24 }, holeL: { at: [-2.68, -12.93], r: 0.36 }, holeR: { at: [1.0, -11.73], r: 0.36 },
};
/** z 7.24: the highest bridges. */
export const TOP = {
  // its outer edge is an arc of 6.45 about the hands' axis; the window near the hub shows the minute wheel's teeth
  sector: { outline: round([[2.55, 0.38], [4.95, -1.25], [6.1, -2.2], ...arc(O, 6.45, -30.8, -75.2, 16), [-0.3, -3.1], [-0.75, -2.38], ...arc(O, 2.45, 252, 368, 20)]), holes: [round([...arc(O, 3.25, -18, -83, 14), ...arc(O, 2.62, -80, -18, 10)])] },
  point: { outline: round([[-4.65, 3.32], [-5.2, 2.5], [-5.48, 1.85], [-5.63, 1.2], [-5.7, 0.48], [-3.95, 0.76], [-3.72, 1.66]]) },
  power: { outline: round([...arc([5.87, 2.88], 1.02, 205, 62, 16), [7.38, 3.1, 0.15], [7.65, 2.32], ...arc([7.6, 1.75], 0.55, 90, 200, 8), [7.9, 0.9, 0.3], [9.5, -0.3, 0.6], [9.66, -1.8], [9.45, -2.9], [9.0, -4.05, 0.7], [8.05, -4.75, 0.8], [6.8, -4.08], [5.8, -3.3], [6.48, -2.05, 0.2], [5.4, -1.2, 0.1], [5.6, -0.2], [5.55, 0.7], [5.3, 1.6]]) },
  strip: { outline: round([[-4.6, 3.4], [-3.3, 4.6, 0.2], [-2.4, 4.0, 0.2], [-1.9, 2.9, 0.3], [-1.5, 1.9], [-2.6, 0.95], [-3.2, 1.55], [-3.45, 1.78, 0.25], [-3.66, 1.7]]) },
  screwUp: { at: [5.81, 2.86], r: 0.8 }, screwLow: { at: [7.94, -3.02], r: 0.8 }, screwPoint: { at: [-3.45, 3.3], r: 0.75 },
  pointPin: { at: [-4.8, 1.42], r: 0.38 }, pinUp: { at: [6.98, 2.54], r: 0.28 }, pinLow: { at: [7.0, -1.95], r: 0.26 }, sectorHole: { at: [3.22, -2.16], r: 0.14 },
};
/** Wheels: centre, tip radius, height of the face, teeth. Centres and radii fitted to tooth tips on two to four pictures (rest error
 *  about 0.1); teeth counted by their period round the visible arcs, good to two or three. reserveC lies deep in shade [E]. */
export const WHEELS = {
  centre: { at: [0, 0], r: 3.92, z: 5.83, teeth: 80 }, minute: { at: [0, 0], r: 3.0, z: 6.6, teeth: 48 },
  reserveA: { at: [3.22, -2.16], r: 2.98, z: 6.92, teeth: 54 }, reserveB: { at: [3.72, -6.46], r: 4.4, z: 6.08, teeth: 70 }, reserveC: { at: [7.5, -7.4], r: 2.3, z: 5.3, teeth: 40 },
  seconds: { at: [-6.19, -5.61], r: 2.45, z: 5.15, teeth: 84 }, pinion: { at: [9.62, 0.22], r: 0.86, z: 4.75, teeth: 14 },
};
/** NOT IN DIMS: the barrel's radii and heights, fitted on four pictures. Its cover has five arms, one at 148 degrees when the clock stands as pictured. */
export const BARREL = { at: BAR, ringIn: 8.85, ringOut: 10.22, tip: 10.7, teeth: 104, face: 4.5, gearZ: 3.85, back: 1.0, arms: 5, armW: 0.85, armAt: 148 };
/** z 5.5: the setting parts at 4 to 5. Their ends under the dial's scale are joined up [E]. */
export const LEVERS = {
  lever: { outline: round([[9.8, -1.6, 0.1], [10.8, -1.6, 0.1], [10.95, -2.6], [11.4, -3.9, 0.3], [12.9, -6.3, 0.3], [12.55, -7.7, 0.2], [12.42, -8.75, 0.3], [11.3, -9.75], [10.28, -10.8], [10.26, -8.02, 0.1], [10.75, -6.8, 0.3], [9.72, -4.4, 0.3], [9.75, -2.8]]) },
  hook: { outline: round([[11.25, -1.7, 0.1], [12.0, -2.12, 0.15], [12.3, -2.7, 0.25], [12.15, -3.35, 0.2], [11.55, -4.0, 0.05], [11.5, -3.0]]) },
  rack: { outline: round([[10.1, -0.6], [10.2, 0.2, 0.1], [10.55, 0.42, 0.05], [10.8, 0.2, 0.1], [11.4, 0.28, 0.2], [11.75, 0.85, 0.3], [11.95, 1.25, 0.1], [12.25, 1.2, 0.05], [12.28, -0.6]]) },
  bigScrew: { at: [11.72, -8.28], r: 0.7 }, post: { at: [7.9, -11.15], r: 0.35 }, pin: { at: [9.94, -10.77], r: 0.28 },
};
/** The long spring's two arms, as middle lines; the eye round the post is a slot. Width 0.2. */
export const SPRING_LINES = {
  upper: [[5.3, -11.72], [5.7, -11.66], [6.05, -11.3], [6.4, -10.72], [6.85, -10.28], [7.5, -9.86], [8.3, -9.3], [9.0, -8.68], [9.6, -8.25], [10.6, -7.75]],
  lower: [[8.62, -10.62], [8.95, -10.3], [9.4, -9.9], [9.85, -9.4], [10.3, -8.8], [10.7, -8.2]], eyeA: [7.42, -11.56], eyeB: [8.2, -10.95],
};
/** z 4.9: the ground plate under the setting parts. */
export const GROUND = {
  plate: { outline: round([[5.0, -12.3], [5.9, -11.5], [6.35, -10.75, 0.3], [7.3, -10.0], [8.6, -8.9, 0.3], [9.3, -8.2, 0.3], [11.0, -7.4], [13.6, -6.0], ...arc(O, 16.1, -23, -72, 24)]),
    holes: [round([[7.1, -10.95, 0.3], [7.7, -10.4, 0.3], [8.3, -10.5, 0.2], [8.75, -11.4, 0.2], [8.45, -12.15, 0.3], [7.7, -12.35, 0.3], [7.05, -11.8, 0.3]]), ring([6.45, -13.0], 0.35, 20)] },
};
/** z 4.9: a bearing seen dimly under the reserve scale's edge on 10019 alone; its height is an estimate [E]. */
export const DEEP_RUBY = { stone: { at: [9.46, -5.25], r: 0.4 }, boss: { at: [9.46, -5.25], r: 0.68 } };
/** Places at the left where ww_HighRes_10019.jpg shows its white ground straight through the calibre, drawn at z 4.5.
 *  That picture looks in at a slant: a point of the same line of sight lies 0.187 further left and 0.149 higher for each mm deeper. */
// Their barrel side runs just outside the tips of its teeth, as seen on that line of sight.
const TIPS = [[BAR[0] + 0.17, BAR[1] - 0.134], 10.81];
export const THROUGH = {
  ten: { outline: round([[-11.75, 9.1, 0.3], [-11.65, 9.5], ...arc(...TIPS, 151, 166, 10)]) },
  nine: { outline: round([...arc(...TIPS, 201, 185, 10), [-12.85, 5.9, 0.25], [-13.2, 5.75, 0.2], [-13.75, 4.35, 0.2], [-13.7, 3.95], [-12.15, 2.95, 0.2], [-12.0, 2.5], [-12.15, 1.05]]) },
};

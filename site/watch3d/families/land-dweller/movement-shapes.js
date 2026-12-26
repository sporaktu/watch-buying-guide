// Rolex calibre 7135: where everything lies and what outline it has. Plain numbers, no three.js, so node can load and check it (movement.js builds from it).
//
// Places are in the PLAN: the movement as it lies in the watch, looked at from behind with 6 o'clock up; x is the watch's x, y runs DOWN the picture and is
// the watch's y, both from the rotor's axis, mm. Angles run clockwise from +x. local() turns a plan into the frame movement.js builds in (y up, z toward the eye).
//
// Where the figures come from [R]: a dealer's picture of the 40's back (SwissWatchExpo) and frames 5 and 7 of Rolex's film of the calibre. The dealer's picture is
// not square on: its camera was solved from the 144 teeth of the ring round the glass (22.5 degrees below square, 259 mm away), the film's two from what all three
// show, and all three were laid square. They agree within 0.1 mm on every jewel and screw that two of them show. Read straight off the picture, y comes out up to 1.7 mm short.
// Heights: what lies deeper is pushed sideways in a slanting view; from that the winding wheels stand 0.3 above the bridges and the balance's rim 1.35 below them [R], the rest is [E].
const D2R = Math.PI / 180;
export const mix = (a, b, t) => a + (b - a) * t;
export const local = (pts) => pts.map(([x, y]) => [x, -y]);
export const at = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * D2R), c[1] + r * Math.sin(deg * D2R)];
export const angle = (p, c = [0, 0]) => Math.atan2(p[1] - c[1], p[0] - c[0]) / D2R;
/** Points on a circle about c from angle a to b, whichever way that is. */
export const run = (r, a, b, c = [0, 0], step = 2.5) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => at(r, a + (b - a) * i / n, c)); };
export const round = (c, r, n = 40) => Array.from({ length: n }, (_, i) => at(r, 360 * i / n, c));
/** Where two circles cross: the crossing on the right hand going from c1 to c2 (side 1, on the picture) or on the left (-1). */
export function cross(c1, r1, c2, r2, side) {
  const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy), a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  return [c1[0] + (a * dx - side * h * dy) / d, c1[1] + (a * dy + side * h * dx) / d];
}
/** Along a circle from point p to point q, the way dir says (1 clockwise on the picture). */
export function along(c, r, p, q, dir, step = 2.5) { const a = angle(p, c); let b = angle(q, c); while (dir > 0 && b < a) b += 360; while (dir < 0 && b > a) b -= 360; return run(r, a, b, c, step); }
/** A smooth line through points (Catmull-Rom), open. */
export function curve(pts, n = 4) {
  const out = [], P = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  return [...out, pts.at(-1)];
}
/** A curved bar along points, w wide (one width or one for each point), with round ends. */
export function ribbon(pts, w) {
  const n = pts.length, L = [], R = [], W = (i) => (Array.isArray(w) ? w[i] : w) / 2;
  const dir = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const cap = (i, s) => { const [x, y] = dir(i), r = W(i); return Array.from({ length: 5 }, (_, k) => { const f = Math.PI * (k + 1) / 6; return [pts[i][0] + s * r * (Math.cos(f) * y + Math.sin(f) * x), pts[i][1] + s * r * (-Math.cos(f) * x + Math.sin(f) * y)]; }); };
  for (let i = 0; i < n; i++) { const [x, y] = dir(i), r = W(i); L.push([pts[i][0] - y * r, pts[i][1] + x * r]); R.push([pts[i][0] + y * r, pts[i][1] - x * r]); }
  return [...R, ...cap(n - 1, 1), ...L.reverse(), ...cap(0, -1)];
}
/** Drops points that sit on the one before, which a triangulation cannot take. */
export const clean = (pts, e = 0.012) => { const out = []; for (const p of pts) if (!out.length || Math.hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) > e) out.push(p); while (out.length > 3 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) <= e) out.pop(); return out; };

// ------------------------------------------------------------------------------------------------- axes [R]
export const BALANCE = [4.85, -8.4], RATCHET = [1.62, 8.62], BIG = [6.32, 3.15], SMALL = [8.58, -0.74], NEXT = [11.45, -0.12];
export const JEWELS = { a: [-5.65, 1.4], b: [-6.05, 4.78], c: [-9.45, 4.78], d: [-3.78, 8.2] };      // a and c are the two reversers' axes, d the reduction wheel's
export const BIG_SCREW = [6.76, 2.57], BIG_JEWEL = [5.86, 3.64], GOLD_SCREW = [-1.47, -10.6];
export const IMPULSE = [[1.02, -5.75], [2.65, -4.3]];                                                // the two distribution wheels, both 4.65 from the balance's axis
// screws: place, radius, where the slot lies (degrees, y up)
export const SCREWS = {
  ring: [[[-4.25, -13.52], 0.6, 47], [[13.95, -2.74], 0.63, 126], [[-13.75, -0.2], 0.6, 118], [[-13.2, 3.55], 0.6, 62], [[-8.4, 10.6], 0.62, 58], [[-5.05, 12.62], 0.62, 160]],
  balance: [[[0.3, -11.95], 0.63, 84], [[10.12, -6.12], 0.63, 50]],
  bridge: [[[10.8, 4.2], 0.66, 65], [[-2.62, 3.42], 0.6, 20]],
};
export const TUBE = [14.25, -1.2];

// ------------------------------------------------------------------------------------------------- bridges [R]
export const R_BRIDGE = 12.92, R_RING = 13.04, R_OUT = 15.0;       // the bridges' outer edge, the ring round them
const WELL = 4.7, RAT_WELL = 4.72, BIG_WELL = 3.34, SMALL_WELL = 1.62, NEXT_WELL = 2.16, O = [0, 0];
/** The stripes of the bridges: their direction (degrees, down to the right), their width, and one place on a line between two. */
export const STRIPES = { deg: 30.9, width: 2.476, on: [-4, -1.86] };

/** The polished lines between the stripes of one bridge, w wide, as four-cornered pieces that end `in` short of its edges and of its holes. */
export function stripeLines(outline, holes = [], w = 0.2, short = 0.1) {
  const t = STRIPES.deg * D2R, a = [Math.cos(t), Math.sin(t)], b = [-a[1], a[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1], base = dot(STRIPES.on, b), loops = [outline, ...holes], out = [];
  const inside = (c) => { const s = []; for (const l of loops) l.forEach((p, i) => { const q = l[(i + 1) % l.length], u = dot(p, b) - c, v = dot(q, b) - c; if ((u < 0) !== (v < 0)) s.push(mix(dot(p, a), dot(q, a), u / (u - v))); }); s.sort((x, y) => x - y); return s; };
  for (let k = -8; k <= 8; k++) {
    const c = base + k * STRIPES.width, [lo, hi] = [inside(c - w / 2), inside(c + w / 2)], P = (s, o) => [a[0] * s + b[0] * o, a[1] * s + b[1] * o];
    for (let i = 0; i + 1 < lo.length; i += 2) for (let j = 0; j + 1 < hi.length; j += 2) {
      if (Math.min(lo[i + 1], hi[j + 1]) - Math.max(lo[i], hi[j]) < 0.3) continue;
      const near = (x, y) => (Math.abs(x - y) < 0.5 ? [x, y] : null), s0 = near(lo[i], hi[j]) || Array(2).fill(Math.max(lo[i], hi[j])), s1 = near(lo[i + 1], hi[j + 1]) || Array(2).fill(Math.min(lo[i + 1], hi[j + 1]));
      out.push([P(s0[0] + short, c - w / 2), P(s1[0] - short, c - w / 2), P(s1[1] - short, c + w / 2), P(s0[1] + short, c + w / 2)]);
    }
  }
  return out;
}

// The bridge with the words. The joint below it runs from the ring, round the first reverser, under the rotor's hub to the balance.
export const BRIDGE_A = clean([
  ...run(R_BRIDGE, 260.9, 172.9), ...curve([[-12.82, 1.6], [-11.5, 1.57], [-10.3, 1.42], [-9.3, 1.12], [-8.44, 0.74]]).slice(1),
  ...run(2.88, 193, 268, JEWELS.a).slice(1),
  ...curve([[-5.78, -1.55], [-5.76, -1.95], [-5.6, -2.35], [-5.3, -2.66], [-4.95, -2.86], [-4.1, -3.35], [-2.78, -4.1], [-2.0, -4.52], [-1.2, -5.1], [-0.27, -5.9]]).slice(1),
  ...curve([[-0.3, -6.1], [-0.4, -6.5], [-0.4, -6.85], [-0.28, -7.15], [-0.08, -7.42], [-0.02, -7.75], [-0.08, -8.25], [-0.12, -8.8], [-0.1, -9.4], [-0.05, -9.84]]),
  ...curve([[-0.2, -10.12], [-0.45, -10.5], [-0.62, -10.92], [-0.82, -11.32], [-1.15, -11.66], [-1.46, -12.08], [-1.72, -12.6]]),
]);
// The one with the four jewels.
export const BRIDGE_B = clean([
  ...curve([[-12.78, 1.86], [-11.5, 1.81], [-10.2, 1.65], [-9.2, 1.35], [-8.2, 1.0], [-7.6, 0.7], [-7.0, 0.36], [-6.4, 0.05], [-5.8, -0.07], [-5.2, -0.05], [-4.7, 0.12], [-4.2, 0.55], [-3.6, 1.2], [-2.6, 2.0], [-1.3, 2.7], [-0.12, 3.1]]),
  ...along(RATCHET, RAT_WELL, [-0.12, 4.22], [-2.88, 7.25], -1),
  ...curve([[-2.72, 7.72], [-2.68, 8.2], [-2.8, 8.72], [-3.15, 9.08], [-3.7, 9.32], [-4.4, 9.7], [-5.2, 10.2], [-6.5, 11.16]]),
  ...run(R_BRIDGE, 120.2, 143.2).slice(1), ...curve([[-10.25, 7.35], [-10.1, 6.75], [-10.5, 5.75], [-11.1, 4.8], [-11.7, 4.05], [-12.42, 3.46]]), ...run(R_BRIDGE, 164.8, 171.8).slice(1),
]);
const nextOut = cross(O, R_BRIDGE, NEXT, NEXT_WELL, -1), nextLow = cross(O, R_BRIDGE, NEXT, NEXT_WELL, 1), nextSmall = cross(NEXT, NEXT_WELL, SMALL, SMALL_WELL, 1), smallBig = cross(SMALL, SMALL_WELL, BIG, BIG_WELL, 1);
const bigRat = cross(BIG, BIG_WELL, RATCHET, RAT_WELL, 1), ratBig = cross(BIG, BIG_WELL, RATCHET, RAT_WELL, -1), wedge = cross(BIG, BIG_WELL, NEXT, NEXT_WELL, 1);
// The bridge at the right, open over the balance, the winding wheels and the ratchet wheel.
export const BRIDGE_C = clean([
  ...curve([[8.6, -4.93], [9.2, -4.87], [10, -4.79], [11, -4.73], [12.02, -4.72]]), ...along(O, R_BRIDGE, at(R_BRIDGE, -21.2), nextOut, 1),
  ...along(NEXT, NEXT_WELL, nextOut, nextSmall, -1).slice(1), ...along(SMALL, SMALL_WELL, nextSmall, smallBig, -1).slice(1), ...along(BIG, BIG_WELL, smallBig, bigRat, -1).slice(1),
  ...along(RATCHET, RAT_WELL, bigRat, [0.12, 4.15], -1).slice(1),
  ...curve([[0.12, 2.9], [-1.2, 2.5], [-2.5, 1.8], [-3.4, 1.05], [-3.8, 0.3], [-3.6, -0.8], [-3.6, -1.9], [-3.9, -2.7], [-4.0, -3.1]]),
  ...curve([[-2.66, -3.87], [-1.88, -4.3], [-1.05, -4.88], [-0.12, -5.68]]),
  ...curve([[0.3, -5.2], [0.7, -4.8], [1.2, -4.5], [1.65, -4.2], [2.05, -3.75], [2.45, -3.45], [3.0, -3.45], [3.4, -3.72]]), ...run(WELL, 103.6, 44, BALANCE),
]);
// Its lower part, beyond the winding wheels.
export const BRIDGE_D = clean([
  ...along(NEXT, NEXT_WELL, wedge, nextLow, -1), ...along(O, R_BRIDGE, nextLow, at(R_BRIDGE, 65), 1).slice(1), ...along(RATCHET, RAT_WELL, [5.4, 11.52], ratBig, -1), ...along(BIG, BIG_WELL, ratBig, wedge, -1).slice(1),
]);
export const SLOT = ribbon(curve([[4.6, -2.52], [5.2, -2.1], [5.8, -1.62]], 3), 1.26);       // the opening beside the balance, a gold lever and a steel wheel in it
export const EYELET = [3.95, -0.38];                                                         // the small hole beside the hub, a red stone in its depth

// The balance's bridge: from its foot by the first bridge through the eye over the balance to its foot at the right.
export const BALANCE_BRIDGE = clean([
  ...along(O, R_BRIDGE, [-1.52, -12.83], [2.9, -12.59], 1),
  ...curve([[2.9, -12.42], [2.35, -12.2], [2.02, -12.02], [1.9, -11.82], [2.0, -11.55], [2.32, -11.16], [2.9, -10.52], [3.4, -9.98], [3.7, -9.82], [3.98, -9.84]]),
  ...run(1.65, 239, 358, BALANCE, 5), ...curve([[6.72, -8.0], [7.05, -7.78], [7.6, -7.6], [8.3, -7.42], [8.9, -7.32], [9.22, -7.36], [9.46, -7.55], [9.55, -7.85], [9.55, -8.3], [9.54, -8.6]]).slice(1),
  ...along(O, R_BRIDGE, at(R_BRIDGE, -42.4), at(R_BRIDGE, -22.2), 1), ...curve([[11.9, -4.92], [11, -4.93], [10, -4.98], [9, -5.1], [8.5, -5.16], [8.36, -5.32], [8.2, -5.55], [7.9, -5.76], [7.4, -5.96], [6.6, -6.3], [6.0, -6.58]]),
  ...run(1.65, 76, 148, BALANCE, 5), ...curve([[3.3, -7.95], [3.0, -8.3], [2.5, -8.75], [1.9, -9.3], [1.45, -9.74], [1.12, -9.95], [0.8, -10.02], [0.42, -9.98], [0.1, -9.92]]),
  ...curve([[0.02, -10.05], [-0.24, -10.45], [-0.42, -10.9], [-0.6, -11.22], [-0.95, -11.54], [-1.24, -11.95], [-1.46, -12.45]]),
]);

// ------------------------------------------------------------------------------------------------- the ring round the bridges [R]
const well = cross(O, R_RING, BALANCE, WELL - 0.08, 1), wellL = cross(O, R_RING, BALANCE, WELL - 0.08, -1), GOLD3 = 3.8;     // GOLD3: the opening round the gold wheel under the bridge with the jewels
const lower = (p, q) => (p[1] > q[1] ? p : q), dRat = lower(cross(JEWELS.d, GOLD3, RATCHET, RAT_WELL, 1), cross(JEWELS.d, GOLD3, RATCHET, RAT_WELL, -1)), ratRing = [cross(O, R_RING, RATCHET, RAT_WELL, 1), cross(O, R_RING, RATCHET, RAT_WELL, -1)].sort((p, q) => q[0] - p[0])[0];
export const RING = {
  superlative: { fan: [-14, -12], pts: clean([[-1.85, -12.9], [-2.06, -13.7], ...run(R_OUT, 261.2, 341), at(R_RING, 339.4), ...along(O, R_RING, at(R_RING, 339.4), well, -1).slice(1), ...along(BALANCE, WELL - 0.08, well, wellL, -1).slice(1), ...along(O, R_RING, wellL, [-1.85, -12.9], -1).slice(1)]) },
  top: { fan: [-14.2, -6.1], pts: clean([...run(R_OUT, 260.1, 237.4), ...curve([[-7.85, -12.3], [-7.7, -11.95], [-7.72, -11.5], [-7.95, -11.05], [-8.3, -10.5]]), ...run(R_RING, 231.4, 260.3), [-2.36, -13.7]]) },
  low: { fan: [8, 9.3], pts: clean([...run(R_OUT, -18, 120.2), [-6.4, 11.28], ...along(JEWELS.d, GOLD3, [-6.2, 11.1], dRat, -1), ...along(RATCHET, RAT_WELL, dRat, ratRing, -1).slice(1), ...along(O, R_RING, ratRing, at(R_RING, -19.4), -1).slice(1)]) },
  left: { fan: [-26, 24], pts: clean([...run(R_OUT, 121.2, 173.2), ...run(R_RING, 173, 121.9)]) },
  plain: { fan: null, pts: clean([...run(R_OUT, 174.1, 238), ...run(R_RING, 232, 174.0)]) },
};

// ------------------------------------------------------------------------------------------------- words [R]: the angle of the first and of the last letter's middle, the circle their middle lies on, their height
export const WORDS = [
  ['ROLEX', 176.3, 193.1, 11.7, 0.9], ['GENEVA', 199.9, 215.9, 11.8, 0.66], ['SWISS', 219.9, 232.4, 11.8, 0.66],
  ['THIRTY-NINE', 181.6, 213.2, 9.98, 0.62], ['39', 222.2, 224.9, 10.15, 0.62], ['JEWELS', 230.8, 248.5, 10.17, 0.62], ['7135', 241.1, 253.7, 11.93, 0.86],
  ['SUPERLATIVE', 264.6, 286.4, 14.28, 0.55], ['ADJUSTED', 320.2, 336.9, 14.2, 0.55],
];
export const FRAME = [[-6.86, -10.7], [-2.98, -12.42], [-2.5, -10.98], [-6.16, -9.48]];       // the line round 7135, its corners rounded by 0.3
export const RAYS = { from: 23, step: 26.2, n: 10, r0: 0.75, r1: 0.98 };                      // the short rays round the gold screw; none where the bridge ends
export const ROTOR_WORDS = [['PERPETUAL', 20.8, 61.3, 12.17, 0.96], ['CHRONOMETER', -69.2, -20.4, 12.17, 0.96]];     // from the crown's axis, clockwise
export const SYLOXI = [101.3, 139.4, 2.79, 0.38];                                            // about the balance's axis

// ------------------------------------------------------------------------------------------------- the rotor [R], in its own frame: y up, its weight hanging down
// Half of it; the other half mirrors it (traced, the two halves differ by 0.15 on average). For another rotor radius what lies outside the hub is drawn in evenly.
export const ROTOR_R = 14.7, HUB_R = 4.6, REST = -23.2;            // REST: how far it stands turned in the dealer's picture, the crown toward (-5.8, 13.5) in the plan
const EDGE = [[0, 4.62], [0.9, 4.54], [1.75, 4.25], [2.46, 3.84], [3.05, 3.27], [3.3, 2.75], [3.68, 2.27], [4.17, 1.97], [5.0, 1.65], [5.95, 1.4], [7.1, 1.13], [8.6, 0.8], [10.4, 0.55], [12.1, 0.29], [13.2, 0.07]];
const PANE = [[0.92, -4.2], [1.6, -3.92], [2.5, -3.42], [3.2, -2.72], [3.75, -1.8], [4.0, -1.25], [4.35, -0.94], [4.8, -0.92], [5.5, -1.08], [7.2, -1.5], [9.0, -1.86], [10.3, -2.15], [10.76, -2.46], [10.82, -2.92]];
const SPOKE = [[2.5, -10.92], [2.0, -10.74], [1.72, -10.3], [1.48, -9.2], [1.2, -7.55], [0.95, -5.9], [0.86, -5.0], [0.84, -4.42]];
export function rotor(R) {
  const k = (R - HUB_R) / (ROTOR_R - HUB_R), draw = (p) => { const r = Math.hypot(...p); if (r <= HUB_R) return p; const q = (HUB_R + (r - HUB_R) * k) / r; return [p[0] * q, p[1] * q]; };
  const flip = (l) => l.map(([x, y]) => [-x, y]).reverse(), rim = 13.2, a0 = Math.atan2(0.07, rim);
  const edge = curve(EDGE, 4), low = Array.from({ length: 121 }, (_, i) => { const t = Math.PI - a0 + (Math.PI + 2 * a0) * i / 120; return [rim * Math.cos(t), rim * Math.sin(t)]; });
  const b0 = Math.atan2(-2.92, 10.82), b1 = Math.atan2(-10.92, 2.5), arc = Array.from({ length: 41 }, (_, i) => { const t = b0 + (b1 - b0) * i / 40, r = 11.2; return [r * Math.cos(t), r * Math.sin(t)]; });
  const pane = clean([...curve(PANE, 4), ...arc.slice(1, -1), ...curve(SPOKE, 4)]);
  return { k, draw, step: draw([rim, 0])[0], outline: clean([...flip(edge).slice(0, -1), ...edge, ...low.reverse().slice(1, -1)]).map(draw), panes: [pane.map(draw), flip(pane).map(draw)] };
}

// ------------------------------------------------------------------------------------------------- the silicon parts
/** The spring's outer end, a wide plate with the name cut in it; about the balance's axis, y down [R]. */
export const SHIELD = clean([...curve([[3.1, 1.95], [2.05, 2.3], [1.35, 2.46], [0.86, 2.74], [0.55, 3.04], [0.15, 3.16], [-0.45, 3.14], [-1.15, 2.98], [-1.92, 2.52], [-2.5, 1.84], [-2.84, 1.0], [-2.9, 0.2], [-2.76, -0.5], [-2.45, -1.12]]), ...curve([[-2.06, -0.82], [-2.27, 0], [-2.24, 0.7], [-1.95, 1.35], [-1.4, 1.9], [-0.7, 2.24], [0.1, 2.35], [0.9, 2.2], [1.6, 1.86], [2.4, 1.6], [3.1, 1.6]])]);
/** One of the six parts of a distribution wheel of radius 1, about its axis, as bars [points, widths]: a flame (a pointed loop), the Y that carries it and the horseshoe beside it
 *  [R: Rolex's large picture of the escapement]. */
export const DYNAPULSE = [
  [[[0.14, -0.03], [0.34, -0.02], [0.44, 0.0]], [0.12, 0.09, 0.09]],
  [curve([[0.42, 0.0], [0.5, 0.14], [0.53, 0.27], [0.66, 0.36], [0.85, 0.41], [0.98, 0.49]], 3), 0.066], [curve([[0.42, 0.0], [0.5, 0.14], [0.45, 0.31], [0.56, 0.47], [0.76, 0.54], [0.98, 0.49]], 3), 0.066],
  [curve([[0.42, 0.0], [0.51, -0.13], [0.46, -0.28]], 3), 0.075],
  [curve([[0.94, 0.17], [0.8, 0.2], [0.68, 0.12], [0.65, -0.02], [0.69, -0.16], [0.81, -0.23], [0.95, -0.19]], 3), 0.08], [[[0.52, 0.05], [0.66, 0.02]], 0.07],
];
/** The lever, its pivot at the origin and its fork toward +x; its other end locks the two wheels [R, the same picture]. */
export const LEVER = {
  body: clean([...curve([[0.24, 0.5], [0.02, 0.72], [-0.32, 0.66], [-0.4, 0.4], [-0.52, 0.2], [-0.52, -0.2], [-0.4, -0.4], [-0.32, -0.66], [0.02, -0.72], [0.24, -0.5]]), ...curve([[0.42, -0.2], [0.46, 0], [0.42, 0.2]], 3)]),
  arms: [1, -1].flatMap((s) => [[curve([[0.1, 0.5 * s], [0.7, 0.36 * s], [1.3, 0.42 * s], [2.1, 0.44 * s]], 4), 0.08], [curve([[0.35, 0.2 * s], [0.8, 0.14 * s], [1.3, 0.24 * s], [2.05, 0.22 * s]], 4), 0.08], [[[1.28, 0.42 * s], [1.32, 0.23 * s]], 0.1], [[[2.1, 0.46 * s], [2.14, 0.33 * s], [2.06, 0.2 * s]], 0.09]]),
};

// Calibre 4R36 as it lies behind the glass, in millimetres, as looked at from the back with 12 o'clock up (x right, y up).
// Read off three photographs of the movement (one straight on, two at a slant). A camera was solved for each from the circles
// and fourteen landmarks they share, then each picture was cut square-on at the height of the part being read, so a deep
// part is not shifted by the slant. Scale: the rotor is 27.2 across. No three.js here, so node can load it and draw it.
//
// An outline is a closed list, anticlockwise: [x, y] lies on a smooth curve, [x, y, r] is a corner rounded by r.

const DEG = Math.PI / 180;
export const ring = (r, [x, y] = [0, 0], n = 48, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + i / n * 2 * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
export const sweep = (r, a0, a1, n, [x, y] = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });

/** An outline as a dense polygon: corners rounded, the points between two corners joined by a smooth curve. */
export function trace(loop, n = 5) {
  const N = loop.length, out = [], at = i => loop[((i % N) + N) % N];
  const cut = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };
  const reach = i => { // how far a corner's rounding runs along its two sides
    const p = at(i), a = at(i - 1), b = at(i + 1); if (p[2] == null) return 0;
    const u = Math.atan2(a[1] - p[1], a[0] - p[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]); let t = Math.abs(u - v); if (t > Math.PI) t = 2 * Math.PI - t;
    return Math.min(p[2] / Math.tan(t / 2), 0.46 * Math.hypot(a[0] - p[0], a[1] - p[1]), 0.46 * Math.hypot(b[0] - p[0], b[1] - p[1]));
  };
  for (let i = 0; i < N; i++) {
    const p = at(i), q = at(i + 1);
    if (p[2] != null) {
      const d = reach(i), a = cut(p, at(i - 1), d), b = cut(p, q, d);
      if (d < 1e-4) out.push([p[0], p[1]]);
      else for (let k = 0; k <= 4; k++) { const t = k / 4, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * p[0] + t * t * b[0], s * s * a[1] + 2 * s * t * p[1] + t * t * b[1]]); }
    } else out.push([p[0], p[1]]);
    if (p[2] != null && q[2] != null) continue;
    // a Catmull-Rom span; at a corner the curve runs straight into the side
    const A = p[2] != null ? cut(p, q, reach(i)) : p, B = q[2] != null ? cut(q, p, reach(i + 1)) : q;
    const a = p[2] != null ? A : at(i - 1), b = q[2] != null ? B : at(i + 2);
    for (let k = 1; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(c => 0.5 * (2 * A[c] + (B[c] - a[c]) * t + (2 * a[c] - 5 * A[c] + 4 * B[c] - b[c]) * t2 + (3 * A[c] - a[c] - 3 * B[c] + b[c]) * t3)));
    }
  }
  return out;
}

/** Heights in the back's own frame (toward the eye). The rotor's face is dims.js; the rest are solved from the slant of the pictures. */
export const Z = {
  floor: -2.9, plate: -1.15, pad: -1.0, post: -0.45, lip: -0.35, balance: -0.05, spring: 0.16, barrel: -0.1, dome: 0.5,
  train: 0.76, ratchet: 0.8, washer: 0.98, second: 0.93, cock: 0.82, regulator: 1.1, bridge: 1.41, weight: 1.54, rotor: 1.95,
};

// ---- the plate under everything
export const PLATE = [
  [13.42, 1.6], [12.6, 3.7], [11.85, 5.9, .2], [10.6, 8.3], [8.65, 10.45], [7.9, 11.15, .1], [5.4, 12.4], [2.55, 13.38, .08], [2.4, 12.95, .08], [2.0, 12.95, .08], [1.95, 13.5, .08], [0, 13.62], [-2.55, 13.4, .2],
  [-3.4, 12.65, .3], [-5.2, 12.2], [-6.9, 11.8, .15], [-7.6, 11.3, .15], [-9.3, 9.95], [-11, 7.95], [-12.15, 6.15], [-12.6, 5.45, .1], [-12.0, 5.3, .1], [-11.72, 4.8], [-11.68, 4.0], [-12.1, 3.55, .1], [-13.1, 3.75, .15],
  [-13.45, 2.2], [-13.6, .2], [-13.55, -1.8], [-13.2, -2.85, .3], [-12.5, -5.2], [-10.9, -8.0], [-8.3, -10.7], [-4.8, -12.6], [-.6, -13.5], [4, -12.9], [8.2, -10.7], [11.5, -7.1], [13.2, -2.8],
];
/** [middle, radius]: seen as dark holes, the two larger ones with steel half across them. */
export const HOLES = [[[-11.4, 5.75], .42], [[-12.1, 2.08], .72], [[-12.65, .5], .4], [[-.1, 12.95], .37], [[4.6, 11.45], .62], [[6.95, 11.05], .42], [[7.65, 10.3], .36],
  [[6.35, -2.1], .5], [[5.25, -3.78], .74], [[-1.0, -5.0], .62]];         // these three lie under the rotor's openings, dark in both slanted pictures
export const HALVES = [[[-12.1, 2.08], .72, 0], [[4.6, 11.45], .62, -75]];      // which way the steel lies, degrees
export const COLLARS = [[[-12.65, .5], .4, .74], [[4.6, 11.45], .62, .92]];     // [middle, inner, outer] of the bright rings
export const PAD = [[-1.5, 11.5, .2], [-.3, 12.35, .3], [1.5, 12.45], [3.5, 12.1, .2], [3.8, 10.7, .3], [5.6, 10.2, .3], [6.0, 11.2, .3], [6.5, 10.1, .3], [7.0, 9.55], [8.05, 9.4, .2], [8.2, 9.0, .1], [6.6, 8.3, .1], [4.0, 7.2, .2], [0, 8.6, .2]];
export const LEFT_PAD = [[-11.0, 3.55, .1], [-11.2, 2.4], [-11.35, .9], [-11.7, -.5, .2], [-13.3, -.6, .1], [-13.3, -2.6, .1], [-11.6, -4.0, .1], [-9.6, -4.0, .1], [-9.4, 2.0, .1], [-9.8, 2.9, .1], [-10.4, 3.4, .1]];
export const PIN = { at: [-12.45, 4.4], r: .72 };                               // the black post with its steel middle
export const POST = { at: [-2.45, 11.55], r: .5 };                              // brass
export const WIRES = [[[-10.45, 3.0], [-9.6, 3.75], [-8.75, 4.4]], [[-1.6, 11.3], [-.7, 12.25], [.15, 13.15]]];

// ---- wheels. The click-side stack: barrel, its ratchet wheel, the black-ringed washer and its screw
export const RATCHET = { at: [-4.4, 5.06], r: 4.42, teeth: 63, depth: .33, washer: 2.12, cone: 1.36, head: .98, deg: 88, well: 6.05, barrel: 5.76, barrelTeeth: 104 };
export const SECOND = { at: [-5.93, .07], r: 3.02, teeth: 180, depth: .07, jewel: .42 };
export const THIRD = { at: [2.42, -4.98], r: 2.66, teeth: 56, depth: .22, hub: 1.2 };       // seen through the rotor's right-hand slot
export const STEM = { from: 9.6, to: 13.9, deg: 203.5 };

// ---- the train bridge (two pieces of it show) and the winding bridge on top
export const TRAIN = [
  [5.6, 8.2, .3], [6.05, 8.75, .3], [5.75, 9.4], [5.0, 9.95], [4.2, 10.3], [3.35, 10.52, .2], [2.8, 10.88, .3], [1.2, 11.12], [-.5, 11.2], [-1.9, 11.1], [-2.75, 10.87], [-3.18, 10.45], [-3.2, 10.0], [-2.82, 9.66, .15],
  ...sweep(4.7, 70, 37, 8, RATCHET.at), [-.3, 7.2, .1], [.6, 5.4, .1], [2.2, 3.4, .1], [2.95, 3.5, .1], [3.2, 4.4], [3.48, 5.5], [3.72, 6.45], [4.15, 7.2], [4.9, 7.75],
];
export const TRAIN_RIM = [[5.78, 9.3], [5.45, 9.65], [5.0, 9.93], [4.2, 10.28], [3.4, 10.55], [2.7, 10.86], [1.2, 11.1], [-.5, 11.18], [-1.9, 11.08], [-2.7, 10.87]];
export const TRAIN_LEFT = [
  [-9.35, 2.35, .2], [-9.85, 1.85, .2], [-10.85, 1.5, .25], [-11.15, .7], [-11.18, -.8], [-10.95, -2.4], [-10.25, -4.4], [-9.1, -6.4], [-7.7, -8.1], [-6.4, -9.15, .2], [-5.2, -8.4, .3], [-5.2, -6.6], [-5.5, -4.6], [-5.7, -3.12, .1],
  ...sweep(3.22, 272, 142, 22, SECOND.at), [-8.3, 2.6, .08], [-8.72, 3.4, .1], [-9.15, 3.2, .15],
];
export const LEFT_RIM = [[-11.05, .95], [-11.13, .5], [-11.15, -.8], [-10.92, -2.4], [-10.22, -4.4], [-9.08, -6.4], [-7.7, -8.05], [-6.5, -9.0]];
export const BRIDGE = [
  [3.42, 7.5], [3.3, 8.02], [2.5, 8.42], [1.2, 8.7], [0, 8.76], [-.65, 8.62], [-1.0, 8.2, .15], [-1.22, 7.3], [-1.6, 6.35], [-2.2, 5.35], [-3.0, 4.35], [-4.0, 3.4], [-5.0, 2.65], [-6.1, 2.0], [-6.85, 1.42], [-7.3, .75], [-7.32, 0], [-7.0, -.8],
  [-6.5, -1.75], [-6.05, -2.75], [-5.92, -3.75], [-6.15, -4.6], [-6.5, -5.25, .2], [-6.2, -6.0], [-5.6, -6.45, .3], [-3.8, -6.5], [-2.1, -6.1], [-1.2, -5.2], [-.7, -4.2], [.6, -3.3], [2.2, -2.2], [3.1, -.6], [3.0, 1.2], [2.6, 2.6], [2.68, 4.0], [3.1, 5.5], [3.36, 6.6],
];
export const BRIDGE_RIM = [[3.2, 8.02], [2.5, 8.4], [1.2, 8.68], [0, 8.74], [-.6, 8.62]];
export const BRIDGE_FOOT = [[-6.42, -5.2], [-6.2, -5.85], [-5.6, -6.42], [-4.6, -6.5]];
export const BRIDGE_HOLE = [[-3.78, 2.4], .43];
export const SCREWS = [ // [middle, radius, degrees of the slot, height of what it sits in]
  [[.95, 9.98], .9, 52, 'train'], [[1.53, 7.38], .8, 2, 'bridge'], [[-9.75, -1.75], .88, 76, 'train'],
];
export const PLUGS = [[[-8.7, -3.6], .68], [[-6.55, -4.45], .44]];

// ---- the balance
export const BALANCE = {
  at: [6.41, 2.27], well: 3.86, lip: 4.2, lipAt: [6.58, 2.48], rim: 3.42, rimWide: .42, spring: 2.75,
  ring: 1.84, bore: 1.55, disc: 1.47, stone: .5,
  arms: [[92.5, 2.93], [12.5, 2.93]], stud: .5,      // the regulator's two arms: degrees, distance of the gold-coloured stud
};
export const COCK = [[5.02, -1.2, .3], [9.6, -1.2, .3], [10.0, .5, .25], [9.28, 1.42, .15], [8.3, .72, .15], ...sweep(1.8, -38, 218, 34, [6.41, 2.27]), [5.02, .8, .1]];
export const COCK_ARM = [...sweep(2.98, 42, 70, 9, [6.41, 2.27]).map((p, i, l) => (i === 0 || i === l.length - 1 ? [...p, .2] : p)), ...sweep(2.48, 70, 42, 7, [6.41, 2.27]).map((p, i, l) => (i === 0 || i === l.length - 1 ? [...p, .2] : p))];

// ---- the rotor, in its own frame: heavy half down, its SEIKO level
export const ROTOR = [
  [4.2, .25], [4.32, -.2], [4.78, -.58], [5.6, -.6], [6.7, -.42], [8.4, -.02], [9.6, .5], [10.1, .64], [10.42, .4], [10.5, -.1],
  ...sweep(10.5, -4, -176, 90), [-10.5, 0], [-10.42, .38], [-10.12, .62], [-9.75, .55], [-9.1, .15], [-8.3, -.2], [-7.2, -.37], [-5.2, -.6], [-4.72, -.62], [-4.38, -.3], [-4.24, .2],
  ...sweep(4.2, 175, 6, 44),
].reverse();
export const SLOTS = [ // pens: the middle line and half the width
  [[-5.12, -3.82, .66], [-3.48, -3.84, .66], [-1.32, -4.94, .63]], [[1.46, -4.94, .63], [3.6, -3.8, .64], [5.22, -3.78, .63]],
];
export const ROUND_HOLE = [[6.35, -1.93], .5];
export const DIMPLES = [[-9.4, -2.5], [9.4, -2.45], [.08, -9.7]];
export const WEIGHT = { end: -1.35, in: 10.15, step: 12.02, out: 13.6, lip: 1.15, foot: -.3 };
export const HUB = { screw: 1.88, slot: .1, deg: 100, boss: .58, brass: .37, race0: 2.12, race1: 2.6, seam: 2.76, balls: [54, 126, 198, 270, 342] };

/** A bent slot's outline from its pen: round ends, a round bend. */
export function slotLoop(pen, n = 26) {
  const dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), [a, m, b] = pen, d0 = dir(a, m), d1 = dir(m, b), out = [];
  const go = (p, from, to, k) => { for (let i = 0; i <= k; i++) { const t = from + (to - from) * i / k; out.push([p[0] + p[2] * Math.cos(t), p[1] + p[2] * Math.sin(t)]); } };
  const H = Math.PI / 2, inner = s => { // the bend's hollow side: the two edges meet at a point, eased
    const t = (d0 + d1) / 2 + s * H, c = Math.cos((d1 - d0) / 2), k = 0.55; const q = [m[0] + m[2] / c * Math.cos(t), m[1] + m[2] / c * Math.sin(t)];
    const e = [q[0] - k * s * Math.cos(d0) * s, q[1] - k * s * Math.sin(d0) * s], f = [q[0] + k * Math.cos(d1), q[1] + k * Math.sin(d1)];
    const l = []; for (let i = 0; i <= 12; i++) { const u = i / 12, v = 1 - u; l.push([v * v * e[0] + 2 * u * v * q[0] + u * u * f[0], v * v * e[1] + 2 * u * v * q[1] + u * u * f[1]]); } return l;
  };
  const left = d1 > d0;                                        // the pen turns left: its hollow side is the left one
  go(a, d0 + H, d0 + 3 * H, n); if (left) go(m, d0 - H, d1 - H, 10); else out.push(...inner(-1));
  go(b, d1 - H, d1 + H, n); if (left) out.push(...inner(1).reverse()); else go(m, d1 + H, d0 + H, 10);
  return out;
}
/** The heavy rim between two radii, cut off level at both ends. */
export function weight(r0, r1, end = WEIGHT.end, n = 120) {
  const a = r => Math.asin(end / r) / DEG; return [...sweep(r1, -180 - a(r1), a(r1), n), ...sweep(r0, a(r0), -180 - a(r0), n)];
}
/** The regulator: a ring with two arms, each split by a slot, and the outline of its bore. */
export function regulator(half = .47) {
  const { ring: R, arms } = BALANCE, out = [], A = arms.map(([d, l]) => [d, l]).sort((a, b) => a[0] - b[0]), open = Math.asin(half * 1.25 / R) / DEG;
  A.forEach(([d, l], i) => {
    const c = Math.cos(d * DEG), s = Math.sin(d * DEG), p = (u, v) => [u * c - v * s, u * s + v * c];
    out.push(p(R + .22, -half), p(l + .1, -half), p(l + .28, -half * .6), p(l + .28, half * .6), p(l + .1, half), p(R + .22, half));
    const next = A[(i + 1) % A.length][0] + (i + 1 === A.length ? 360 : 0); out.push(...sweep(R, d + open, next - open, Math.round((next - d) / 6)));
  });
  return out;
}

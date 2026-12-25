// The sunk round picture on the back of the Cape Cod: the carriage with its horse and groom on a rope bar, under it an H in a round
// frame with a ribbon, winged staffs at the sides and scrolls below, on a grained field.
//
// All of it is one field of heights, painted from the outlines below: first into numbers, from which back.js takes both the points of
// a mesh and the textures. So the relief is real where the light grazes it, and still sharp close by.
//
// Outlines [R], traced on Hermès's back pictures 055548 and 044312, laid square by the plate's four screws. In mm, as one sees it from
// behind with 12 up: u to the right, v up, from the middle of the plate. The grained field is FIELD in radius there.
export const FIELD = 6.15;

const HIGH = 0.19, MID = 0.15, LOW = 0.10;     // [E] heights over the field, from the width of the dark walls in the slanting pictures

// filled shapes: height, width of the rounded edge, corners
const SHAPES = [
  // rope bar and the knot in its middle
  [0.15, 0.10, [-4.6, 1.78, -4.42, 1.98, -4.2, 2.18, 4.27, 2.18, 4.43, 2.02, 4.52, 1.78]],
  [HIGH, 0.16, [-0.22, 1.95, -0.12, 2.16, 0.1, 2.2, 0.3, 2.1, 0.35, 1.88, 0.24, 1.7, 0, 1.66, -0.16, 1.76]],
  // the carriage's body
  [MID, 0.12, [-3.42, 4.12, -3.25, 4.2, -3.02, 4.1, -2.85, 4.02, -2.4, 4, -2.12, 3.93, -1.93, 3.75, -1.78, 3.45, -1.55, 3.18, -1.28, 3.08, -1.02, 3.13, -0.76, 3.37,
    -0.62, 3.62, -0.47, 3.95, -0.28, 4.14, -0.1, 4.1, -0.24, 3.92, -0.37, 3.68, -0.5, 3.32, -0.72, 3.04, -1, 2.92, -1.5, 2.9, -1.76, 2.84, -1.86, 3.04, -2.5, 3.12, -2.76, 3.26, -2.92, 3.58, -3.06, 3.86]],
  // the horse: rump, back, neck, head, chest, foreleg, belly, hind legs
  [HIGH, 0.16, [-0.3, 3.5, -0.18, 3.78, 0.03, 4, 0.35, 4.1, 0.8, 4.11, 1.15, 4.07, 1.4, 4.13, 1.47, 4.4, 1.66, 4.58, 1.82, 4.95, 1.96, 5.1, 2.06, 4.97, 2.4, 4.8, 2.74, 4.6, 2.68, 4.46, 2.4, 4.44, 2.18, 4.28,
    2.12, 4, 2.3, 3.75, 2.24, 3.42, 2.24, 3.1, 2.38, 2.76, 2.56, 2.45, 2.72, 2.12, 2.46, 2.12, 2.2, 2.55, 1.98, 3, 1.7, 3.1, 1.2, 3.08, 0.6, 3, 0.4, 2.84, 0.52, 2.5, 0.72, 2.12, 0.48, 2.12,
    0.24, 2.55, 0.04, 2.8, 0, 2.5, 0.02, 2.12, -0.2, 2.12, -0.24, 2.5, -0.2, 2.86, -0.28, 3.2]],
  // the groom
  [MID, 0.09, [3.24, 3.62, 3.28, 3.98, 3.42, 4.05, 3.57, 4, 3.58, 3.62, 3.7, 3.42, 3.76, 3.2, 3.62, 3, 3.63, 2.62, 3.5, 2.52, 3.48, 2.12, 3.31, 2.12, 3.29, 2.75, 3.2, 2.85, 3.2, 2.12, 3.03, 2.12, 3, 2.72, 3.13, 3, 3.2, 3.36]],
  // the H: stems, bar and rounded slabs, each stem with a small bracket
  [HIGH, 0.06, [-0.95, -0.4, -0.43, -0.4, -0.43, -2.72, -0.95, -2.72]], [HIGH, 0.06, [0.55, -0.4, 1.05, -0.4, 1.05, -2.72, 0.55, -2.72]],
  [HIGH, 0.06, [-0.6, -1.34, 0.7, -1.34, 0.7, -1.7, -0.6, -1.7]],
  ...[[-1.2, -0.16], [0.3, 1.32]].flatMap(([a, b]) => [[-0.28, -1], [-2.88, 1]].map(([v, s]) => [HIGH, 0.06, slab(a, b, v, s)])),
  // the ribbon round the frame, left and right, with its forked ends
  [0.13, 0.12, [-0.5, 1.62, -0.85, 1.68, -1.2, 1.66, -1.42, 1.5, -1.58, 1.38, -1.84, 1.24, -1.9, 1.06, -2.12, 1.02, -2.17, 0.72, -2.52, 0.66, -2.6, 0.26, -2.86, 0.06, -2.9, -0.28, -3.08, -0.5, -3.16, -0.94,
    -3.4, -1.14, -3.46, -1.5, -3.7, -1.8, -4.1, -2, -3.98, -2.1, -3.42, -1.96, -3.34, -2.14, -3.5, -2.54, -3.32, -2.42, -3, -1.98, -2.98, -1.45, -2.9, -1.1, -2.6, -0.4, -2.1, 0.3, -1.5, 0.8, -1, 1.06, -0.5, 1.2]],
  [0.13, 0.12, [0.62, 1.6, 1.12, 1.66, 1.5, 1.54, 1.62, 1.42, 1.95, 1.36, 2.06, 1.1, 2.36, 0.84, 2.46, 0.55, 2.76, 0.46, 2.88, 0.14, 2.94, -0.02, 3.12, -0.2, 3.2, -0.5, 3.3, -0.7, 3.26, -1.05, 3.6, -1.4, 3.78, -1.8, 3.92, -1.94,
    4.22, -1.98, 4.2, -2.12, 3.7, -2.2, 3.5, -2.6, 3.32, -2.68, 3.4, -2.2, 3.2, -2, 3.18, -1.7, 2.96, -1.4, 2.9, -1, 2.7, -0.5, 2.4, -0.05, 1.9, 0.5, 1.5, 0.85, 1.05, 1.06, 0.7, 1.15]],
  // the wings of the two staffs, two to each
  [LOW + 0.02, 0.09, [-4.58, 0.72, -4.5, 1.34, -4.1, 1.5, -3.5, 1.6, -3.7, 1.25, -3.98, 0.95, -4.18, 0.62, -4.34, 0.52]], [LOW + 0.02, 0.09, [-4.72, 0.38, -5, 0.3, -5.24, 0.2, -5.26, -0.35, -5.15, -0.92, -4.9, -0.5, -4.7, -0.14, -4.48, 0.12]],
  [LOW + 0.02, 0.09, [3.48, 1.6, 3.9, 1.5, 4.42, 1.42, 4.68, 1.28, 4.62, 0.66, 4.45, 0.58, 4.25, 0.3, 4.14, 0.46, 3.9, 1]], [LOW + 0.02, 0.09, [4.62, 0.36, 4.95, 0.26, 5.28, 0.16, 5.32, -0.25, 5.25, -0.88, 5.1, -0.98, 4.8, -0.46, 4.55, -0.2, 4.5, 0.05]],
  // the leaf between the scrolls
  [MID, 0.14, [-0.1, -4.36, -0.07, -4.9, -0.42, -5.12, -0.04, -5.62, 0.42, -5.16, 0.1, -4.9, 0.12, -4.36]],
];
/** One slab of the H, from u a to b, its outer edge at v; s points to the letter's middle. */
function slab(a, b, v, s) {
  const r = 0.14, w = v + 0.4 * s, q = [[a, v + r * s], [a + 0.05, v + 0.04 * s], [a + r, v], [b - r, v], [b - 0.05, v + 0.04 * s], [b, v + r * s], [b - 0.06, w - 0.05 * s], [b - 0.28, w + 0.06 * s], [a + 0.28, w + 0.06 * s], [a + 0.06, w - 0.05 * s]];
  return q.flat();
}

// cords and lines: height, half width, points; the smooth ones are drawn as curves through their points
const both = (h, w, pts) => [[h, w, pts], [h, w, pts.map((v, i) => (i % 2 ? v : -v))]];
const CORDS = [
  // the ring and the pin that hang the frame from the bar
  [MID, 0.09, [0.34, 1.62, 0.4, 1.44, 0.28, 1.24, 0.03, 1.16, -0.22, 1.24, -0.36, 1.44, -0.3, 1.62]], [HIGH, 0.11, [0.02, 1.32, 0.02, 0.92], 1],
  // shafts, straps and collar
  [HIGH + 0.03, 0.075, [-2, 2.68, 0, 2.99, 3, 3.45], 1], [HIGH + 0.03, 0.06, [-0.52, 3.52, -0.05, 3.12, 0.2, 3.04]], [HIGH + 0.03, 0.05, [1.52, 4.12, 1.9, 3.9, 2.32, 3.68, 2.65, 3.54, 3, 3.5]],
  [HIGH + 0.02, 0.04, [2.38, 4.42, 2.4, 4.05, 2.34, 3.7], 1], [HIGH + 0.02, 0.04, [1.98, 3.34, 2.24, 3.52, 2.36, 3.7]], [HIGH + 0.02, 0.035, [0.14, 3.86, 0.02, 3.55, 0.06, 3.14]], [HIGH + 0.02, 0.035, [2.05, 4.42, 2.62, 4.5], 1],
  // the carriage's springs
  [LOW, 0.06, [-3.45, 3.12, -3.22, 3.46, -2.96, 3.5]], [LOW, 0.07, [-1.7, 2.62, -1.5, 2.3, -1.45, 2.15], 1], [LOW, 0.05, [-0.98, 2.76, -0.55, 2.76], 1],
  // the branches from the bar down to the ribbon
  ...both(LOW + 0.02, 0.08, [-3.85, 1.68, -3.1, 1.68, -2.55, 1.5, -2.02, 1.1]), ...both(LOW, 0.05, [-2.75, 1.72, -2.35, 1.54, -1.92, 1.26]), ...both(LOW, 0.05, [-2.3, 1.72, -1.95, 1.56, -1.66, 1.36]),
  // the staffs, each with two snakes
  [HIGH, 0.07, [-4.86, 0.66, -3.45, -0.12], 1], [HIGH, 0.07, [4.96, 0.66, 3.42, -0.14], 1],
  [MID, 0.085, [-2.92, 0.08, -3.4, -0.1, -3.75, -0.36, -4.05, -0.44, -4.25, -0.28, -4.12, -0.06]], [MID, 0.075, [-3.02, -0.46, -3.3, -0.28, -3.42, 0.05, -3.34, 0.42, -3.56, 0.62, -3.76, 0.46, -3.66, 0.26]],
  [MID, 0.085, [2.95, -0.02, 3.42, -0.08, 3.75, -0.32, 4.02, -0.48, 4.28, -0.34, 4.26, -0.1, 4.08, 0]], [MID, 0.075, [3.12, -0.62, 3.42, -0.36, 3.56, 0.02, 3.5, 0.36, 3.66, 0.6, 3.9, 0.5, 3.96, 0.24]],
  // the staffs' lower ends beyond the frame, with the snakes' tails in a figure of eight
  [MID, 0.055, [-2.2, -3.42, -3.25, -4], 1], [MID, 0.055, [2.15, -3.5, 3.2, -4.12], 1],
  [MID, 0.075, [-2.02, -3.62, -2.2, -3.86, -2.48, -3.86, -2.75, -3.7, -3.02, -3.6, -3.26, -3.74, -3.3, -4.02, -3.06, -4.2, -2.84, -4.06, -2.7, -3.78, -2.6, -3.5, -2.4, -3.3, -2.22, -3.4]],
  [MID, 0.075, [2.02, -3.72, 2.28, -3.98, 2.58, -3.9, 2.9, -3.74, 3.15, -3.72, 3.28, -3.94, 3.18, -4.22, 2.9, -4.28, 2.72, -4.06, 2.72, -3.76, 2.66, -3.46, 2.44, -3.32, 2.16, -3.5]],
  // the scrolls under the frame
  ...both(MID, 0.085, [-1.58, -4.62, -1.54, -4.38, -1.28, -4.26, -1.02, -4.42, -0.86, -4.74, -0.6, -4.96, -0.3, -4.94, -0.15, -4.7, -0.28, -4.5, -0.5, -4.53, -0.54, -4.7, -0.42, -4.78]), ...both(MID, 0.07, [-0.96, -4.68, -1.14, -4.52, -1.3, -4.56]),
];
// balls and hubs: height, radius, place;  rings: height, middle radius, half width, place
const BALLS = [[HIGH + 0.02, 0.29, -5.04, 0.88], [HIGH + 0.02, 0.3, 5.16, 0.82], [MID, 0.09, -3.1, 2.65], [LOW, 0.07, -1.24, 2.5]];
const RINGS = [[HIGH + 0.02, 2.565, 0.165, 0.06, -1.67], [MID, 0.41, 0.065, -3.1, 2.65], [LOW, 0.3, 0.05, -1.24, 2.5]];
const SPOKES = [[-3.1, 2.65, 0.4, 8, MID - 0.04], [-1.24, 2.5, 0.29, 8, LOW - 0.03]];
// cuts into what stands there: depth, half width, points
const CUTS = [
  // feathers
  ...[[-4.36, 1.24, -3.78, 1.36], [-4.36, 1.04, -3.95, 1.12], [-4.36, 0.84, -4.1, 0.88], [-5.12, 0.1, -4.78, 0.2], [-5.14, -0.12, -4.74, 0], [-5.14, -0.36, -4.84, -0.2],
    [3.9, 1.3, 4.52, 1.22], [3.98, 1.08, 4.5, 1.02], [4.08, 0.86, 4.5, 0.82], [4.64, 0.2, 4.7, -0.24], [4.86, 0.1, 4.92, -0.52], [5.06, 0.06, 5.1, -0.78]].map((p) => [0.06, 0.05, p]),
  // folds of the ribbon
  ...[[-1.15, 1.66, -0.98, 1.1], [-1.55, 1.4, -1.36, 0.92], [-1.98, 1.05, -1.7, 0.7], [-2.4, 0.66, -2.05, 0.4], [-2.74, 0.12, -2.4, -0.02], [-3, -0.4, -2.62, -0.46], [-3.2, -0.98, -2.86, -0.92], [-3.44, -1.5, -3, -1.38], [-3.4, -1.94, -3.05, -1.75],
    [1.3, 1.6, 1.15, 1.06], [1.78, 1.38, 1.52, 0.9], [2.16, 1, 1.88, 0.62], [2.5, 0.52, 2.16, 0.26], [2.86, 0.06, 2.46, -0.1], [3.2, -0.42, 2.74, -0.5], [3.28, -1, 2.92, -0.98], [3.62, -1.44, 3, -1.36], [3.72, -1.86, 3.24, -1.76]].map((p) => [0.05, 0.05, p]),
  // the horse: shoulder and thigh; the groom's arm
  [0.05, 0.045, [1.42, 4.08, 1.46, 3.72, 1.6, 3.36]], [0.05, 0.05, [0.26, 3.42, 0.16, 3.16]], [0.07, 0.05, [3.5, 3.32, 3.56, 3.2, 3.46, 3.1]],
];

const TAU = Math.PI * 2;
/** Points through a list of places: a smooth curve, or straight pieces. */
function along(p, straight) {
  const n = p.length / 2, at = (i) => { const j = Math.max(0, Math.min(n - 1, i)); return [p[j * 2], p[j * 2 + 1]]; }, out = [at(0)];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = straight ? 1 : 6;
    for (let k = 1; k <= m; k++) { const t = k / m, f = (q) => (straight ? c[q] : 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)); out.push([f(0), f(1)]); }
  }
  return out;
}

/** The relief as heights in mm of the pictures' scale, on n x n points over the square of half width `half`; row 0 is the lowest v. */
export function paintRelief(n, half) {
  const H = new Float32Array(n * n), near = new Float32Array(n * n), cut = new Float32Array(n * n), px = n / (2 * half), clampI = (v) => Math.max(0, Math.min(n - 1, v));
  const toI = (v) => (v + half) * px - 0.5, toV = (i) => (i + 0.5) / px - half;
  const box = (u0, u1, v0, v1, fn) => { const a = clampI(Math.floor(toI(u0))), b = clampI(Math.ceil(toI(u1))), c = clampI(Math.floor(toI(v0))), d = clampI(Math.ceil(toI(v1))); for (let j = c; j <= d; j++) { const v = toV(j); for (let i = a; i <= b; i++) fn(j * n + i, toV(i), v); } };
  const round = (t) => (t >= 1 ? 1 : t <= 0 ? 0 : Math.sqrt(1 - (1 - t) * (1 - t)));
  const segment = (p, q, reach, fn) => {
    const du = q[0] - p[0], dv = q[1] - p[1], l = du * du + dv * dv || 1e-9;
    box(Math.min(p[0], q[0]) - reach, Math.max(p[0], q[0]) + reach, Math.min(p[1], q[1]) - reach, Math.max(p[1], q[1]) + reach, (o, u, v) => {
      const t = Math.max(0, Math.min(1, ((u - p[0]) * du + (v - p[1]) * dv) / l)), x = u - p[0] - t * du, y = v - p[1] - t * dv, d = x * x + y * y;
      if (d < reach * reach) fn(o, Math.sqrt(d));
    });
  };
  const raise = (o, h) => { if (h > H[o]) H[o] = h; };
  for (const [h, r, p] of SHAPES) {
    const m = p.length / 2, P = Array.from({ length: m }, (_, i) => [p[i * 2], p[i * 2 + 1]]);
    let v0 = 9, v1 = -9; for (const q of P) { v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); }
    const rows = [clampI(Math.floor(toI(v0))), clampI(Math.ceil(toI(v1)))], spans = [];
    for (let j = rows[0]; j <= rows[1]; j++) {
      const v = toV(j), xs = [];
      for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; if ((a[1] > v) !== (b[1] > v)) xs.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) { const a = clampI(Math.ceil(toI(xs[i]))), b = clampI(Math.floor(toI(xs[i + 1]))); if (b >= a) { spans.push(j * n + a, j * n + b); near.fill(r, j * n + a, j * n + b + 1); } }
    }
    for (let i = 0; i < m; i++) segment(P[i], P[(i + 1) % m], r, (o, d) => { if (d < near[o]) near[o] = d; });
    for (let i = 0; i < spans.length; i += 2) for (let o = spans[i]; o <= spans[i + 1]; o++) { raise(o, h * round(near[o] / r)); near[o] = 0; }
  }
  // the lay of the rope bar, leaning outward on both sides of the knot
  box(-4.6, 4.5, 1.74, 2.22, (o, u, v) => { if (H[o] > 0 && H[o] <= 0.151 && Math.abs(u - 0.07) > 0.3) { const t = (Math.abs(u) - (v - 1.98) * (u < 0 ? -1 : -1.1)) / 0.345, f = t - Math.floor(t); H[o] *= 0.45 + 0.55 * round(Math.min(f, 1 - f) * 3.2); } });
  for (const [h, w, p, straight] of CORDS) { const c = along(p, straight); for (let i = 0; i + 1 < c.length; i++) segment(c[i], c[i + 1], w, (o, d) => raise(o, h * round((1 - d / w) * 1.3))); }
  for (const [u, v, r, k, h] of SPOKES) for (let i = 0; i < k; i++) segment([u, v], [u + r * Math.cos(TAU * (i + 0.5) / k), v + r * Math.sin(TAU * (i + 0.5) / k)], 0.035, (o, d) => raise(o, h * round((1 - d / 0.035) * 1.3)));
  for (const [h, r, u, v] of BALLS) box(u - r, u + r, v - r, v + r, (o, x, y) => raise(o, h * round((1 - Math.hypot(x - u, y - v) / r) * 1.2)));
  for (const [h, r, w, u, v] of RINGS) box(u - r - w, u + r + w, v - r - w, v + r + w, (o, x, y) => { const d = Math.abs(Math.hypot(x - u, y - v) - r); if (d < w) raise(o, h * round((1 - d / w) * 1.3)); });
  for (const [h, w, p] of CUTS) { const c = along(p, p.length < 6); for (let i = 0; i + 1 < c.length; i++) segment(c[i], c[i + 1], w, (o, d) => { const q = h * (1 - (d / w) ** 2); if (q > cut[o]) cut[o] = q; }); }
  for (let o = 0; o < H.length; o++) if (cut[o] > 0 && H[o] > 0) H[o] = Math.max(0.02, H[o] - cut[o]);
  return H;
}

/** Mean over a square of 2 k + 1 points: how the surroundings of a point lie, for the shade at the foot of the relief. */
export function spread(H, n, k) {
  const T = new Float32Array(n * n), out = new Float32Array(n * n), w = 2 * k + 1;
  for (const [from, to, step, line] of [[H, T, 1, n], [T, out, n, 1]]) for (let a = 0; a < n; a++) {
    const s = a * line; let sum = 0;
    for (let i = -k; i <= k; i++) sum += from[s + Math.max(0, Math.min(n - 1, i)) * step];
    for (let i = 0; i < n; i++) { to[s + i * step] = sum / w; sum += from[s + Math.min(n - 1, i + k + 1) * step] - from[s + Math.max(0, i - k) * step]; }
  }
  return out;
}

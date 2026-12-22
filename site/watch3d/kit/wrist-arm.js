// The arm of the wrist view as numbers: its shape as a triangle mesh and its skin as maps. No three.js, so node can
// check it. Drawn for a wrist 193 mm round and scaled to others. Axes, from the middle of the wrist under the watch:
// x along the arm to the hand, y across to the little finger's side (12 o'clock; it is a left arm), z out of its back.
import { WIDE, DEEP, SQUARE } from './wrist-fit.js';

const D = Math.PI / 180, { min, max, abs, hypot, exp, sin, cos, floor, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bell = (v, s) => exp(-0.5 * (v / s) ** 2);

// ---- Shape: a distance field (roughly millimetres to the skin, negative inside), so that parts can melt into each other.

// The forearm and wrist: half width, half depth, squareness and height of the middle, along x. Between -28 and 26, under
// the watch and bracelet, it does not change: there it is exactly the section the bracelet is fitted to.
const ALONG = [
  [-330, 49, 43, 2.1, -4], [-215, 46, 38.5, 2.2, -3], [-130, 38.5, 31.5, 2.5, -1.4], [-66, 32.4, 26.6, 3, -0.4], [-28, WIDE / 2, DEEP / 2, SQUARE, 0],
  [26, WIDE / 2, DEEP / 2, SQUARE, 0], [42, 31.4, 23.4, 2.9, -0.6], [60, 34, 20, 2.7, -1.6], [90, 39, 15, 2.5, -2.4],
];
function section(x) {
  let i = 0; while (i < ALONG.length - 2 && x > ALONG[i + 1][0]) i++;
  const u = ALONG[i], v = ALONG[i + 1], k = ease(u[0], v[0], x);
  return u.map((q, j) => q + (v[j] - q) * k);
}
const SECTIONS = Array.from({ length: 851 }, (_, i) => section(-330 + i * 0.5));
function limb(x, y, z) {
  const f0 = clamp((x + 330) * 2, 0, 849.999), i = f0 | 0, w = f0 - i, S = SECTIONS[i], T = SECTIONS[i + 1], mix = (j) => S[j] + (T[j] - S[j]) * w;
  const a = mix(1), b = mix(2), n = mix(3), u = abs(y) / a, v = abs(z - mix(4)) / b;
  const un = u ** (n - 1), vn = v ** (n - 1), q = un * u + vn * v;
  if (q < 1e-6) return -b;
  const f = q ** (1 / n), g = f / q;                       // |grad f| = f^(1-n) (u^(n-1)/a, v^(n-1)/b)
  let d = (f - 1) / hypot(g * un / a, g * vn / b);
  if (x < -30 && d < 30) {
    // the muscles: the long one down the thumb's side, the straighteners on the back, the flexors inside; between them the
    // edge of the radius, and on the other side the furrow along the ulna
    const t = Math.atan2(y, z) / D, on = ease(-34, -110, x), up = ease(-90, -230, x);
    d -= on * (0.9 * bell(t + 62, 9) - 1.0 * bell(t + 40, 11) - 1.3 * bell(t - 74, 8) + 0.8 * bell(t - 90, 8)) + up * (4.6 * bell(t + 74, 24) + 2.8 * bell(t - 22, 26) + 2.4 * bell(t - 128, 30) - 1.6 * bell(t + 22, 12));
  }
  return d;
}
/** A cone with round ends, from a to b, ra to rb thick. */
function cone(a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ll = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / ll, 0, 1);
    return hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
  };
}
const ball = (c, r) => (x, y, z) => { const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = (z - c[2]) / r[2], l = hypot(u, v, w); return (l - 1) * min(r[0], r[1], r[2]); };
const melt = (a, b, k) => { if (k < 0.01) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };

// A finger or the thumb: its joints, how thick it is along the way, and which way its nail faces. s counts along it by
// joints: 0 the knuckle, 1 and 2 the next two, 3 the tip.
const THICK = [[0, 1], [0.35, 0.98], [0.7, 0.9], [1, 0.97], [1.45, 0.83], [2, 0.86], [2.4, 0.83], [2.75, 0.76], [3, 0.62]];
function thickness(s, line) {
  const at_ = (q) => { let i = 0; while (i < line.length - 2 && q > line[i + 1][0]) i++; const [a, u] = line[i], [b, v] = line[i + 1]; return u + (v - u) * clamp((q - a) / (b - a), -1, 1); };
  let t = 0, w = 0; for (let k = -6; k <= 6; k++) { const g = bell(k, 3); t += at_(s + k * 0.045) * g; w += g; } return t / w;
}
function digit(joints, r, up, line = THICK) {
  const R = Array.from({ length: 121 }, (_, i) => r * thickness(i / 40, line));
  const bones = joints.slice(1).map((b, i) => { const a = joints[i], v = b.map((q, j) => q - a[j]), l = hypot(...v), n = up.map((q, j) => q - v[j] * (up[0] * v[0] + up[1] * v[1] + up[2] * v[2]) / l / l), m = hypot(...n), d = n.map(q => q / m), t = v.map(q => q / l);
    return { a, v, ll: l * l, d, e: [d[1] * t[2] - d[2] * t[1], d[2] * t[0] - d[0] * t[2], d[0] * t[1] - d[1] * t[0]] }; });
  // where along a finger a place is, for its creases and nail: 40 times the nearest joint's number, and how many mm past it
  // (joint 3 is the tip), counted straight across the bend
  const mids = joints.map((_, i) => { const u = bones[max(0, i - 1)], v = bones[min(2, i)], q = u.v.map((c, j) => c / Math.sqrt(u.ll) + v.v[j] / Math.sqrt(v.ll)), l = hypot(...q); return q.map(c => c / l); });
  const place = (x, y, z, s) => { const j = s < 0.5 ? 0 : s < 1.5 ? 1 : s < 2.3 ? 2 : 3, p = joints[j], m = mids[j]; return 40 * j + clamp((x - p[0]) * m[0] + (y - p[1]) * m[1] + (z - p[2]) * m[2], -19, 19); };
  const lo = [0, 1, 2].map(j => min(...joints.map(q => q[j])) - r), hi = [0, 1, 2].map(j => max(...joints.map(q => q[j])) + r);
  // out: distance, s, how far to the side of its middle, how far to its back
  const near = (x, y, z, out) => {
    const away = hypot(max(lo[0] - x, x - hi[0], 0), max(lo[1] - y, y - hi[1], 0), max(lo[2] - z, z - hi[2], 0));
    out[0] = 1e3; out[1] = 0; out[2] = out[3] = 0;
    if (away > 14) { out[0] = away; return out; }
    for (let i = 0; i < bones.length; i++) {
      const { a, v, ll, d, e } = bones[i], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * v[0] + py * v[1] + pz * v[2]) / ll, 0, 1);
      const qx = px - v[0] * t, qy = py - v[1] * t, qz = pz - v[2] * t, side = qx * e[0] + qy * e[1] + qz * e[2], back = qx * d[0] + qy * d[1] + qz * d[2], s = i + t;
      // a fingertip is wider than it is deep, and flat on its back where the nail is
      const flat = ease(1.6, 2.6, s), f = 1 + (back > 0 ? 0.24 : 0.1) * flat, g = hypot(qx, qy, qz), l = hypot(g, back * Math.sqrt(f * f - 1)), h = l - R[min(120, s * 40 | 0)] - (R[min(120, (s * 40 | 0) + 1)] - R[min(120, s * 40 | 0)]) * (s * 40 % 1);
      if (h < out[0]) { out[0] = h; out[1] = s; out[2] = side; out[3] = back; }
    }
    return out;
  };
  near.place = place;
  return near;
}

// The hand hangs relaxed. Each finger: its knuckle, how thick it is, the lengths of its three bones, how far each is bent
// down, and how far it leans to the side as it goes.
export const KNUCKLES = [[113, -27, 8.4], [118, -7.4, 10.8], [112, 11.6, 9.6], [102, 28.4, 5.6]];
const FINGERS = [[10.1, [43, 26, 22], [-17, -47, -62], -0.05], [10.3, [47, 30, 23], [-20, -54, -72], 0.005], [9.8, [44, 28, 23], [-23, -60, -79], 0.05], [8.6, [35, 20, 20], [-25, -61, -80], 0.12]];
const chain = (k, bones, bend, lean) => { const out = [k]; let p = k; bones.forEach((l, i) => { p = [p[0] + l * cos(bend[i] * D) * cos(lean), p[1] + l * sin(lean) * (1 - 0.35 * i), p[2] + l * sin(bend[i] * D)]; out.push(p); }); return out; };
export const JOINTS = FINGERS.map(([, bones, bend, lean], i) => chain(KNUCKLES[i], bones, bend, lean));
export const THUMB = [[88, -45, -9], [118, -57, -15], [145, -58, -23]];
const THUMB_UP = [0.12, -0.60, 0.79];
const fingers = FINGERS.map(([r], i) => digit(JOINTS[i], r, [0, 0.05 * (i - 1), 1]));
// (the thumb has a joint fewer: its s starts at 1)
const thumb = digit([[51, -22, -7], ...THUMB], 11.2, THUMB_UP, [[0, 1.22], [0.5, 1.02], [0.85, 1.0], [1, 1.05], [1.5, 0.86], [2, 0.93], [2.45, 0.93], [2.75, 0.84], [3, 0.64]]);
const metacarpals = KNUCKLES.map((k, i) => cone([14, [-13, -5, 4, 12][i], 4.5], [k[0] - 5, k[1], k[2] - 1.6], 14, FINGERS[i][0] * 0.94));
const heads = KNUCKLES.map((k, i) => ball([k[0] - 1, k[1], k[2] + 0.6], [11.5, 8.6, FINGERS[i][0] + 1.0]));
const palm = ball([82, 1, -7], [42, 35, 14]), heel = ball([66, -20, -13], [30, 17, 14.5]), blade = ball([79, 25, -9], [34, 12.5, 14.5]);
const between = cone([70, -25, -4], [101, -33, -3.5], 13.5, 8.2);        // the muscle between thumb and forefinger
const web = ball([95, -41, -8], [22, 13, 6]);
const webs = [0, 1, 2].map(i => { const a = JOINTS[i], b = JOINTS[i + 1], at = (j, t) => j[0].map((q, k) => q + (j[1][k] - q) * t - (k === 2 ? 3 : 0)); return cone(at(a, 0.36), at(b, i === 2 ? 0.46 : 0.38), 6.6, 6.2); });
const ulna = ball([43.5, 17.2, 14.6], [18.5, 12.6, 12.6]);

// The cords that straighten the fingers, fanning over the back of the hand, and the thumb's, which stands off the wrist.
export const TENDONS = [...KNUCKLES.map(([x, y], i) => [[46, y * 0.2 - 1], [72, y * 0.58], [x - 4, y * 0.985], [[1.6, 1.8, 1.6, 1.1][i]]]), [[40, -13], [64, -29], [86, -43], [1]]];
function cords(x, y) {
  let h = 0;
  for (const [a, b, c, [v]] of TENDONS) {
    if (x < a[0] - 6 || x > c[0] + 4) continue;
    let d = 1e3, along = 0;
    for (const [p, q, o] of [[a, b, 0], [b, c, 0.5]]) { const dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy), 0, 1), e = hypot(x - p[0] - dx * t, y - p[1] - dy * t); if (e < d) { d = e; along = o + t / 2; } }
    h += v * ease(0, 0.2, along) * (0.55 + 0.45 * ease(0.2, 0.6, along)) * (1 - 0.6 * ease(0.86, 1, along)) * bell(d, 1.7);
  }
  return h;
}

const F1 = [0, 0, 0, 0];
/** The distance to the skin; on, if given, gets where on a finger the nearest skin is: along it (see place), side, back, and how much finger
 *  rather than hand it is (0 to 1). */
export function skinAt(x, y, z, on) {
  if (on) on[0] = on[1] = on[2] = on[3] = 0;
  let d = x < 92 ? limb(x, y, z) : 1e3;
  // The hand and the bump at the wrist's outer side set in past the watch: up to 24 the section is left exactly alone.
  if (x <= 24) return d;
  const set = ease(24, 88, x), rise = ease(24, 40, x), bump = ulna(x, y, z) + 3 * (1 - rise);
  let hand = 1e3;
  for (const m of metacarpals) hand = melt(hand, m(x, y, z), 15);
  hand = melt(melt(melt(hand, palm(x, y, z), 12), heel(x, y, z), 12), blade(x, y, z), 12);
  hand = melt(hand, between(x, y, z), 11); hand = melt(hand, web(x, y, z), 9);
  for (const h of heads) hand = melt(hand, h(x, y, z), 5);
  thumb(x, y, z, F1);
  { const s = F1[1], t = F1[0]; if (on && t < hand) { on[0] = thumb.place(x, y, z, s); on[1] = F1[2]; on[2] = F1[3]; on[3] = ease(1.3, 1.75, s); }
    hand = melt(hand, t, 11 - 8 * ease(90, 116, x)); }
  if (x > 82) {
    let all = 1e3, s0 = 0;
    for (let i = 0; i < 4; i++) {
      fingers[i](x, y, z, F1);
      const s = F1[1], k = 7 - 6.4 * ease(0.15, 0.7, max(s, s0)), t = F1[0];
      if (on && t < all && t < hand + 1.5) { on[0] = fingers[i].place(x, y, z, s); on[1] = F1[2]; on[2] = F1[3]; on[3] = ease(0.25, 0.6, s); }
      if (t < all) s0 = s;
      all = melt(all, t, k);
    }
    for (const w of webs) all = melt(all, w(x, y, z), 4);
    hand = melt(hand, all, 9);
  }
  if (z > -2 && hand < 6 && x < 124) hand -= cords(x, y) * ease(-2, 6, z);
  // the wrist turns into the hand a little at a time, so neither has an edge there
  return x < 92 ? melt(d + (hand - d) * set, bump, 11 * rise) : hand;
}

// The grid the skin is found on: fine over the hand, long along the forearm, where little changes.
function steps() {
  const at = [-300]; let x = -300;
  while (x < 192) { x += x < -60 ? 6.4 : x < 18 ? 4.2 : x < 34 ? 2.2 : 1.75; at.push(x); }
  return at;
}
/** The skin as triangles: { position, normal, finger, index }, for a wrist k times the size drawn. Surface nets on a grid,
 *  then each corner is brought onto the skin exactly and given its true normal, so the coarse grid does not show. */
export function armMesh(k = 1, cell = 1.9) {
  const xs = steps(), lo = [-300, -72, -84], nx = xs.length - 1, ny = Math.ceil(134 / cell), nz = Math.ceil(134 / cell);
  const X = nx + 1, Y = ny + 1, field = new Float32Array(X * Y * (nz + 1)).fill(99), B = 4;
  // Only the blocks the skin passes through are worked out corner by corner.
  for (let c = 0; c <= nz; c += B) for (let b = 0; b <= ny; b += B) for (let a = 0; a <= nx; a += B) {
    const h = (B - 1) / 2, a1 = min(nx, a + B - 1), wide = xs[a1] - xs[a], d = skinAt((xs[a] + xs[a1]) / 2, lo[1] + (b + h) * cell, lo[2] + (c + h) * cell), skip = abs(d) > hypot(wide / 2, h * cell, h * cell) * 1.25 + 7;
    for (let r = c; r < min(c + B, nz + 1); r++) for (let q = b; q < min(b + B, ny + 1); q++) for (let p = a; p < min(a + B, nx + 1); p++) {
      field[p + X * (q + Y * r)] = p === 0 ? 99 : skip ? d : skinAt(xs[p], lo[1] + q * cell, lo[2] + r * cell);
    }
  }
  const at = new Int32Array(field.length).fill(-1), pos = [], index = [], size = [];
  const corners = [0, 1, X, X + 1, X * Y, X * Y + 1, X * Y + X, X * Y + X + 1];
  const edges = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) edges.push([i, i | b]);
  for (let r = 0; r < nz; r++) for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) {
    const o = p + X * (q + Y * r); let mask = 0;
    for (let i = 0; i < 8; i++) if (field[o + corners[i]] < 0) mask |= 1 << i;
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [i, j] of edges) {
      const u = field[o + corners[i]], v = field[o + corners[j]]; if ((u < 0) === (v < 0)) continue;
      const t = u / (u - v); n++;
      sx += (i & 1) + ((j & 1) - (i & 1)) * t; sy += (i >> 1 & 1) + ((j >> 1 & 1) - (i >> 1 & 1)) * t; sz += (i >> 2) + ((j >> 2) - (i >> 2)) * t;
    }
    at[o] = pos.length / 3; size.push(xs[p + 1] - xs[p]);
    pos.push(xs[p] + (xs[p + 1] - xs[p]) * sx / n, lo[1] + (q + sy / n) * cell, lo[2] + (r + sz / n) * cell);
  }
  for (let r = 1; r < nz; r++) for (let q = 1; q < ny; q++) for (let p = 1; p < nx; p++) {
    const o = p + X * (q + Y * r), here = field[o] < 0;
    for (const [e, u, v] of [[1, X, X * Y], [X, X * Y, 1], [X * Y, 1, X]]) {
      if (here === field[o + e] < 0) continue;
      const a = at[o], b = at[o - u], c = at[o - u - v], d = at[o - v];
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      if (here) index.push(a, b, c, a, c, d); else index.push(a, c, b, a, d, c);
    }
  }
  const n = pos.length / 3, position = new Float32Array(pos), normal = new Float32Array(n * 3), finger = new Float32Array(n * 4), E = 0.3, on = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    let x = position[3 * i], y = position[3 * i + 1], z = position[3 * i + 2], gx, gy, gz;
    for (let pass = 0; ; pass++) {
      gx = skinAt(x + E, y, z) - skinAt(x - E, y, z); gy = skinAt(x, y + E, z) - skinAt(x, y - E, z); gz = skinAt(x, y, z + E) - skinAt(x, y, z - E);
      const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (pass === 3 || x < xs[1] + 3) break;     // the open end keeps its flat cap
      const d = clamp(skinAt(x, y, z) / max(0.5, l / (2 * E)), -cell, cell); x -= gx * d; y -= gy * d; z -= gz * d;
    }
    skinAt(x, y, z, on); finger.set(on, 4 * i);
    position.set([x * k, y * k, z * k], 3 * i); normal.set([gx, gy, gz], 3 * i);
  }
  return { position, normal, finger, index: new Uint32Array(index) };
}

// ---- Skin. The first two maps are laid round the arm: across them x from MAP.x0 to MAP.x1, up them the angle round from the
// back of the arm (0.5 is the back, 0 and 1 the inside). They hold what lies under the skin or raises it.
export const MAP = { w: 1536, h: 1024, x0: -300, x1: 170, slope: 0.5 };
/** A place on the back of the hand, by its x and y: [x, degrees round from the back, + to the little finger]. */
const back = (x, y) => {
  let a = 0, b = 50; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (skinAt(x, y, m) < 0) a = m; else b = m; }
  return [x, Math.atan2(y, b) / D];
};
/** The skin in the direction `deg` round the arm at x, as [y, z, distance from the axis]. */
export function skinOut(x, deg) {
  const s = sin(deg * D), c = cos(deg * D); let a = 6, b = 70;
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (skinAt(x, m * s, m * c) < 0) a = m; else b = m; }
  return [b * s, b * c, b];
}
/** Veins: [how strongly it shows, thickness in mm, points]. The trunks; branches grow from them in skinMaps. */
const veins = () => [
  // the back of the hand: from between the knuckles into a slanting arch, and on to either side of the wrist
  [0.8, 1.35, [back(110, -17), back(99, -17), back(88, -19.5), back(76, -24), back(66, -25)]],
  [1, 1.55, [back(113, 2.4), back(101, 2.6), back(90, 0.5), back(78, -5.5), back(64, -14)]],
  [0.95, 1.5, [back(106, 20), back(95, 19), back(85, 15.5), back(76, 15), back(64, 12.5)]],
  [0.7, 1.15, [back(98, 2.3), back(87, 7), back(76, 15)]],
  [0.65, 1.2, [back(80, -22.5), back(71, -19), back(62, -13.5)]],
  // the thumb's side and up the forearm; the little finger's side round to the inside
  [0.95, 1.7, [back(66, -25), back(55, -24), back(46, -24), [36, -58], [20, -63], [-4, -69], [-30, -66], [-58, -62], [-96, -51], [-150, -43], [-215, -38], [-300, -36]]],
  [0.7, 1.4, [back(64, -14), back(54, -10), back(44, -8), [30, -22], [14, -34], [-8, -40], [-30, -66]]],
  [0.8, 1.4, [back(64, 12.5), back(53, 9), [42, 14], [28, 33], [8, 43], [-20, 47], [-60, 58], [-112, 63], [-190, 70], [-300, 74]]],
  [0.62, 1.25, [[-58, -62], [-72, -47], [-92, -31], [-128, -20], [-180, -15], [-240, -4]]],
  [0.5, 1.1, [[-20, 47], [-46, 32], [-88, 24], [-128, 9], [-180, -15]]],
  // the inside of the wrist
  [0.95, 1.4, [[48, -116], [26, -110], [6, -113], [-18, -107], [-60, -110], [-112, -103], [-180, -108]]],
  [0.85, 1.3, [[44, -148], [22, -140], [-4, -146], [-40, -139], [-92, -146], [-160, -138]]],
  [0.75, 1.1, [[22, -140], [6, -128], [-18, -107]]],
  [0.75, 1.2, [[42, 172], [14, 167], [-16, 173], [-60, 166], [-130, 171]]],
  [0.65, 1.2, [[34, 134], [6, 129], [-30, 135], [-90, 128], [-170, 134]]],
];

/** The maps, as bytes for textures.
 *  under: MAP.w by MAP.h, RGBA: how strongly a vein shows; how pink the skin is; the slope of the skin along x and round it
 *  tone:  half that size, RGBA: freckles; how pale and yellow (over tendon and bone); blotches; unused
 *  grain: 512 square, repeats every 14 mm: RG its slope, B how deep in a skin line or pore, A mottling */
export function skinMaps(rand) {
  const { w, h, x0, x1 } = MAP, mmx = (x1 - x0) / w, mmy = 2 * PI * 28 / h, sheet = () => new Float32Array(w * h), vein = sheet(), high = sheet(), pink = sheet(), pale = sheet(), spot = sheet();
  const dab = (map, x, deg, r, v, add, ry_ = r) => {
    const cx = (x - x0) / mmx, cy = (deg / 360 + 0.5) * h, rx = Math.ceil(3 * r / mmx), ry = Math.ceil(3 * ry_ / mmy);
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      const px = Math.round(cx) + i, py = ((Math.round(cy) + j) % h + h) % h; if (px < 0 || px >= w) continue;
      const u = (px - cx) * mmx / r, q = (Math.round(cy) + j - cy) * mmy / ry_, g = v * exp(-0.5 * (u * u + q * q)), o = py * w + px;
      map[o] = add ? map[o] + g : max(map[o], g);
    }
  };
  // noise along a line: smooth, never repeating
  const wander = (step) => { const p = Array.from({ length: 400 }, rand); return (s) => { const i = floor(s / step), t = s / step - i, k = t * t * (3 - 2 * t), a = p[((i % 400) + 400) % 400], b = p[(((i + 1) % 400) + 400) % 400]; return a + (b - a) * k; }; };
  const spline = (pts, draw) => {
    let along = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)], l = hypot(c[0] - b[0], (c[1] - b[1]) * 0.5), n = Math.ceil(l / 0.5);
      for (let t = 0; t < n; t++) {
        const u = t / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
        draw(f(0), f(1), (i + u) / (pts.length - 1), along + l * u);
      }
      along += l;
    }
  };
  // One vein: it wanders a little, swells and thins, and in places lies too deep to show. ends: does it fade to nothing?
  const run = (s, r, pts, ends, deep) => {
    const sway = wander(17), kink = wander(6), depth = wander(34), swell = wander(9), far = [];
    spline(pts, (x, deg, u, l) => {
      const hand = ease(20, 60, x), e = deg + (5.5 - 2.5 * hand) * (sway(l) - 0.5) + (2 - 1.4 * hand) * (kink(l) - 0.5), show = 0.42 + 0.7 * ease(0.1, 0.8, depth(l)), edge = ends ? ease(0, 0.1, u) * (1 - ease(0.35, 1, u)) : 1;
      const q = s * show * edge * (0.5 + 0.5 * hand) * (deep || 1), rr = r * (0.8 + 0.5 * swell(l)) * (ends ? 1 - 0.5 * u : 1);
      dab(vein, x, e, rr * (1.7 - 0.4 * show), min(1, q)); dab(high, x, e, rr * 0.95, 0.5 * q * q * (0.35 + 0.65 * hand));
      far.push([x, e, l, show]);
    });
    return far;
  };
  for (const [s, r, pts] of veins()) {
    const line = run(s, r, pts), length = line[line.length - 1][2];
    // branches: at a slant to it, thinner, fading out as they go down
    for (let l = 10 + rand() * 20; l < length - 8; l += 22 + rand() * 46) {
      const i = min(line.length - 2, line.findIndex(q => q[2] >= l)), [x, e] = line[i], [x2, e2] = line[min(line.length - 1, i + 6)], hand = x > 40, seen = line[i][3]; if (seen < 0.6) continue;
      let way = Math.atan2((e2 - e) * 0.5, x2 - x) + (rand() < 0.5 ? -1 : 1) * (0.4 + rand() * 0.4) * (hand ? 0.6 : 1); const long = (hand ? 13 : 26) + rand() * (hand ? 14 : 44), at_ = [[x, e]];
      for (let k = 1; k <= 4; k++) { way += (rand() - 0.5) * (hand ? 0.35 : 0.6); const p = at_[k - 1]; at_.push([p[0] + cos(way) * long / 4, p[1] + sin(way) * long / 4 * 2]); }
      if (at_[4][0] < 106) run(s * 0.8 * seen, r * 0.7, at_, true);
    }
  }
  const raised = high.slice(); high.fill(0);
  // over the cords the skin is pale and a little yellow, and pinker between them; fine lines cross the knuckles
  TENDONS.forEach(([a, b, c, [v]]) => spline([a, b, c].map(p => back(...p)), (x, deg, u) => dab(pale, x, deg, 2, 0.5 * v * ease(0.05, 0.4, u) * (1 - 0.5 * ease(0.85, 1, u)))));
  KNUCKLES.forEach(([x, y], n) => {
    const deg = back(x, y)[1]; dab(pink, x + 1, deg, 7, 0.42, true); dab(pink, x + 8, deg, 7, 0.26, true); dab(pale, x - 1, deg, 3, 0.55);
    for (let i = -5; i <= 5; i++) {
      const bow = wander(4), long = 6.5 - abs(i) * 0.5 + rand() * 2, v = (0.06 - 0.007 * abs(i)) * (0.6 + 0.6 * rand()), off = (rand() - 0.5) * 3;
      for (let q = -long; q <= long; q += 0.35) dab(high, x + i * 1.75 + 1.6 * (bow(q + 40) - 0.5) - 0.012 * i * q * q, back(x, y + q + off)[1], 0.3, -v * (1 - (q / long) ** 2), true);
    }
  });
  // the creases inside the wrist, and faint ones over its back where the hand bends
  for (const [x, a, b, v] of [[29, 98, 262, 0.10], [36, 106, 254, 0.08], [44, 118, 240, 0.05], [35, -44, 34, 0.028], [39, -50, 24, 0.034], [43.5, -46, 20, 0.024], [33, 52, 98, 0.03], [37.5, 60, 100, 0.025]]) {
    const bow = wander(9), cut = wander(14); for (let g = a; g < b; g += 0.6) dab(high, x + 3 * (bow(g * 0.5 + 60) - 0.5), g, 0.36, -v * (0.3 + 0.9 * cut(g * 0.5 + 90)) * sin(PI * (g - a) / (b - a)) ** 0.4, true);
  }
  for (let i = 0; i < 520; i++) { const r = 3 + rand() * rand() * 15; dab(pink, x0 + rand() * (x1 - x0), rand() * 360 - 180, r, (rand() - 0.5) * 0.42, true, r * (0.6 + rand() * 0.8)); }
  for (let i = 0; i < 6; i++) dab(pink, 60 + rand() * 30, -75 - rand() * 50, 14, 0.09, true);           // the heel of the hand
  dab(pink, 42, 48, 8, 0.4, true); dab(pale, 41, 47, 5, 0.6);                                           // over the bone at the wrist
  // freckles: mostly on the back of the forearm, a few on the hand, of all sizes and seldom round; and three moles
  for (let i = 0; i < 190; i++) { const x = rand() < 0.8 ? x0 + rand() * 290 : rand() * 105, r = 0.35 + rand() * rand() * 1.15; dab(spot, x, (rand() + rand() - 1) * 105, r, 0.12 + 0.5 * rand() * rand(), false, r * (0.7 + 0.6 * rand())); }
  for (const [x, g, r] of [[-47, -28, 0.95], [-112, 34, 1.2], [71, 27, 0.7]]) { dab(spot, x, g, r, 1.3); dab(high, x, g, r, 0.25, true); }
  for (let i = 0; i < high.length; i++) high[i] += raised[i];
  const under = new Uint8Array(w * h * 4), byte = (v) => max(0, min(255, Math.round(v * 255)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, up = ((y + 1) % h) * w + x, dn = ((y + h - 1) % h) * w + x, l = y * w + max(0, x - 1), r = y * w + min(w - 1, x + 1), i = 4 * o;
    under[i] = byte(vein[o]); under[i + 1] = byte(0.35 + pink[o] * 0.55); under[i + 2] = byte(0.5 + (high[r] - high[l]) / (2 * mmx) / MAP.slope / 2); under[i + 3] = byte(0.5 + (high[up] - high[dn]) / (2 * mmy) / MAP.slope / 2);
  }
  // blood lies in the skin as a loose net of blotches: where two broad noises cross
  const W2 = w / 2, H2 = h / 2, tone = new Uint8Array(W2 * H2 * 4), net = [[36, 14], [73, 27], [152, 57]].map(([a, b]) => { const g = Array.from({ length: a * b }, rand); return (u, v) => { u *= a; v *= b; const i = floor(u), j = floor(v), s = u - i, t = v - j, p = s * s * (3 - 2 * s), q = t * t * (3 - 2 * t), at_ = (x, y) => g[(y % b) * a + x % a]; return (at_(i, j) * (1 - p) + at_(i + 1, j) * p) * (1 - q) + (at_(i, j + 1) * (1 - p) + at_(i + 1, j + 1) * p) * q; }; });
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const o = 2 * y * w + 2 * x, i = 4 * (y * W2 + x), u = x / W2, v = y / H2, n = net[0](u, v) * 0.45 + net[1](u, v) * 0.35 + net[2](u, v) * 0.2;
    tone[i] = byte((spot[o] + spot[o + 1] + spot[o + w] + spot[o + w + 1]) / 4); tone[i + 1] = byte(pale[o]); tone[i + 2] = byte(0.5 + (n - 0.5) * 1.7); tone[i + 3] = 255;
  }
  // Fine skin is a net of tiny creases round lozenges about a millimetre across, a finer net within them, and pores.
  const S = 512, fine = new Float32Array(S * S), mott = new Float32Array(S * S), cells = [[13, 0.17, 1], [29, 0.2, 0.42]].map(([C, t, v]) => ({ C, t, v, at: Array.from({ length: C * C }, () => [0.15 + 0.7 * rand(), 0.15 + 0.7 * rand()]) }));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let sum = 0;
    for (const { C, t, v, at } of cells) {
      const u = x / S * C, q = y / S * C, cu = floor(u), cv = floor(q); let a = 9, b = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const s = at[((cv + j + C) % C) * C + (cu + i + C) % C], dx = abs(cu + i + s[0] - u), dy = abs(cv + j + s[1] - q), e = 0.55 * hypot(dx * 0.8, dy) + 0.45 * (dx * 0.8 + dy);   // corners, not rounds: the lines cross
        if (e < a) { b = a; a = e; } else if (e < b) b = e;
      }
      sum -= v * exp(-(((b - a) / t) ** 2));
    }
    fine[y * S + x] = sum + 0.12 * (rand() - 0.5);
    mott[y * S + x] = 0.5 + 0.25 * sin(2 * PI * (x + 80 * sin(2 * PI * y / S)) / S) * sin(4 * PI * y / S);
  }
  for (let i = 0; i < 46; i++) { const cx = rand() * S, cy = rand() * S, r = 2.6 + rand() * 1.8; for (let j = -10; j <= 10; j++) for (let k = -10; k <= 10; k++) fine[(((cy | 0) + j + S) % S) * S + ((cx | 0) + k + S) % S] -= 1.1 * bell(hypot(j, k), r); }
  const grain = new Uint8Array(S * S * 4), F = (x, y) => fine[((y + S) % S) * S + (x + S) % S];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = 4 * (y * S + x); grain[i] = byte(0.5 + (F(x + 1, y) - F(x - 1, y)) * 0.4); grain[i + 1] = byte(0.5 + (F(x, y + 1) - F(x, y - 1)) * 0.4); grain[i + 2] = byte(-F(x, y) * 0.7); grain[i + 3] = byte(mott[y * S + x]); }
  return { under, tone, grain, size: S };
}

/** Hairs: fine and fair, on the back of the forearm and a few on the hand's outer side. For each, its root and how it lies:
 *  { root: [x, y, z], way: [..], lift: [..], long }. */
export function hairs(rand, count = 900) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const hand = rand() < 0.12, x = hand ? 48 + rand() * 40 : -34 - rand() * 250, deg = hand ? 12 + rand() * 60 : (rand() + rand() - 1) * 125 + 12;
    const [y, z] = skinOut(x, deg), e = 0.4, n = [skinAt(x + e, y, z) - skinAt(x - e, y, z), skinAt(x, y + e, z) - skinAt(x, y - e, z), skinAt(x, y, z + e) - skinAt(x, y, z - e)], l = hypot(...n) || 1; for (let j = 0; j < 3; j++) n[j] /= l;
    // they lie along the arm and over towards the little finger
    const a = 0.55 + 0.45 * (rand() - 0.5) + deg * 0.002, r = [0, n[2], -n[1]], way = [cos(a), r[1] * sin(a), r[2] * sin(a)];
    out.push({ root: [x, y, z], way, lift: n, long: (hand ? 3.5 : 5.5) + rand() * (hand ? 3 : 7), bend: 0.25 + 0.4 * rand() });
  }
  return out;
}

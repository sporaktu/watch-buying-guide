// The arm of the wrist view as numbers: its shape as a triangle mesh and its skin as maps. No three.js, so node can
// check it. Drawn for a wrist 193 mm round and scaled to others. Axes, from the middle of the wrist under the watch:
// x along the arm to the hand, y across to the little finger's side (12 o'clock; it is a left arm), z out of its back.
import { WIDE, DEEP, SQUARE } from './wrist-fit.js';

const D = Math.PI / 180, { min, max, abs, hypot, exp, sin, cos, floor, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bell = (v, s) => exp(-0.5 * (v / s) ** 2);

// ---- Shape: a distance field (roughly millimetres to the skin, negative inside), so that parts can melt into each other.

// The forearm and wrist: half width, half depth, squareness, and where the middle is up and across, along x. Between -28
// and 26, under the watch and bracelet, it does not change: there it is exactly the section the bracelet is fitted to.
// Towards the elbow it fills out on the thumb's side; the little finger's side runs nearly straight.
const ALONG = [
  [-330, 54, 48, 2.05, -5, -17], [-215, 50, 43, 2.1, -4, -14.5], [-130, 42.5, 36, 2.25, -2.2, -16], [-76, 34.9, 29.5, 2.5, -0.9, -9.7], [-52, 32.2, 26.8, 2.9, -0.3, -3.8], [-28, WIDE / 2, DEEP / 2, SQUARE, 0, 0],
  [26, WIDE / 2, DEEP / 2, SQUARE, 0, 0], [44, 31, 24, 2.8, -0.4, 0.6], [62, 34, 21, 2.6, -1, 1.2], [92, 40, 16, 2.4, -2.4, 2],
];
function section(x) {
  let i = 0; while (i < ALONG.length - 2 && x > ALONG[i + 1][0]) i++;
  const u = ALONG[i], v = ALONG[i + 1], h = v[0] - u[0], t = (x - u[0]) / h, slope = (k, j) => k < 1 || k > ALONG.length - 2 || ALONG[k][1] === WIDE / 2 ? 0 : (ALONG[k + 1][j] - ALONG[k - 1][j]) / (ALONG[k + 1][0] - ALONG[k - 1][0]);
  return u.map((q, j) => q * (1 + 2 * t) * (1 - t) ** 2 + v[j] * t * t * (3 - 2 * t) + h * (slope(i, j) * t * (1 - t) ** 2 - slope(i + 1, j) * t * t * (1 - t)));
}
const SECTIONS = Array.from({ length: 851 }, (_, i) => section(-330 + i * 0.5));
function limb(x, y, z) {
  const f0 = clamp((x + 330) * 2, 0, 849.999), i = f0 | 0, w = f0 - i, S = SECTIONS[i], T = SECTIONS[i + 1], mix = (j) => S[j] + (T[j] - S[j]) * w;
  y -= mix(5); const a = mix(1), b = mix(2), n = mix(3), u = abs(y) / a, v = abs(z - mix(4)) / b;
  const un = u ** (n - 1), vn = v ** (n - 1), q = un * u + vn * v;
  if (q < 1e-6) return -b;
  const f = q ** (1 / n), g = f / q;                       // |grad f| = f^(1-n) (u^(n-1)/a, v^(n-1)/b)
  let d = (f - 1) / hypot(g * un / a, g * vn / b);
  if (x < -30 && d < 30) {
    // the muscles, all of them soft: the long one down the thumb's side, the straighteners on the back, the flexors inside
    const t = Math.atan2(y, z) / D, on = ease(-34, -110, x), up = ease(-90, -230, x);
    d -= on * (0.4 * bell(t + 62, 16) - 0.4 * bell(t + 34, 16) - 0.4 * bell(t - 74, 14)) + up * (2.6 * bell(t + 74, 28) + 1.8 * bell(t - 22, 30) + 1.8 * bell(t - 128, 32) - 0.6 * bell(t + 22, 18));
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

// The hand is loosely closed and at rest, as it is when its owner reads the time: from above the fingers fall away from
// the knuckles and lean to the little finger's side. Each finger: its knuckle, how thick it is, the lengths of its three
// bones, how far each is bent down, and how far it leans.
export const KNUCKLES = [[103, -23.5, 7], [109, -5.5, 9.6], [102, 14, 8], [92, 31, 3.6]];
const FINGERS = [[10.4, [43, 25, 21], [31, 100, 142], 22], [10.7, [47, 29, 22], [34, 104, 144], 22], [10.1, [44, 27, 22], [30, 102, 144], 22], [8.9, [35, 20, 19], [27, 96, 136], 32]];
const chain = (k, bones, bend, lean) => { const out = [k]; let p = k; bones.forEach((l, i) => { const f = l * cos(bend[i] * D); p = [p[0] + f * cos(lean * D), p[1] + f * sin(lean * D), p[2] - l * sin(bend[i] * D)]; out.push(p); }); return out; };
export const JOINTS = FINGERS.map(([, bones, bend, lean], i) => chain(KNUCKLES[i], bones, bend, lean));
export const THUMB = [[80, -30, -17], [110, -33, -27], [135, -26, -34]];
const THUMB_UP = [0.3, -0.72, 0.62];
const fingers = FINGERS.map(([r], i) => digit(JOINTS[i], r, [0.75, 0.3, 0.6]));
// (the thumb has a joint fewer: its s starts at 1)
const thumb = digit([[46, -17, -9], ...THUMB], 10.8, THUMB_UP, [[0, 1.22], [0.5, 1.02], [0.85, 1.0], [1, 1.05], [1.5, 0.86], [2, 0.93], [2.45, 0.93], [2.75, 0.84], [3, 0.64]]);
const metacarpals = KNUCKLES.map((k, i) => cone([14, [-12, -4, 5, 13][i], 6], [k[0] - 6, k[1], k[2] - 1], 15.5, FINGERS[i][0] * 1.02));
const heads = KNUCKLES.map((k, i) => ball([k[0] - 1, k[1], k[2] + 0.8], [12.5, 10, FINGERS[i][0] + 0.7]));
const palm = ball([78, 2, -7], [42, 38, 16]), heel = ball([64, -20, -11], [32, 17.5, 16]), blade = ball([74, 25.5, -8], [36, 14, 15]);
const between = cone([66, -25, -5], [98, -27, -4], 14, 10.5);            // the muscle between thumb and forefinger
const webs = [0, 1, 2].map(i => { const a = JOINTS[i], b = JOINTS[i + 1], at = (j, t) => j[0].map((q, k) => q + (j[1][k] - q) * t - (k === 2 ? 3 : 0)); return cone(at(a, 0.36), at(b, i === 2 ? 0.42 : 0.36), 7, 6.6); });

/** The wedding band: the middle of it on the ring finger, the way the finger runs there, and the finger's radius under it
 *  (measured on the finished skin, which the joins between the fingers fill out a little). */
export const RING = (() => { const [a, b] = JOINTS[2], v = b.map((q, i) => q - a[i]), l = hypot(...v); return { at: a.map((q, i) => q + v[i] * 0.76), way: v.map(q => q / l), r: 10.35 }; })();

// The cords that straighten the fingers, fanning over the back of the hand, and the thumb's, which stands off the wrist.
export const TENDONS = [...KNUCKLES.map(([x, y], i) => [[46, y * 0.2 - 1], [72, y * 0.58], [x - 4, y * 0.985], [[0.3, 0.4, 0.35, 0.2][i]]]), [[40, -13], [64, -29], [84, -36], [0.25]]];
function cords(x, y) {
  let h = 0;
  for (const [a, b, c, [v]] of TENDONS) {
    if (x < a[0] - 6 || x > c[0] + 4) continue;
    let d = 1e3, along = 0;
    for (const [p, q, o] of [[a, b, 0], [b, c, 0.5]]) { const dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy), 0, 1), e = hypot(x - p[0] - dx * t, y - p[1] - dy * t); if (e < d) { d = e; along = o + t / 2; } }
    h += v * ease(0, 0.2, along) * (0.55 + 0.45 * ease(0.2, 0.6, along)) * (1 - ease(0.8, 1, along)) * bell(d, 2.8);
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
  const set = ease(24, 88, x), ulna = z < 0 ? 0 : 1.5 * bell(x - 42, 7.5) * bell(y - 15, 8) * ease(24, 34, x) * ease(0, 14, z);   // the end of the ulna, a soft bump
  let hand = 1e3;
  for (const m of metacarpals) hand = melt(hand, m(x, y, z), 18);
  hand = melt(melt(melt(hand, palm(x, y, z), 12), heel(x, y, z), 12), blade(x, y, z), 12);
  hand = melt(hand, between(x, y, z), 14);
  for (const h of heads) hand = melt(hand, h(x, y, z), 5.5);
  thumb(x, y, z, F1);
  { const s = F1[1], t = F1[0]; if (on && t < hand) { on[0] = thumb.place(x, y, z, s); on[1] = F1[2]; on[2] = F1[3]; on[3] = ease(1.3, 1.75, s); }
    hand = melt(hand, t, 11 - 7.5 * ease(76, 100, x)); }
  if (x > 62) {
    let all = 1e3, s0 = 0;
    for (let i = 0; i < 4; i++) {
      fingers[i](x, y, z, F1);
      const s = F1[1], k = 7 - 5.4 * ease(0.15, 0.6, max(s, s0)), t = F1[0];
      if (on && t < all && t < hand + 1.5) { on[0] = fingers[i].place(x, y, z, s); on[1] = F1[2]; on[2] = F1[3]; on[3] = ease(0.25, 0.6, s); }
      if (t < all) s0 = s;
      all = melt(all, t, k);
    }
    for (const w of webs) all = melt(all, w(x, y, z), 4);
    hand = melt(hand, all, 12);
  }
  if (z > -2 && hand < 6 && x < 124) hand -= cords(x, y) * ease(-2, 6, z);
  // the wrist turns into the hand a little at a time, so neither has an edge there
  return x < 92 ? d + (hand - d) * set - ulna : hand;
}

// The grid the skin is found on: fine over the hand, long along the forearm, where little changes.
function steps() {
  const at = [-300]; let x = -300;
  while (x < 192) { x += x < -60 ? 6.4 : x < 18 ? 4.2 : x < 34 ? 2.2 : 1.75; at.push(x); }
  return at;
}
/** The skin as triangles: { position, normal, finger, open, index }, for a wrist k times the size drawn. Surface nets on a grid,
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
  const n = pos.length / 3, position = new Float32Array(pos), normal = new Float32Array(n * 3), finger = new Float32Array(n * 4), open = new Float32Array(n), E = 0.3, on = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    let x = position[3 * i], y = position[3 * i + 1], z = position[3 * i + 2], gx, gy, gz;
    for (let pass = 0; ; pass++) {
      gx = skinAt(x + E, y, z) - skinAt(x - E, y, z); gy = skinAt(x, y + E, z) - skinAt(x, y - E, z); gz = skinAt(x, y, z + E) - skinAt(x, y, z - E);
      const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (pass === 3 || x < xs[1] + 3) break;     // the open end keeps its flat cap
      const d = clamp(skinAt(x, y, z) / max(0.5, l / (2 * E)), -cell, cell); x -= gx * d; y -= gy * d; z -= gz * d;
    }
    skinAt(x, y, z, on); finger.set(on, 4 * i);
    // how open the skin is to the light: between the fingers and under the hand the way out is soon blocked
    let shut = 0; for (const [h, w] of [[2.5, 0.34], [6, 0.3], [13, 0.24], [26, 0.2]]) shut += w * clamp(1 - skinAt(x + gx * h, y + gy * h, z + gz * h) / h, 0, 1); open[i] = 1 - min(1, shut);
    position.set([x * k, y * k, z * k], 3 * i); normal.set([gx, gy, gz], 3 * i);
  }
  return { position, normal, finger, open, index: new Uint32Array(index) };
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
/** Veins: [how strongly it shows, thickness in mm, points]. Its owner's hardly show: a faint cool shadow or two on the back
 *  of the hand, nothing on the forearm, and a little on the inside of the wrist. */
const veins = () => [
  [0.72, 1.9, [back(52, 7), back(62, 0.7), back(69, -11.5), back(76.5, -21), back(83, -25)]],
  [0.36, 1.9, [back(58, 12), back(70, 11), back(82, 9), back(93, 5)]],
  [0.3, 1.7, [back(64, 20), back(76, 21), back(88, 21)]],
  [0.4, 1.6, [[44, -116], [26, -110], [6, -113], [-18, -107], [-60, -110], [-112, -103]]],
  [0.36, 1.5, [[40, -148], [22, -140], [-4, -146], [-40, -139], [-92, -146]]],
  [0.3, 1.4, [[42, 172], [14, 167], [-16, 173], [-60, 166], [-130, 171]]],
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
  for (const [v, r, pts] of veins()) {
    // it wanders a little, swells and thins, and lies too deep to show at both its ends
    const sway = wander(17), depth = wander(30), swell = wander(9);
    spline(pts, (x, deg, u, l) => dab(vein, x, deg + 4 * (sway(l) - 0.5), r * (0.85 + 0.4 * swell(l)), v * ease(0, 0.25, u) * (1 - ease(0.7, 1, u)) * (0.6 + 0.5 * depth(l))));
  }
  // over the cords the skin is pale and a little yellow, and pinker between them; fine lines cross the knuckles
  TENDONS.forEach(([a, b, c, [v]]) => spline([a, b, c].map(p => back(...p)), (x, deg, u) => dab(pale, x, deg, 3, 0.5 * v * ease(0.05, 0.4, u) * (1 - 0.5 * ease(0.85, 1, u)))));
  KNUCKLES.forEach(([x, y], n) => {
    const deg = back(x, y)[1]; dab(pink, x + 1, deg, 6.5, [0.62, 0.62, 0.46, 0.5][n], true); dab(pink, x + 9, deg, 8, 0.3, true);
    for (let i = -5; i <= 5; i++) {
      const bow = wander(4), long = 6.5 - abs(i) * 0.5 + rand() * 2, v = (0.016 - 0.002 * abs(i)) * (0.6 + 0.6 * rand()), off = (rand() - 0.5) * 3;
      for (let q = -long; q <= long; q += 0.35) dab(high, x + i * 1.75 + 1.6 * (bow(q + 40) - 0.5) - 0.012 * i * q * q, back(x, y + q + off)[1], 0.3, -v * (1 - (q / long) ** 2), true);
    }
  });
  // the creases inside the wrist, and faint ones over its back where the hand bends
  for (const [x, a, b, v] of [[29, 98, 262, 0.10], [36, 106, 254, 0.08], [44, 118, 240, 0.05], [35, -44, 34, 0.028], [39, -50, 24, 0.034], [43.5, -46, 20, 0.024], [33, 52, 98, 0.03], [37.5, 60, 100, 0.025]]) {
    const bow = wander(9), cut = wander(14); for (let g = a; g < b; g += 0.6) dab(high, x + 3 * (bow(g * 0.5 + 60) - 0.5), g, 0.36, -0.45 * v * (0.3 + 0.9 * cut(g * 0.5 + 90)) * sin(PI * (g - a) / (b - a)) ** 0.4, true);
  }
  for (let i = 0; i < 520; i++) { const r = 3 + rand() * rand() * 15; dab(pink, x0 + rand() * (x1 - x0), rand() * 360 - 180, r, (rand() - 0.5) * 0.16, true, r * (0.6 + rand() * 0.8)); }
  dab(pink, 84, 0, 26, 0.16, true, 30);                                       // the back of the hand is pinker than the arm
  for (let i = 0; i < 6; i++) dab(pink, 60 + rand() * 30, -75 - rand() * 50, 14, 0.09, true);           // the heel of the hand
  dab(pink, 42, 30, 8, 0.2, true);                                            // over the bone at the wrist
  // hardly a freckle: a few faint ones on the forearm, one small mole behind the watch and a pink spot beyond it
  for (let i = 0; i < 16; i++) dab(spot, x0 + rand() * 250, (rand() + rand() - 1) * 95, 0.35 + 0.3 * rand(), 0.1 + 0.18 * rand());
  dab(spot, -31, 8, 0.42, 0.75); dab(spot, -58, 11, 0.9, 0.12); dab(pink, -58, 11, 1.7, 0.6, true);
  const under = new Uint8Array(w * h * 4), byte = (v) => max(0, min(255, Math.round(v * 255)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, up = ((y + 1) % h) * w + x, dn = ((y + h - 1) % h) * w + x, l = y * w + max(0, x - 1), r = y * w + min(w - 1, x + 1), i = 4 * o;
    under[i] = byte(vein[o]); under[i + 1] = byte(0.35 + pink[o] * 0.55); under[i + 2] = byte(0.5 + (high[r] - high[l]) / (2 * mmx) / MAP.slope / 2); under[i + 3] = byte(0.5 + (high[up] - high[dn]) / (2 * mmy) / MAP.slope / 2);
  }
  // blood lies in the skin as a loose net of blotches: where two broad noises cross
  const W2 = w / 2, H2 = h / 2, tone = new Uint8Array(W2 * H2 * 4), net = [[36, 14], [73, 27], [152, 57]].map(([a, b]) => { const g = Array.from({ length: a * b }, rand); return (u, v) => { u *= a; v *= b; const i = floor(u), j = floor(v), s = u - i, t = v - j, p = s * s * (3 - 2 * s), q = t * t * (3 - 2 * t), at_ = (x, y) => g[(y % b) * a + x % a]; return (at_(i, j) * (1 - p) + at_(i + 1, j) * p) * (1 - q) + (at_(i, j + 1) * (1 - p) + at_(i + 1, j + 1) * p) * q; }; });
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const o = 2 * y * w + 2 * x, i = 4 * (y * W2 + x), u = x / W2, v = y / H2, n = net[0](u, v) * 0.45 + net[1](u, v) * 0.35 + net[2](u, v) * 0.2;
    tone[i] = byte((spot[o] + spot[o + 1] + spot[o + w] + spot[o + w + 1]) / 4); tone[i + 1] = byte(pale[o]); tone[i + 2] = byte(0.5 + (n - 0.5) * 0.7); tone[i + 3] = 255;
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

/** Hairs: fine and sparse, on the forearm, none on the hand. For each, its root and how it lies:
 *  { root: [x, y, z], way: [..], lift: [..], long }. */
export function hairs(rand, count = 900) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = -34 - rand() * 250, deg = (rand() + rand() - 1) * 125 + 12;
    const [y, z] = skinOut(x, deg), e = 0.4, n = [skinAt(x + e, y, z) - skinAt(x - e, y, z), skinAt(x, y + e, z) - skinAt(x, y - e, z), skinAt(x, y, z + e) - skinAt(x, y, z - e)], l = hypot(...n) || 1; for (let j = 0; j < 3; j++) n[j] /= l;
    // they lie along the arm and over towards the little finger
    const a = 0.5 + 1.1 * (rand() + rand() - 1) * 0.6 + deg * 0.002, r = [0, n[2], -n[1]], way = [cos(a), r[1] * sin(a), r[2] * sin(a)];
    out.push({ root: [x, y, z], way, lift: n, long: 3.5 + rand() * 6, bend: 0.2 + 0.5 * rand() });
  }
  return out;
}

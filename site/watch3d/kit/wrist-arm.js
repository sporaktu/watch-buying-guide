// The arm of the wrist view as numbers: its shape as a triangle mesh and its skin as two maps. No three.js, so node can
// check it. Drawn for a wrist 193 mm round and scaled to others. Axes, from the middle of the wrist under the watch:
// x along the arm to the hand, y across to the little finger's side (12 o'clock; it is a left arm), z out of its back.
import { WIDE, DEEP, SQUARE } from './wrist-fit.js';

const D = Math.PI / 180, { min, max, abs, hypot, sqrt } = Math;

// ---- Shape: a distance field (roughly millimetres to the skin, negative inside), so that parts can melt into each other.

// The forearm and wrist: half width, half depth, squareness and height of the middle, along x. Between -28 and 26, under
// the watch and bracelet, it does not change: there it is exactly the section the bracelet is fitted to.
const ALONG = [
  [-330, 47, 43, 2.1, -3], [-200, 44, 37, 2.3, -2], [-110, 37, 30.5, 2.6, -1], [-60, 32.6, 26.8, 3, -0.4], [-28, WIDE / 2, DEEP / 2, SQUARE, 0],
  [26, WIDE / 2, DEEP / 2, SQUARE, 0], [44, 33, 24, 3, -0.6], [62, 37, 20.5, 2.8, -1.5], [90, 40, 17, 2.6, -2],
];
function section(x) {
  let i = 0; while (i < ALONG.length - 2 && x > ALONG[i + 1][0]) i++;
  const u = ALONG[i], v = ALONG[i + 1], t = max(0, min(1, (x - u[0]) / (v[0] - u[0]))), k = t * t * (3 - 2 * t);
  return u.map((q, j) => q + (v[j] - q) * k);
}
const SECTIONS = Array.from({ length: 851 }, (_, i) => section(-330 + i * 0.5));
function limb(x, y, z) {
  const f0 = max(0, min(849.999, (x + 330) * 2)), i = f0 | 0, w = f0 - i, S = SECTIONS[i], T = SECTIONS[i + 1], mix = (j) => S[j] + (T[j] - S[j]) * w;
  const a = mix(1), b = mix(2), n = mix(3), u = abs(y) / a, v = abs(z - mix(4)) / b;
  const un = u ** (n - 1), vn = v ** (n - 1), q = un * u + vn * v;
  if (q < 1e-6) return -b;
  const f = q ** (1 / n), g = f / q;                       // |grad f| = f^(1-n) (u^(n-1)/a, v^(n-1)/b)
  return (f - 1) / hypot(g * un / a, g * vn / b);
}
/** A cone with round ends, from a to b, ra to rb thick. */
function cone(a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ll = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], t = max(0, min(1, (px * dx + py * dy + pz * dz) / ll));
    return hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
  };
}
const ball = (c, r) => (x, y, z) => { const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = (z - c[2]) / r[2], l = hypot(u, v, w); return (l - 1) * min(r[0], r[1], r[2]); };
const melt = (a, b, k) => { if (k < 0.01) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };

// The hand hangs loosely closed. Each finger: its knuckle, how thick there, the lengths of its three bones, and how far it
// leans to the side as it goes.
export const KNUCKLES = [[112, -28, 8.5], [117, -9, 11], [111, 10.5, 9.5], [101, 27, 5]];
const FINGERS = [[KNUCKLES[0], 10.6, [44, 26, 21], 0.05], [KNUCKLES[1], 11, [48, 30, 22], 0], [KNUCKLES[2], 10.4, [45, 28, 22], -0.05], [KNUCKLES[3], 9.2, [36, 21, 19], -0.1]];
const BEND = [-40, -92, -132];
const fingers = FINGERS.map(([k, r, bones, lean]) => {
  const parts = []; let at = k;
  bones.forEach((l, i) => {
    const a = BEND[i] * D, to = [at[0] + l * Math.cos(a), at[1] + l * lean, at[2] + l * Math.sin(a)];
    parts.push(cone(at, to, r * (1 - 0.1 * i) * (i ? 0.92 : 0.95), r * (0.9 - 0.1 * i) * 0.92)); at = to;
  });
  return parts;
});
const metacarpals = FINGERS.map(([k, r], i) => cone([44, [-13, -5, 4, 12][i], 6], [k[0] - 2, k[1], k[2] - 0.4], 14.5, r * 0.94));
export const THUMB = [[46, -20, -7], [82, -45, -9], [108, -51, -15], [129, -47, -21]];
const thumb = [cone(THUMB[0], THUMB[1], 14, 10.6), cone(THUMB[1], THUMB[2], 10.4, 9), cone(THUMB[2], THUMB[3], 9.4, 7.8)];
const palm = ball([80, -1, -7], [40, 36, 15]), heel = ball([62, -22, -13], [30, 17, 15]);
const ulna = ball([40, 19.6, 15.6], [14, 11.5, 11.5]);

export function skinAt(x, y, z) {
  let d = x < 92 ? limb(x, y, z) : 1e3;
  // The hand and the bump at the wrist's outer side set in past the watch: up to 24 the section is left exactly alone.
  if (x <= 24) return d;
  const ease = (a, b) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const set = ease(24, 66);
  d = melt(d, ulna(x, y, z) + 4 * (1 - ease(24, 44)), 9 * ease(24, 44));
  let hand = 1e3;
  for (const m of metacarpals) hand = melt(hand, m(x, y, z), 20);
  hand = melt(melt(hand, palm(x, y, z), 12), heel(x, y, z), 12);
  let t = thumb[0](x, y, z); t = melt(t, thumb[1](x, y, z), 9); t = melt(t, thumb[2](x, y, z), 7);
  hand = melt(hand, t, 12);
  if (x > 84) {
    let all = 1e3;
    for (const f of fingers) { const one = melt(melt(f[0](x, y, z), f[1](x, y, z), 4), f[2](x, y, z), 4); all = melt(all, one, 1.6); }
    hand = melt(hand, all, 12);
  }
  // the wrist ends inside the hand
  return x < 92 ? melt(d + max(0, x - 50) ** 2 * 0.012, hand + 7 * (1 - set), 4 + 14 * set) : hand;
}

/** The skin as triangles: { position, normal, index }, for a wrist k times the size drawn. Surface nets on a grid, then
 *  each corner is brought onto the skin exactly and given its true normal, so the coarse grid does not show. */
export function armMesh(k = 1, cell = 2.7) {
  const lo = [-300, -68, -92], nx = Math.ceil(470 / cell), ny = Math.ceil(124 / cell), nz = Math.ceil(134 / cell);
  const X = nx + 1, Y = ny + 1, field = new Float32Array(X * Y * (nz + 1)).fill(99), B = 4, far = cell * B * 1.25;
  // Only the blocks the skin passes through are worked out corner by corner.
  for (let c = 0; c <= nz; c += B) for (let b = 0; b <= ny; b += B) for (let a = 0; a <= nx; a += B) {
    const h = (B - 1) / 2, d = skinAt(lo[0] + (a + h) * cell, lo[1] + (b + h) * cell, lo[2] + (c + h) * cell), skip = abs(d) > far;
    for (let r = c; r < min(c + B, nz + 1); r++) for (let q = b; q < min(b + B, ny + 1); q++) for (let p = a; p < min(a + B, nx + 1); p++) {
      field[p + X * (q + Y * r)] = p === 0 ? 99 : skip ? d : skinAt(lo[0] + p * cell, lo[1] + q * cell, lo[2] + r * cell);
    }
  }
  const at = new Int32Array(field.length).fill(-1), pos = [], index = [];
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
    at[o] = pos.length / 3;
    pos.push(lo[0] + (p + sx / n) * cell, lo[1] + (q + sy / n) * cell, lo[2] + (r + sz / n) * cell);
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
  const n = pos.length / 3, position = new Float32Array(pos), normal = new Float32Array(n * 3), E = 0.35;
  for (let i = 0; i < n; i++) {
    let x = position[3 * i], y = position[3 * i + 1], z = position[3 * i + 2], gx, gy, gz;
    for (let pass = 0; ; pass++) {
      gx = skinAt(x + E, y, z) - skinAt(x - E, y, z); gy = skinAt(x, y + E, z) - skinAt(x, y - E, z); gz = skinAt(x, y, z + E) - skinAt(x, y, z - E);
      const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (pass === 3 || x < lo[0] + cell * 1.5) break;     // the open end keeps its flat cap
      const d = max(-cell, min(cell, skinAt(x, y, z) / max(0.5, l / (2 * E)))); x -= gx * d; y -= gy * d; z -= gz * d;
    }
    position.set([x * k, y * k, z * k], 3 * i); normal.set([gx, gy, gz], 3 * i);
  }
  return { position, normal, index: new Uint32Array(index) };
}

// ---- Skin. The first map is laid round the arm: across it x from MAP.x0 to MAP.x1, up it the angle round from the back of the
// arm (0.5 is the back, 0 and 1 the inside). It holds what lies under the skin or raises it.
export const MAP = { w: 1536, h: 1024, x0: -300, x1: 170, slope: 0.5 };
const back = (x, y) => [x, Math.atan2(y, 23 - 8 * (y / 30) ** 2) / D];   // a place on the back of the hand, by its y
/** Veins: [strength, thickness in mm, points as [x, degrees round from the back, + to the little finger]]. */
const VEINS = [
  [0.75, 1.5, [back(106, -19), back(90, -17), back(76, -21), back(63, -20)]],
  [0.9, 1.6, [back(108, 1), back(93, 3), back(79, -2), back(67, -7)]],
  [0.85, 1.6, [back(99, 19), back(84, 16), back(72, 12), back(60, 13)]],
  [0.7, 1.3, [back(93, 3), back(84, 9), back(72, 12)]],
  [0.95, 1.8, [back(63, -20), back(68, -9), back(62, 3), back(60, 13)]],
  [1, 2, [back(63, -20), back(49, -23), [36, -54], [18, -66], [-8, -71], [-34, -67], [-70, -58], [-120, -47], [-200, -38], [-300, -34]]],
  [0.7, 1.7, [back(60, 13), back(47, 11), [34, 21], [12, 30], [-14, 38], [-50, 47], [-100, 55], [-190, 62], [-300, 66]]],
  [0.6, 1.4, [[-34, -67], [-52, -43], [-78, -25], [-120, -15], [-190, -10]]],
  [0.5, 1.2, [[-78, -25], [-100, -34], [-120, -47]]],
  [0.5, 1.2, [[-50, 47], [-74, 30], [-120, 18], [-200, 14]]],
  [0.85, 1.5, [[44, -112], [24, -108], [4, -114], [-22, -106], [-60, -112], [-110, -104], [-180, -110]]],
  [0.8, 1.4, [[40, -146], [18, -138], [-6, -147], [-40, -139], [-90, -146], [-160, -138]]],
  [0.7, 1.2, [[18, -138], [2, -128], [-22, -106]]],
  [0.7, 1.3, [[42, 172], [14, 166], [-16, 174], [-60, 166], [-130, 172]]],
  [0.6, 1.3, [[34, 134], [6, 128], [-30, 136], [-90, 128], [-170, 134]]],
  [0.55, 1.1, [[6, 128], [-10, 150], [-16, 174]]],
];
const TENDONS = KNUCKLES.map(([x, y], i) => [0.5, 1.9, [back(44, y * 0.36), back(70, y * 0.6), back(x - 6, y * 0.97)]]);

/** The two maps, as bytes for textures.
 *  under: MAP.w by MAP.h, RGBA: how strongly a vein shows; how pink the skin is; the slope of the skin along x and round it
 *  grain: 256 square, repeats every 11 mm: RG its slope, B how deep in a skin line, A mottling */
export function skinMaps(rand) {
  const { w, h, x0, x1 } = MAP, mmx = (x1 - x0) / w, mmy = 2 * Math.PI * 28 / h, vein = new Float32Array(w * h), high = new Float32Array(w * h), pink = new Float32Array(w * h);
  const dab = (map, x, deg, r, v, add) => {
    const cx = (x - x0) / mmx, cy = (deg / 360 + 0.5) * h, rx = Math.ceil(3 * r / mmx), ry = Math.ceil(3 * r / mmy);
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      const px = Math.round(cx) + i, py = ((Math.round(cy) + j) % h + h) % h; if (px < 0 || px >= w) continue;
      const u = (px - cx) * mmx / r, q = (Math.round(cy) + j - cy) * mmy / r, g = v * Math.exp(-0.5 * (u * u + q * q)), o = py * w + px;
      map[o] = add ? map[o] + g : max(map[o], g);
    }
  };
  const trace = ([s, r, pts], draw) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)], n = Math.ceil(hypot(c[0] - b[0], (c[1] - b[1]) * 0.5) / 0.6);
      for (let t = 0; t < n; t++) {
        const u = t / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
        draw(f(0), f(1), s, r, (i + u) / (pts.length - 1));
      }
    }
  };
  VEINS.forEach((v, n) => trace(v, (x, deg, s, r) => {
    // never quite straight, nor the same all along: they dip deeper and come up again
    const e = deg + 2.2 * Math.sin(x * 0.13 + n) + 1.1 * Math.sin(x * 0.31 + 2 * n), deep = x < -30 ? max(0.45, 1 + (x + 30) / 160) : 1;
    const q = s * deep * (0.78 + 0.22 * Math.sin(x * 0.07 + n * 1.7));
    dab(vein, x, e, r * (0.85 + 0.15 * deep), q); dab(high, x, e, r, 0.42 * q * (x > 40 ? 1 : 0.6));
  }));
  const veins = high.slice(); high.fill(0);
  TENDONS.forEach(t => trace(t, (x, deg, s, r, u) => dab(high, x, deg, r, 0.55 * s * Math.sin(Math.PI * min(1, u * 0.8 + 0.12)))));
  for (let i = 0; i < high.length; i++) high[i] += veins[i];
  for (const [x, y] of KNUCKLES) {
    dab(pink, x, back(x, y)[1], 8, 0.8, true);
    for (let i = -2; i <= 2; i++) for (let q = -7; q <= 7; q++) dab(high, x + i * 2.4 + 0.02 * q * q, back(x, y + q)[1], 0.5, -0.02, true);
  }
  // the creases inside the wrist, and faint ones over its back where the hand bends
  for (const [x, a, b, v] of [[27, 105, 255, 0.05], [33, 110, 250, 0.035], [31, -40, 45, 0.012], [34.5, -46, 40, 0.012]]) for (let g = a; g < b; g += 0.8) dab(high, x + 1.6 * Math.sin(g * 0.05), g, 0.5, -v, true);
  for (let i = 0; i < 260; i++) dab(pink, x0 + rand() * (x1 - x0), rand() * 360 - 180, 6 + rand() * 12, (rand() - 0.5) * 0.3, true);
  const under = new Uint8Array(w * h * 4), byte = (v) => max(0, min(255, Math.round(v * 255)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, up = ((y + 1) % h) * w + x, dn = ((y + h - 1) % h) * w + x, l = y * w + max(0, x - 1), r = y * w + min(w - 1, x + 1);
    under.set([byte(vein[o]), byte(0.25 + pink[o] * 0.6), byte(0.5 + (high[r] - high[l]) / (2 * mmx) / MAP.slope / 2), byte(0.5 + (high[up] - high[dn]) / (2 * mmy) / MAP.slope / 2)], o * 4);
  }
  // Fine skin is a net of tiny creases round cells under a millimetre across, with pores where they meet.
  const S = 256, C = 13, seeds = Array.from({ length: C * C }, () => [rand(), rand()]), fine = new Float32Array(S * S), mott = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * C, v = y / S * C, cu = Math.floor(u), cv = Math.floor(v); let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const s = seeds[((cv + j + C) % C) * C + (cu + i + C) % C], e = hypot((cu + i + s[0] - u) * 0.85, cv + j + s[1] - v);
      if (e < a) { b = a; a = e; } else if (e < b) b = e;
    }
    fine[y * S + x] = -Math.exp(-(((b - a) / 0.13) ** 2)) + 0.25 * (rand() - 0.5);
    mott[y * S + x] = 0.5 + 0.25 * Math.sin(2 * Math.PI * (x + 40 * Math.sin(2 * Math.PI * y / S)) / S) * Math.sin(4 * Math.PI * y / S);
  }
  const grain = new Uint8Array(S * S * 4), F = (x, y) => fine[((y + S) % S) * S + (x + S) % S];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) grain.set([byte(0.5 + (F(x + 1, y) - F(x - 1, y)) * 0.25), byte(0.5 + (F(x, y + 1) - F(x, y - 1)) * 0.25), byte(-F(x, y)), byte(mott[y * S + x])], (y * S + x) * 4);
  return { under, grain, size: S };
}

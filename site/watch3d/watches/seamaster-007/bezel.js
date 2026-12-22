// Everything above the case top of the Seamaster 007 Edition: the satin titanium ring that turns, with twelve hollows cut
// out of its top outer edge, the matt brown aluminium ring in it with the scale inlaid in lume, the domed crystal and the
// black seal round it. Millimetres; +Z faces the viewer, 12 o'clock is +Y. Sizes come from dims.js. The hollows were
// measured on Omega's front picture straightened round the bezel's axis, their depth on Monochrome's side view; the
// numerals' outlines were fitted to the front picture, each turned upright (0.003 to 0.007 mm off its edges, rms).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, roundPoly, polyNormals, rng } from '../../kit/geo.js';
import { D, SCALE, insertZ, glassZ, glassUnderZ } from './dims.js';

// The titanium ring. NOT IN DIMS, all of it, except where a D figure is named.
const RING = {
  wall: 20.92,          // [R] the upright wall stands this far out...
  lipZ: 6.12,           // [R] ...on a lip out to bezelR, from here down: the thin bright line under the wall
  lipStep: 0.05,        // [E] the lip's rounded shoulder
  inner: 19.99,         // [R] inner edge of the flat land, a hair outside the aluminium
  innerZ: 8.13,         // [E] the land's height there; it falls to bezelPeakZ at the wall
  scoopHalf: 11.6,      // [R] degrees from a hollow's middle to its corner: 6.8 degrees of plain edge are left at a ridge
  scoopIn: 20.17,       // [R] how far in a hollow reaches in its middle: 0.2 of land is left round the aluminium
  ease: 0.05,           // [E] radius on the edges
};
const INSERT = { edge: 19.93, ease: 0.07 };              // NOT IN DIMS: [R] the aluminium stops 0.02 short, a thin dark line
const INLAY = { proud: 0.03, ease: 0.014 };              // NOT IN DIMS: [E] the lume's height over the aluminium
const GRAIN = 4;                                         // NOT IN DIMS: [E] mm, one tile of the aluminium's grain
const CLICK = TAU / 120;                                 // [P] 120 clicks

// ---------------------------------------------------------------------------------------------
// geometry

const unit = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };

/** Gathers faces with a normal, a surface coordinate and a shade at each corner, turned to face along their normals.
 *  A corner is { p: [x, y, z], n: [x, y, z], uv?: [u, v], ao?: 0..1 }. */
export function faces() {
  const P = [], N = [], U = [], C = [];
  const tri = (a, b, c) => {
    const e = [0, 1, 2].map(i => b.p[i] - a.p[i]), f = [0, 1, 2].map(i => c.p[i] - a.p[i]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...g) < 1e-9) return;
    const s = [0, 1, 2].map(i => a.n[i] + b.n[i] + c.n[i]);
    for (const v of g[0] * s[0] + g[1] * s[1] + g[2] * s[2] < 0 ? [a, c, b] : [a, b, c]) {
      const o = v.ao ?? 1;
      P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [0, 0])); C.push(o, o, o);
    }
  };
  return {
    tri,
    quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); },
    geo(shaded) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      if (shaded) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    },
  };
}

/** The land's height at r: a shallow cone from the aluminium's edge down to the ridges' top. */
const landSlope = (RING.innerZ - D.bezelPeakZ) / (RING.wall - RING.inner);
const landZ = r => RING.innerZ - (r - RING.inner) * landSlope;

/**
 * One hollow is a cut by a large cylinder that leans outwards: straight from the wall at bezelHollowZ up to the land at
 * scoopIn in the middle, and just hollow enough along the edge to reach the land's outer corner at scoopHalf.
 * Angles t are from the hollow's middle. Returns z(r, t), the normal there, and the two edges.
 */
function hollow() {
  const foot = [RING.wall, D.bezelHollowZ], top = [RING.scoopIn, landZ(RING.scoopIn)];
  const [nr, nz] = unit([top[1] - foot[1], foot[0] - top[0]]);        // out of the metal: outwards and up
  const half = RING.scoopHalf * DEG, y = RING.wall * Math.sin(half);
  const rise = nr * (RING.wall * Math.cos(half) - foot[0]) + nz * (D.bezelPeakZ - foot[1]);
  const R = (y * y + rise * rise) / (2 * rise);                       // the cylinder's radius
  const sag = v => R - Math.sqrt(R * R - v * v);
  const z = (r, t) => foot[1] + (sag(r * Math.sin(t)) - nr * (r * Math.cos(t) - foot[0])) / nz;
  const normal = (r, t) => { const v = r * Math.sin(t); return unit([nr, -v / Math.sqrt(R * R - v * v), nz]); };   // [along the middle, sideways, up]
  const inner = (t) => {                                              // where the cut meets the land
    let a = RING.scoopIn - 0.3, b = RING.wall;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (z(m, t) > landZ(m)) a = m; else b = m; }
    return Math.min(RING.wall, (a + b) / 2);
  };
  return { half, R, z, normal, inner, wallZ: t => z(RING.wall, t) };
}

/** The titanium ring as one mesh: land, hollows, wall, lip, underside and the neck down into the case. */
function ring() {
  const f = faces(), cut = hollow(), laps = Math.round(TAU * D.bezelR / BRUSH_TILE), W = RING.wall, e = RING.ease;
  const landN = unit([landSlope, 0, 1]);
  // One corner: angle on the watch, the hollow's own middle, radius, height, normal [out, sideways, up] and shade. The
  // brushing runs round the ring everywhere.
  const at = (th, r, z, n, ao = 1) => {
    const c = Math.cos(th), s = Math.sin(th);
    return { p: [r * c, r * s, z], n: [n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2]], ao, uv: [th / TAU * laps, (z - r) / BRUSH_TILE] };
  };
  const q = Math.SQRT1_2, L = RING.lipZ, B = D.bezelR;
  // Below the hollows and inside the land the section is the same all round: [r, z, out, up, shade], creased where doubled.
  const below = [[W, L + e, 1, 0, 0.9], [W, L + e, q, q, 0.8], [W + 0.02, L + 0.01, 0.4, 0.9, 0.8], [B - 0.02, L - 0.01, q, q, 1], [B, L - 0.04, 1, 0, 1],
    [B, D.bezelZ0 + 0.06, 1, 0, 0.8], [B, D.bezelZ0 + 0.06, q, -q, 0.12], [B - 0.06, D.bezelZ0, q, -q, 0.1], [B - 0.06, D.bezelZ0, 0, -1, 0.2], [18.5, D.bezelZ0, 0, -1, 0.15],
    [18.5, D.bezelZ0, 1, 0, 0.15], [18.5, D.caseTop - 0.25, 1, 0, 0.1]];
  const inside = [[RING.inner - 0.01, 7.6, -1, 0, 0.25], [RING.inner - 0.01, landZ(RING.inner) - e, -1, 0, 0.2], [RING.inner + e, landZ(RING.inner + e), landN[0], landN[2], 0.45]];
  // The upper part of one column, from the land's inner edge to the foot of the wall.
  const column = (th, t) => {
    const flat = Math.abs(t) >= cut.half - 1e-9, r = flat ? W : cut.inner(t), z = flat ? D.bezelPeakZ : cut.wallZ(t), wide = W - r;
    const n = flat ? null : cut.normal((r + W) / 2, t), sideways = x => { const a = x[1]; return [x[0] * Math.cos(t) + a * Math.sin(t), a * Math.cos(t) - x[0] * Math.sin(t), x[2]]; };
    const d = Math.min(e * 0.6, wide * 0.35), N = flat ? null : sideways(n), rows = [], start = RING.inner + e;
    for (let k = 0; k <= 2; k++) { const x = start + (r - e - start) * k / 2; rows.push(at(th, x, landZ(x), landN)); }
    if (flat) rows.push(at(th, W - e * 0.3, landZ(W) - e * 0.25, unit([1, 0, 1])));
    else for (let k = 0; k <= 4; k++) { const x = r + d + (wide - 2 * d) * k / 4; rows.push(at(th, x, cut.z(x, t), N)); }
    rows.push(at(th, W, z - e, [1, 0, 0]));
    rows.push(at(th, W, (z - e + L + e) / 2, [1, 0, 0]), at(th, W, L + e, [1, 0, 0], 0.9));
    return rows;
  };
  const strip = (a, b) => { for (let k = 0; k + 1 < a.length; k++) f.quad(a[k], b[k], b[k + 1], a[k + 1]); };
  const plain = (rows, a, b) => { for (let k = 0; k + 1 < rows.length; k++) { const [u, v] = [rows[k], rows[k + 1]], c = (th, w) => at(th, w[0], w[1], [w[2], 0, w[3]], w[4]); f.quad(c(a, u), c(b, u), c(b, v), c(a, v)); } };
  const IN = 30, OUT = 6, step = TAU / D.bezelScallops;
  for (let i = 0; i < D.bezelScallops; i++) {
    const mid = (15 * DEG) + i * step, stops = [];
    for (let k = 0; k <= IN; k++) stops.push(-cut.half * Math.cos(Math.PI * k / IN));      // closer together at the corners
    for (let k = 0; k < IN; k++) strip(column(mid + stops[k], k ? stops[k] : -cut.half + 1e-6), column(mid + stops[k + 1], k + 1 < IN ? stops[k + 1] : cut.half - 1e-6));
    const gap = step - 2 * cut.half;
    for (let k = 0; k < OUT; k++) strip(column(mid + cut.half + gap * k / OUT, step / 2), column(mid + cut.half + gap * (k + 1) / OUT, step / 2));
    const all = [...stops.map(t => mid + t), ...Array.from({ length: OUT }, (_, k) => mid + cut.half + gap * (k + 1) / OUT)];
    for (let k = 0; k + 1 < all.length; k++) { plain(below, all[k], all[k + 1]); plain(inside, all[k], all[k + 1]); }
  }
  return { geo: f.geo(true), cut };
}

/** The aluminium ring: a shallow cone with a softened inner edge. Its outer edge is in dark(): lit, it broke up into pale
 *  dashes thinner than a pixel, and on the press macro the joint is a plain black line. Surface coordinates in mm / GRAIN. */
function insert() {
  const a = INSERT.edge, b = D.insertR0, e = INSERT.ease, cone = r => [r, insertZ(r)];
  const g = lathe([
    [cone(a - e / 2), cone((a + b) / 2), cone(b + e)],
    [cone(b + e), [b + e * 0.3, insertZ(b) - e * 0.25], [b, insertZ(b) - e], [b, D.glassUnderEdge - 0.2]],
  ], { segs: 288 });
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / GRAIN, p.getY(i) / GRAIN);
  return g;
}

/** The grain of the matt aluminium: soft pimples about 0.04 mm across, seen only from close by. A tile is GRAIN mm. */
function grainMap(M) {
  const size = 512, r = rng(7), raw = Float32Array.from({ length: size * size }, () => r() - 0.5), h = new Float32Array(size * size);
  const at = (a, x, y) => a[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let s = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) s += at(raw, x + i, y + j) * Math.exp(-(i * i + j * j) / 2.4);
    h[y * size + x] = s;
  }
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(h, x + 1, y) - at(h, x - 1, y)) * 0.8, dy = (at(h, x, y + 1) - at(h, x, y - 1)) * 0.8, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (0.5 / l + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = M.maxAniso || 8; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------
// the scale

// The numerals' outlines [x, y, corner radius], y from their foot to 2.25, x from the middle of their width; the first
// loop runs anticlockwise or clockwise as it was traced, a second one is the counter.
const zero = (x, y, cx, cy, r) => [[-cx, cy, r], [0, y, 3], [cx, cy, r], [x, 0, 3], [cx, -cy, r], [0, -y, 3], [-cx, -cy, r], [-x, 0, 3]].map(([a, b, c]) => [a, b + 1.125, c]);
const NUMERAL = {
  0: [zero(1.763, 1.144, 1.622, 1.062, 0.62), zero(1.226, 0.734, 1.131, 0.683, 0.235)],
  1: [[[-0.9, 1.5], [-0.67, 1.18], [0.35, 1.83, 0.02], [0.385, 1.8, 0.03], [0.385, 0.05], [0.88, 0.05], [0.88, 2.2], [0.15, 2.2, 0.04]]],
  2: [[[-1.66, 1.26], [-1.67, 1.74, 1], [-1.32, 2.15, 0.63], [-0.08, 2.25, 3], [1.43, 2.18, 0.57], [1.75, 1.71, 1], [1.57, 0.93, 0.58], [0.58, 0.8, 3], [-0.77, 0.73, 0.6], [-1.12, 0.66, 0.18], [-1.16, 0.4], [1.7, 0.4], [1.7, 0.01], [-1.7, 0.01], [-1.72, 0.55, 1], [-1.42, 1.01, 0.57], [-0.45, 1.13, 3], [0.89, 1.2, 1], [1.18, 1.3, 0.25], [1.14, 1.79, 0.25], [0.2, 1.84, 3], [-1.11, 1.78, 0.22], [-1.14, 1.26]]],
  3: [[[-1.67, 1.34], [-1.68, 1.79, 1], [-1.39, 2.18, 0.59], [0.08, 2.25, 3], [1.43, 2.2, 0.54], [1.7, 1.69, 1], [1.57, 1.22, 0.15], [1.43, 1.17, 0.03], [1.59, 1.08, 0.3], [1.75, 0.55, 1], [1.44, 0.03, 0.55], [0.03, -0.03, 3], [-1.44, 0.01, 0.59], [-1.71, 0.44, 1], [-1.68, 0.83], [-1.17, 0.83], [-1.14, 0.39, 0.15], [0.03, 0.36, 3], [1.11, 0.42, 0.16], [1.17, 0.65, 0.5], [1.1, 0.92, 0.18], [0.25, 0.93, 3], [-0.49, 0.91], [-0.49, 1.33], [0.44, 1.33, 3], [1.06, 1.38, 0.14], [1.12, 1.62, 0.5], [1.03, 1.8, 0.13], [0.22, 1.83, 3], [-1.12, 1.77, 0.16], [-1.12, 1.34]]],
  4: [[[-1.78, 1.04], [0.44, 2.26, 0.03], [1.23, 2.26], [1.25, 0.86], [1.78, 0.86], [1.78, 0.47], [1.25, 0.47], [1.26, 0.02], [0.74, 0.02], [0.74, 0.47], [-1.77, 0.45]], [[-1.22, 0.85], [0.68, 1.9, 0.03], [0.73, 0.86]]],
  5: [[[-1.72, 2.22], [1.59, 2.22], [1.59, 1.82], [-1.17, 1.82], [-1.17, 1.39], [-0.96, 1.47, 0.3], [0.23, 1.52, 3], [1.47, 1.44, 0.63], [1.8, 0.76, 1], [1.49, 0.06, 0.61], [0.09, -0.01, 3], [-1.34, 0.03, 0.61], [-1.69, 0.34, 1], [-1.68, 0.7], [-1.19, 0.7], [-1.05, 0.43, 0.27], [-0.01, 0.39, 3], [1.1, 0.46, 0.25], [1.19, 0.77, 0.5], [1.07, 1.09, 0.25], [0.06, 1.13, 3], [-1.04, 1.07, 0.26], [-1.19, 0.87], [-1.69, 0.87]]],
};
// NOT IN DIMS: [R] where each digit's middle stands, degrees clockwise from the number's own minute, upright on its own radius.
const PAIRS = { 10: [-6.5, 3.2], 20: [-6.05, 5.95], 30: [-6.1, 5.95], 40: [-6.3, 5.95], 50: [-6.2, 5.95] };

const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** Turns a loop anticlockwise, or clockwise. */
export const wound = (p, ccw) => ((area(p) > 0) === ccw ? p : [...p].reverse());

/** Lays inlays on the cone: outlines given upright with y the distance from the axis, turned to `deg` clockwise from 12. */
function inlay(f) {
  const slope = (D.insertZ0 - D.insertZ1) / (D.insertR1 - D.insertR0), up = 1 / Math.hypot(1, slope), lean = slope * up;
  const { proud, ease: e } = INLAY;
  return (deg, loops) => {
    const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    const at = (x, y, h, n) => {
      const X = x * c + y * s, Y = y * c - x * s, r = Math.hypot(X, Y);
      const N = n ? [n[0] * c + n[1] * s, n[1] * c - n[0] * s, n[2]] : [lean * X / r, lean * Y / r, up];
      return { p: [X, Y, insertZ(r) + h], n: unit(N) };
    };
    const tops = loops.map((loop, i) => {
      const p = wound(loop, i === 0), n = polyNormals(p), q = Math.SQRT1_2, inn = p.map((v, k) => [v[0] - n[k][0] * e, v[1] - n[k][1] * e]);
      p.forEach((v, k) => {
        const j = (k + 1) % p.length, w = p[j], d = Math.hypot(w[0] - v[0], w[1] - v[1]) || 1, own = [(w[1] - v[1]) / d, (v[0] - w[0]) / d];
        const na = n[k][0] * own[0] + n[k][1] * own[1] > 0.9 ? n[k] : own, nb = n[j][0] * own[0] + n[j][1] * own[1] > 0.9 ? n[j] : own;   // round corners smooth, square ones creased
        f.quad(at(...v, -0.02, [...na, 0]), at(...w, -0.02, [...nb, 0]), at(...w, proud - e, [...nb, 0]), at(...v, proud - e, [...na, 0]));
        f.quad(at(...v, proud - e, [na[0] * q, na[1] * q, q]), at(...w, proud - e, [nb[0] * q, nb[1] * q, q]), at(...inn[j], proud), at(...inn[k], proud));
      });
      return inn.map(v => new THREE.Vector2(v[0], v[1]));
    });
    // The top, cut small enough to bend with the cone: any side longer than 0.7 is halved, so neighbours still meet.
    const put = (a, b, c2) => {
      const long = [[a, b], [b, c2], [c2, a]].map(([u, v]) => Math.hypot(u.x - v.x, u.y - v.y)), k = long.indexOf(Math.max(...long));
      if (long[k] > 0.7) { const [u, v, w] = [[a, b, c2], [b, c2, a], [c2, a, b]][k], m = new THREE.Vector2((u.x + v.x) / 2, (u.y + v.y) / 2); put(u, m, w); put(m, v, w); return; }
      f.tri(at(a.x, a.y, proud), at(b.x, b.y, proud), at(c2.x, c2.y, proud));
    };
    const flat = tops.flat();
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(tops[0], tops.slice(1))) put(flat[a], flat[b], flat[d]);
  };
}

function scale() {
  const f = faces(), lay = inlay(f), { dots, bars, stubs, numerals, triangle: T, pip } = SCALE;
  const block = (deg, r0, r1, w) => lay(deg, [roundPoly([[-w / 2, r0], [w / 2, r0], [w / 2, r1], [-w / 2, r1]], 0.05, 3)]);
  const disc = (y, R, n) => Array.from({ length: n }, (_, i) => [R * Math.cos(i / n * TAU), y + R * Math.sin(i / n * TAU)]);
  for (let m = 1; m < 60; m++) if (m % 5) lay(m * 6, [disc(dots.r, dots.R, 24)]);
  for (const m of bars.at) block(m * 6, bars.r0, bars.r1, bars.width);
  for (const m of stubs.at) block(m * 6, stubs.r0, stubs.r1, stubs.width);
  const k = (numerals.r1 - numerals.r0) / 2.25;
  for (const m of numerals.at) [...String(m)].forEach((ch, i) => lay(m * 6 + PAIRS[m][i], NUMERAL[ch].map(l => roundPoly(l, 0, 7).map(([x, y]) => [x * k, numerals.r0 + y * k]))));
  // The triangle: two straight sides and an outer side that follows the ring; the same again, a line's width inside.
  const half = T.width / 2, high = Math.sqrt(T.base ** 2 - half ** 2), len = Math.hypot(half, high - T.apex), side = [(high - T.apex) / len, -half / len];
  const outline = (d, R, rc) => {
    const tip = T.apex + d / (half / len);                                   // the sides moved in by d meet here
    let x = half; for (let i = 0; i < 30; i++) x = half - (d + side[1] * (Math.sqrt(R * R - x * x) - high)) / side[0];
    const a = Math.asin(x / R), arc = Array.from({ length: 13 }, (_, i) => { const t = a - 2 * a * i / 12; return [R * Math.sin(t), R * Math.cos(t), i % 12 ? 0 : rc]; });
    return roundPoly([[0, tip, rc], ...arc], 0, 3);
  };
  lay(0, [outline(0, T.base, 0.05), outline(T.line, T.base - T.line, 0.03)]);
  // The pip: lume in a small raised ring that stands square to the cone.
  const tilt = -Math.atan2(D.insertZ0 - D.insertZ1, D.insertR1 - D.insertR0), seat = g => g.rotateX(tilt).translate(0, pip.r, insertZ(pip.r));
  const o = pip.ringR, i = pip.R, collar = seat(lathe([[[o, -0.05], [o, 0.1], [o - 0.03, 0.17], [o - 0.09, 0.2], [i + 0.09, 0.2], [i + 0.03, 0.17], [i, 0.1], [i, -0.02]]], { segs: 56 }));
  const drop = seat(lathe([[[i + 0.01, 0.09], [i * 0.6, 0.12], [0.02, 0.13], [0, 0.13]]], { segs: 40 }));
  return { lume: f.geo(), collar, drop };
}

// ---------------------------------------------------------------------------------------------
// crystal and seal

/** Domed sapphire: two shells that only add reflections, kept faint, with a short upright edge standing out of the bezel. */
function crystal(M) {
  M.crystal.specularIntensity = 0.075;                                     // NOT IN DIMS: [E] by eye, against Omega's front picture
  M.crystalInner.specularIntensity = 0.02;                                 // coated against reflections on the inside
  for (const m of [M.crystal, M.crystalInner]) m.specularColor.setRGB(0.8, 0.92, 1.08);
  const R = D.glassR, r1 = R - 0.25, dome = (z, r) => Array.from({ length: 25 }, (_, i) => [r * Math.cos(i / 24 * Math.PI / 2), z(r * Math.cos(i / 24 * Math.PI / 2))]);
  const top = dome(glassZ, r1).map(([r, z]) => [Math.max(r, 0), z]), under = dome(glassUnderZ, r1).map(([r, z]) => [Math.max(r, 0), z]).reverse();
  const edge = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * 75 * DEG; return [r1 + 0.25 * Math.cos(a), D.glassEdgeZ - 0.25 + 0.25 * Math.sin(a)]; });
  const part = (g, m, name, order) => { const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; return o; };
  const g = new THREE.Group(); g.name = 'crystal';
  g.add(
    part(lathe([[[R, D.glassUnderEdge], [R, D.glassEdgeZ - 0.25]], [...edge, ...top]], { segs: 200 }), M.crystal, 'crystal', 20),
    part(lathe([under], { segs: 160 }), M.crystalInner, 'crystal underside', 19),
  );
  return g;
}

/** What is black and stands still: the seal between glass and aluminium with its ledge over the dial's wall, and the
 *  floor of the hairline between aluminium and titanium with the aluminium's outer edge. */
function dark() {
  const R = D.glassR;
  return lathe([
    [[D.insertR0 + 0.05, D.insertZ0 - 0.1], [R + 0.05, D.insertZ0 - 0.07], [R + 0.005, D.insertZ0 - 0.12], [R + 0.005, D.rehautZ + 0.03]],
    [[R + 0.005, D.rehautZ + 0.03], [D.rehautR - 0.12, D.rehautZ + 0.03]], [[D.rehautR - 0.12, D.rehautZ + 0.03], [D.rehautR - 0.12, D.rehautZ - 0.02]],
    [[RING.inner + 0.05, 7.7], [INSERT.edge, 7.7]],
    [[INSERT.edge, 7.7], [INSERT.edge, insertZ(INSERT.edge) - INSERT.ease / 2], [INSERT.edge - INSERT.ease / 2, insertZ(INSERT.edge - INSERT.ease / 2)]],
  ], { segs: 288 });
}

// ---------------------------------------------------------------------------------------------
// turning

/**
 * How far the ring has turned under a finger. It has a pawl: it follows an anticlockwise push, gives a clockwise one no
 * more than the way back to the last click it passed, and let go it falls back on that click. Angles in radians,
 * anticlockwise seen from the front.
 */
export function ratchet() {
  let at = 0;
  const seat = () => Math.floor(at / CLICK + 1e-6) * CLICK;
  return { push(d) { at = Math.max(seat(), at + d); return at; }, settle() { at = seat(); return at; }, get at() { return at; }, get clicks() { return Math.round(seat() / CLICK); } };
}

function turning(group, moving, renderer, frozen) {
  const canvas = renderer && renderer.domElement, pawl = ratchet();
  let cam = null, held = false, last = null, shown = 0, travel = 0;
  // The angle about the watch's axis of the point of the ring under the pointer: on the plane of its top when it is seen
  // from in front, on the near side of its wall when it is seen from the side. [angle, which], or null.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inverse = new THREE.Matrix4(), point = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -D.bezelPeakZ);
  const angleAt = (ev) => {
    const b = canvas.getBoundingClientRect();
    if (!cam || !b.width || !b.height) return null;
    ndc.set((ev.clientX - b.left) / b.width * 2 - 1, 1 - (ev.clientY - b.top) / b.height * 2);
    ray.setFromCamera(ndc, cam);
    ray.ray.applyMatrix4(inverse.copy(group.matrixWorld).invert());
    const o = ray.ray.origin, d = ray.ray.direction;
    if (Math.abs(d.z) >= 0.5) return ray.ray.intersectPlane(plane, point) ? [Math.atan2(point.y, point.x), 'top'] : null;
    const A = d.x * d.x + d.y * d.y, B = o.x * d.x + o.y * d.y, disc = B * B - A * (o.x * o.x + o.y * o.y - D.bezelR ** 2);
    if (A < 1e-9 || disc < 0) return null;
    const t = (-B - Math.sqrt(disc)) / A;
    return t > 0 ? [Math.atan2(o.y + t * d.y, o.x + t * d.x), 'wall'] : null;
  };
  // The stage calls down() when a press begins on the ring, before or after this listener: so the first angle is taken
  // from the first event that finds the ring held.
  const follow = (ev) => {
    if (!held) return;
    if (!last && ev.type === 'pointermove' && canvas.setPointerCapture) { try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* the pointer is already up */ } }
    const now = angleAt(ev);
    if (now && last && now[1] === last[1]) { const d = Math.atan2(Math.sin(now[0] - last[0]), Math.cos(now[0] - last[0])); travel += Math.abs(d); pawl.push(d); }
    last = now;
  };
  if (canvas) { canvas.addEventListener('pointerdown', follow); canvas.addEventListener('pointermove', follow); }
  const press = [];
  if (canvas) {
    const unseen = new THREE.MeshBasicMaterial({ visible: false }), r = D.bezelR + 0.3, z = D.insertZ1 + 0.15;
    for (const [name, phi0] of [['bezel edge, 3 o\'clock side', -Math.PI / 2], ['bezel edge, 9 o\'clock side', Math.PI / 2]]) {
      const zone = new THREE.Mesh(lathe([[[r, D.bezelZ0], [r, z]], [[r, z], [19.5, z]]], { segs: 48, phi0, phiLen: Math.PI }), unseen);
      zone.name = name; group.add(zone);
      press.push({ object: zone, down() { held = true; last = null; travel = 0; },
        up() { held = false; last = null; if (travel < 0.4 * DEG) pawl.push(CLICK); pawl.settle(); } });   // a plain press: one click
    }
  }
  return {
    press,
    tick(date, dt, camera) {
      if (camera) cam = camera;
      shown = frozen ? pawl.at : shown + (pawl.at - shown) * Math.min(1, (dt || 0) * 24);
      moving.rotation.z = shown;
    },
    dispose() { if (canvas) { canvas.removeEventListener('pointerdown', follow); canvas.removeEventListener('pointermove', follow); } },
  };
}

// ---------------------------------------------------------------------------------------------

export function buildBezel({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group(); group.name = 'bezel';
  const moving = new THREE.Group(); moving.name = 'bezel, the part that turns';
  const part = (g, m, name, cast = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; return o; };
  const metal = ring(), marks = scale(), matt = F.insert.clone();
  matt.name = 'bezel aluminium'; matt.normalMap = grainMap(M); matt.normalScale = new THREE.Vector2(0.045, 0.045);
  moving.add(
    part(metal.geo, F.tiAO, 'bezel ring', true),
    part(insert(), matt, 'bezel insert', true),
    part(marks.lume, F.lumeRing, 'bezel scale'),
    part(marks.collar, M.polished, 'bezel pip ring'),
    part(marks.drop, F.lumePip, 'bezel pip'),
  );
  group.add(moving, part(dark(), M.gasket, 'crystal gasket'), crystal(M));

  // Checks: the ring's figures as built, and the budget.
  const p = metal.geo.attributes.position, box = new THREE.Box3().setFromBufferAttribute(p);
  let triangles = 0, ridge = -1, low = -1;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y), t = Math.abs(((Math.atan2(x, y) / DEG % 30) + 30) % 30 - 15);
    if (Math.abs(r - RING.wall) > 1e-3 || z < RING.lipZ + 0.2) continue;
    if (t > 14.9) ridge = Math.max(ridge, z + RING.ease);
    if (t < 0.3) low = Math.max(low, z + RING.ease);
  }
  const fail = (ok, text) => { if (!ok) report.warnings.push(`bezel: ${text}`); };
  fail(Math.abs(box.max.x - D.bezelR) < 0.01, `widest at ${box.max.x.toFixed(3)}, not ${D.bezelR}`);
  fail(Math.abs(ridge - D.bezelPeakZ) < 0.02, `a ridge ends at z ${ridge.toFixed(3)}, not ${D.bezelPeakZ}`);
  fail(Math.abs(low - D.bezelHollowZ) < 0.02, `a hollow ends at z ${low.toFixed(3)}, not ${D.bezelHollowZ}`);
  fail(triangles <= 90000, `${triangles} triangles, over 90000`);
  report.bezel = { triangles, ridge: +ridge.toFixed(3), hollow: +low.toFixed(3), hollowRadius: +metal.cut.R.toFixed(1) };
  return { group, ...turning(group, moving, renderer, frozen) };
}

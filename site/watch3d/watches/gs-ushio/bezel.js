// Everything above the case of the Ushio diver: the turning titanium ring with its 30 blocks, the glossy ceramic insert with
// the scale cut into it, the lume pip, and, standing still inside them, the metal seat and the flat crystal.
// Millimeters; +Z faces the viewer, 12 o'clock is +Y. Shared sizes come from dims.js. The ring's section was solved from its
// corners in three pictures at once (front, low three-quarter, side-on: 1.2 px rms); the scale and its letterforms were traced
// off the maker's front picture laid flat on the insert's cone, each digit turned upright.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, arc, insetPoly, lathe, polyArea, roundPoly } from '../../kit/geo.js';
import { D, insertZ } from './dims.js';
import { makeCeramic } from './finish.js';

// ---- the ring --------------------------------------------------------------------------------------------------------
// The notches' floor is not upright: it leans, which is why it shows so well from in front. Half the mouth, half the floor, and where the blocks' lower
// slope ends (bezelZ0) were solved with it.
const NOTCH = { mouth: 0.7, floor: 0.337, topR: D.bezelNotchR0, footR: D.bezelNotchR1 };
const FOOT_R = 19.78;               // [R] the lower slope runs in to here at bezelZ0
const EDGE = 0.045;                 // [E] the fine polished edge round every notch, a bright line on the macros
const LINE = 0.13;                  // [R] how much light is left in the dark hairline round each block's top, as on the front picture
const HOLLOW = { floor: 0.3, wall: 0.3 };   // [R] and in the notches: dark satin floors, walls that darken inwards, on all four pictures
const GRAIN = 1.6;                  // the ring's hairlines are finer than the case's
const RIM_R = 19.16;                // [E] the ring's inner edge; the insert's wall stands 0.06 inside it, a thin dark line
// ---- the insert ------------------------------------------------------------------------------------------------------
// Its inner edge. On the front picture the face ends at r 15.2, a bright and then dark bevel follows down to the ceramic's own
// wall, and a black gap runs from there to the metal lip at 14.85.
const INNER = { faceR: 15.2, bevelR: 15.0, bevelZ: 10.55, wallR: D.insertR0 };
const FACE = [15.27, 18.66];        // the plain cone the scale is cut into; the turned edges take over from here
const RIM = 0.3;                    // [R] how much light is left on the polished outer bevel, nearly black round most of the front picture
const SHEEN = 0.25;                 // the most the gloss adds: the real one goes from deep to steel blue, never to white or grey
const CUT = { lip: 0.022, deep: 0.11, side: 0.055 };   // [E] the ceramic's sharp edge over the paint, the paint's depth and its sloping sides
// ---- the seat --------------------------------------------------------------------------------------------------------
const LIP = { r0: 14.66, r1: 14.84, z: 10.56 };        // [R] radii of the bright ring between the black gap and the crystal; z [E]
const BEVEL = 0.3;                  // [E] the crystal's bevel, as wide as it is high: glassEdgeZ to glassTop
// How strongly each layer of the crystal reflects. The kit's 0.2 laid a grey veil over a flat dial.
const GLASS = { face: 0.035, inner: 0.01 };

const MOST = 150000, CALLS = 14;    // triangles; draw calls, where a part that casts a shadow is drawn twice

// ---------------------------------------------------------------------------------------------------------------------
// geometry

/** Gathers faces from corners { p, n, uv?, c? } and winds each one to face along its normals. */
function faces() {
  const P = [], N = [], U = [], C = [];
  const tri = (a, b, c) => {
    const e = [0, 1, 2].map((i) => b.p[i] - a.p[i]), f = [0, 1, 2].map((i) => c.p[i] - a.p[i]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...g) < 1e-10) return;
    const s = [0, 1, 2].map((i) => a.n[i] + b.n[i] + c.n[i]);
    for (const v of g[0] * s[0] + g[1] * s[1] + g[2] * s[2] < 0 ? [a, c, b] : [a, b, c]) {
      P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [0, 0])); C.push(v.c ?? 1, v.c ?? 1, v.c ?? 1);
    }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  return {
    tri, quad,
    /** The band between two rows of corners. */
    band(A, B, closed = false) { for (let i = 0; i < A.length - (closed ? 0 : 1); i++) { const j = (i + 1) % A.length; quad(A[i], A[j], B[j], B[i]); } },
    /** Takes in a finished geometry. */
    add(g, c = () => 1) {
      const f = g.index ? g.toNonIndexed() : g, k = f.attributes;
      for (let i = 0; i < k.position.count; i++) {
        P.push(k.position.getX(i), k.position.getY(i), k.position.getZ(i)); N.push(k.normal.getX(i), k.normal.getY(i), k.normal.getZ(i));
        const t = c(k.position.getX(i), k.position.getY(i));
        U.push(k.uv ? k.uv.getX(i) : 0, k.uv ? k.uv.getY(i) : 0); C.push(t, t, t);
      }
    },
    geo({ uv = false, color = false } = {}) {
      const g = new THREE.BufferGeometry(), put = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
      put('position', P, 3); put('normal', N, 3);
      if (uv) put('uv', U, 2);
      if (color) put('color', C, 3);
      return g;
    },
  };
}
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

/** The section of a turned edge: an open line of [r, z, radius], its corners rounded, dense enough for true normals. */
function soft(pts, steps = 7) {
  const out = [pts[0].slice(0, 2)];
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, a, b] = [pts[i], pts[i - 1], pts[i + 1]], u = unit([a[0] - p[0], a[1] - p[1]]), v = unit([b[0] - p[0], b[1] - p[1]]);
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, d = p[2] / Math.tan(half);
    const m = unit([u[0] + v[0], u[1] + v[1]]), c = [p[0] + m[0] * p[2] / Math.sin(half), p[1] + m[1] * p[2] / Math.sin(half)];
    const a0 = Math.atan2(p[1] + u[1] * d - c[1], p[0] + u[0] * d - c[0]), turn = Math.atan2(p[1] + v[1] * d - c[1], p[0] + v[0] * d - c[0]) - a0;
    const by = Math.atan2(Math.sin(turn), Math.cos(turn));
    out.push([p[0] + u[0] * (d + 0.004), p[1] + u[1] * (d + 0.004)]);          // the straight's own direction, kept right up to the round
    for (let k = 0; k <= steps; k++) out.push([c[0] + p[2] * Math.cos(a0 + by * k / steps), c[1] + p[2] * Math.sin(a0 + by * k / steps)]);
    out.push([p[0] + v[0] * (d + 0.004), p[1] + v[1] * (d + 0.004)]);
  }
  out.push(pts[pts.length - 1].slice(0, 2));
  return out;
}

/**
 * The titanium ring: { satin, mirror }. Brushed: the slope from the insert's edge down to the blocks' upper edge, its grain
 * running round, and the notches' floors. Polished: the blocks' upright faces, the slope below them, the notches' walls and the fine edges.
 */
function ring() {
  const satin = faces(), mirror = faces(), R = D.bezelR, { mouth, floor, topR, footR } = NOTCH, laps = Math.round(TAU * R / BRUSH_TILE * GRAIN);
  const rise = (D.bezelZ1 - D.bezelLandZ1) / (R - D.insertR1), topZ = (r) => D.bezelLandZ1 + (R - r) * rise, topN = unit([rise, 1]);
  const fall = (D.bezelLandZ0 - D.bezelZ0) / (R - FOOT_R), lowZ = (r) => D.bezelLandZ0 - (R - r) * fall, lowN = unit([fall, -1]);
  // A corner on a turned face at clock angle a (radians): the normal is given as [outwards, up].
  const on = (a, r, z, n, c = 1) => ({ p: [r * Math.sin(a), r * Math.cos(a), z], n: [n[0] * Math.sin(a), n[0] * Math.cos(a), n[1]], uv: [a / TAU * laps, (r - z) / BRUSH_TILE * GRAIN], c });
  for (let i = 0; i < D.bezelNotches; i++) {
    const mid = (i + 0.5) * TAU / D.bezelNotches, half = Math.PI / D.bezelNotches;      // a notch's middle; a block stands at 12
    // the notch's own frame: s sideways, q outwards along its middle, z up
    const world = ([s, q, z]) => [q * Math.sin(mid) + s * Math.cos(mid), q * Math.cos(mid) - s * Math.sin(mid), z];
    const turn = ([s, q, z]) => [q * Math.sin(mid) + s * Math.cos(mid), q * Math.cos(mid) - s * Math.sin(mid), z];
    const polar = (s, q) => [mid + Math.atan2(s, q), Math.hypot(s, q)];
    const flat = (pts, c) => { const n = turn(unit(cross(pts[1].map((v, k) => v - pts[0][k]), pts[2].map((v, k) => v - pts[0][k])))); return pts.map((p) => ({ p: world(p), n, c })); };
    const facing = (pts, out, c = 1, to = mirror) => { const f = flat(pts, c), o = turn(out), d = f[0].n[0] * o[0] + f[0].n[1] * o[1] + f[0].n[2] * o[2]; if (d < 0) for (const v of f) v.n = v.n.map((x) => -x); f.forEach((v, i) => { v.uv = [pts[i][0] / BRUSH_TILE * GRAIN, pts[i][2] / BRUSH_TILE * GRAIN]; }); to.quad(...f); };

    // the floor, leaning back towards its upper end, inside its fine edges
    const lean = (topR - footR) * EDGE / (topZ(topR) - lowZ(footR)), ft = [topR - lean, topZ(topR) - EDGE], fb = [footR + lean, lowZ(footR) + EDGE];   // on the walls' own leaning edge
    facing([[-floor, ...ft], [floor, ...ft], [floor, ...fb], [-floor, ...fb]], [0, 1, 0], HOLLOW.floor, satin);
    facing([[-floor, ...ft], [floor, ...ft], [floor + EDGE, topR - EDGE, topZ(Math.hypot(floor + EDGE, topR - EDGE))], [-floor - EDGE, topR - EDGE, topZ(Math.hypot(floor + EDGE, topR - EDGE))]], [0, 1, 1], LINE);
    facing([[-floor, ...fb], [floor, ...fb], [floor + EDGE, footR - EDGE, lowZ(Math.hypot(floor + EDGE, footR - EDGE))], [-floor - EDGE, footR - EDGE, lowZ(Math.hypot(floor + EDGE, footR - EDGE))]], [0, 1, -1]);

    const n = 4, qm = Math.sqrt(R * R - mouth * mouth), qe = Math.sqrt(R * R - (mouth + EDGE) ** 2);
    for (const s of [-1, 1]) {
      // the wall: the floor leans and the mouth is upright, so it winds a little, and its normals with it
      const A = [s * mouth, qm, D.bezelLandZ1], B = [s * mouth, qm, D.bezelLandZ0], C = [s * floor, topR, topZ(topR)], E = [s * floor, footR, lowZ(footR)];
      const at = (u, v) => lerp(lerp(B, A, v), lerp(E, C, v), u);          // u from the mouth in to the floor, v from the foot up
      const wall = (u, v) => {
        const du = at(1, v).map((x, k) => x - at(0, v)[k]), dv = at(u, 1).map((x, k) => x - at(u, 0)[k]), w = unit(cross(du, dv));
        return { p: world(at(u, v)), n: turn(w[0] * s > 0 ? w.map((x) => -x) : w), c: 1 - (1 - HOLLOW.wall) * Math.min(1, 1.6 * u) };
      };
      const u0 = EDGE / Math.hypot(mouth - floor, qm - topR), ev = (u) => EDGE / (at(u, 1)[2] - at(u, 0)[2]);
      const grid = Array.from({ length: n + 1 }, (_, k) => { const u = u0 + (1 - u0) * k / n, e = ev(u); return [wall(u, e), wall(u, 1 - e)]; });
      for (let k = 0; k < n; k++) mirror.band(grid[k], grid[k + 1]);
      // its fine edges against the block's face and the two slopes
      const side = (k, up) => { const q = lerp([mouth + EDGE, qe], [floor + EDGE, (up ? topR : footR) - EDGE], k / n), r = Math.hypot(...q); return [s * q[0], q[1], (up ? topZ : lowZ)(r)]; };
      const inner = (k, up) => { const u = u0 + (1 - u0) * k / n, e = ev(u); return at(u, up ? 1 - e : e); };
      facing([inner(0, false), inner(0, true), side(0, true), side(0, false)], [-s, 1, 0]);
      for (const up of [true, false]) for (let k = 0; k < n; k++) facing([inner(k, up), inner(k + 1, up), side(k + 1, up), side(k, up)], [-s, 0, up ? 1 : -1], up ? LINE : 1);

      // the slopes beside the notch, from its edge in to the ring's inner rim and its foot
      for (const up of [true, false]) {
        const N = up ? topN : lowN, z = up ? topZ : lowZ, end = up ? RIM_R + 0.04 : FOOT_R, to = up ? satin : mirror;
        const line = [[mid, topR - EDGE]];
        if (!up) line[0][1] = footR - EDGE;
        for (let k = n; k >= 0; k--) { const [x, q] = side(k, up); line.push(polar(x, q)); }
        // the notch's edge is straight, so between its corners it lies a hair inside its circle
        const block = Math.atan2(mouth + EDGE, qe);
        for (let k = up ? 0 : 1; k <= 5; k++) line.push([mid + s * (block + (half - block) * k / 5), R]);
        line[0][1] = line[1][1] * Math.cos(line[1][0] - mid);
        const dim = (i, j) => (up && j < 2 && i > n + 1 ? LINE : 1);          // the hairline runs along the block's outer edge only: beside the notch the fine edge is dark itself
        const rows = up ? [0, EDGE, EDGE + 0.006, 0.4, 0.8] : [0, 0.1], G = [...rows, 9].map((w, j) => line.map(([a, r], i) => { const x = w === 9 ? end : r + Math.max(-w, (end - r) * (j + 1) / (rows.length + 1)); return on(a, x, z(x), N, dim(i, j)); }));
        for (let j = 0; j < rows.length; j++) to.band(G[j], G[j + 1]);
        if (up) {           // the rim beside the insert: a fine edge and a wall down into the dark
          const rim = [[RIM_R + 0.04, topZ(RIM_R + 0.04)], [RIM_R, topZ(RIM_R) - 0.04], [RIM_R, D.bezelZ1 - 0.3]], q = Math.SQRT1_2;
          for (const [a, b, m, c] of [[0, 1, [-q, q], 1], [1, 2, [-1, 0], 0.4]]) mirror.band(line.map(([t]) => on(t, ...rim[a], m, c)), line.map(([t]) => on(t, ...rim[b], m, c)));
        }
      }
      // half of the next block's upright face
      const a0 = Math.atan2(mouth + EDGE, qe), arcs = [0, 1, 2, 3, 4, 5].map((k) => mid + s * (a0 + (half - a0) * k / 5));
      mirror.band(arcs.map((a) => on(a, R, D.bezelLandZ0, [1, 0])), arcs.map((a) => on(a, R, D.bezelLandZ1, [1, 0])));
    }
  }
  return { satin: satin.geo({ uv: true, color: true }), mirror: mirror.geo({ color: true }) };
}

// ---------------------------------------------------------------------------------------------------------------------
// the scale. Outlines are [x, y, radius of the corner]; a digit's origin is its own middle

// [R] Traced off the maker's front picture (23.6 px/mm), each digit turned upright: 1.95 high, strokes 0.32 across and 0.40 upright.
const ZERO = [[-1.235, -0.975, 0.55], [1.235, -0.975, 0.55], [1.235, 0.975, 0.55], [-1.235, 0.975, 0.55]];
const ZERO_HOLE = [[-0.85, -0.655, 0.31], [0.85, -0.655, 0.31], [0.85, 0.655, 0.31], [-0.85, 0.655, 0.31]];
const FOUR_HOLE = [[-0.8, -0.235, 0.04], [0.53, -0.235, 0.05], [0.53, 0.68, 0.05], [0.12, 0.68, 0.12]];
const DIGIT = {
  1: [[0.39, 0.99, 0.06], [0.39, -0.985, 0.06], [-0.01, -0.985, 0.06], [-0.01, 0.57, 0.04], [-0.395, 0.475, 0.06], [-0.395, 0.815, 0.06], [0.08, 0.99, 0.12]],
  2: [[-1.165, -0.97, 0.06], [-1.165, -0.553, 0.06], [0.71, 0.312, 0.17], [0.71, 0.66, 0.18], [-0.68, 0.66, 0.24], [-0.79, 0.45, 0.06], [-1.16, 0.54, 0.06],
    [-1.03, 0.98, 0.42], [1.12, 0.98, 0.5], [1.12, 0.143, 0.4], [-0.435, -0.557, 0.03], [-0.435, -0.64, 0.03], [1.16, -0.64, 0.06], [1.16, -0.97, 0.06]],
  3: [[-1.155, 0.545, 0.06], [-1.05, 0.98, 0.42], [1.14, 0.98, 0.5], [1.14, 0.33, 0.35], [1.07, 0.16, 0.2], [0.955, 0.04, 0.015], [1.1, -0.09, 0.2], [1.17, -0.27, 0.35],
    [1.17, -0.975, 0.52], [-1.06, -0.975, 0.42], [-1.18, -0.59, 0.06], [-0.9, -0.47, 0.06], [-0.78, -0.655, 0.2], [0.8, -0.655, 0.25], [0.8, -0.125, 0.25],
    [-0.4, -0.125, 0.06], [-0.4, 0.14, 0.06], [0.74, 0.14, 0.24], [0.74, 0.66, 0.24], [-0.79, 0.66, 0.24], [-0.89, 0.49, 0.06]],
  4: [[-0.04, 0.98, 0.1], [0.945, 0.98, 0.06], [0.945, -0.26, 0.04], [1.245, -0.26, 0.06], [1.245, -0.565, 0.06], [0.935, -0.565, 0.04], [0.935, -0.98, 0.06],
    [0.535, -0.98, 0.06], [0.535, -0.565, 0.04], [-1.245, -0.565, 0.06], [-1.245, -0.2, 0.06]],
  5: [[-1.11, 0.98, 0.06], [0.95, 0.98, 0.06], [0.95, 0.665, 0.06], [-0.715, 0.665, 0.04], [-0.715, 0.235, 0.03], [-0.54, 0.325, 0.2], [1.11, 0.325, 0.55],
    [1.11, -0.98, 0.55], [-1.0, -0.98, 0.45], [-1.12, -0.61, 0.06], [-0.71, -0.52, 0.06], [-0.62, -0.655, 0.18], [0.69, -0.655, 0.29], [0.69, 0.03, 0.29],
    [-0.57, 0.03, 0.14], [-0.665, -0.13, 0.05], [-1.11, -0.13, 0.06]],
};
// [R] Where they stand in their numeral, x from the minute's own line, all 17.27 out, and how far each leans outward, degrees:
// about two thirds of what the bezel's curve would ask.
const PAIR = { y: 17.27, lean: 3.1, right: 1.38, left: { 2: -1.31, 3: -1.38, 4: -1.395, 5: -1.3 }, ten: { left: -1.4, leanLeft: 3.5, right: 0.95, leanRight: 2 } };
const BAR = { w: 0.535, r0: 15.48, r1: 18.32 };                          // [R] at 5, 15, 25...
const DOT = { w: 0.362, r: 15.67 };                                      // [R] square
const POINT = [[-0.455, 15.465, 0.06], [0.455, 15.465, 0.06], [0.455, 15.79, 0.06], [0, 16.16, 0.06], [-0.455, 15.79, 0.06]];   // [R] the little house under a numeral
// [R] The triangle's long side runs round with the bezel; its corners are cut off short.
const TRIANGLE = { foot: [0.44, 15.49], top: [2.19, 18.06], corner: [2.05, 18.285], r: 18.395 };
const PIP = { r: 17.12, ring: 1.025, plot: 0.765, proud: 0.05 };         // [R] proud [E]: domed, on the low picture

/** The same corners a distance d further in (out, when negative), each round keeping its middle: the two lines then have the
 *  same number of points and lie side by side all the way. */
function inside(poly, d) {
  const n = poly.length, moved = insetPoly(poly, d);
  return moved.map(([x, y], i) => {
    const a = poly[(i + n - 1) % n], p = poly[i], b = poly[(i + 1) % n], bulge = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) > 0;
    return [x, y, p[2] ? Math.max(0.004, bulge ? p[2] - d : p[2] + d) : 0];
  });
}
/** A sharp outline moved by (x, y), leaned, then turned to a clock angle; anticlockwise whichever way it was written. */
function placed(poly, deg, x = 0, y = 0, lean = 0) {
  const t = -lean * DEG, c = Math.cos(t), s = Math.sin(t), C = Math.cos(deg * DEG), S = Math.sin(deg * DEG);
  const out = poly.map(([u, v, r = 0]) => { const X = x + u * c - v * s, Y = y + u * s + v * c; return [X * C + Y * S, Y * C - X * S, r]; });
  return polyArea(out) < 0 ? out.reverse() : out;
}
const circle = (deg, r, n = 56) => placed(Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU), 0]), deg, 0, PIP.r);

/** Every cut: { deg, line, stand: what is left standing in it }, all of them sharp outlines with their corners' radii. */
function cuts() {
  const out = [], add = (deg, line, stand = [], steps = 2) => out.push({ deg, line, stand, steps });
  for (let m = 1; m < 60; m++) {
    const deg = m * 6;
    if (m % 10 === 5) add(deg, placed([[-BAR.w / 2, BAR.r0, 0.06], [BAR.w / 2, BAR.r0, 0.06], [BAR.w / 2, BAR.r1, 0.06], [-BAR.w / 2, BAR.r1, 0.06]], deg));
    else if (m % 10) { const h = DOT.w / 2; add(deg, placed([[-h, DOT.r - h, 0.06], [h, DOT.r - h, 0.06], [h, DOT.r + h, 0.06], [-h, DOT.r + h, 0.06]], deg)); } else {
      const ten = m / 10, one = ten === 1, left = one ? [PAIR.ten.left, PAIR.y, -PAIR.ten.leanLeft] : [PAIR.left[ten], PAIR.y, -PAIR.lean];
      const right = one ? [PAIR.ten.right, PAIR.y, PAIR.ten.leanRight] : [PAIR.right, PAIR.y, PAIR.lean];
      add(deg, placed(POINT, deg));
      add(deg, placed(DIGIT[ten], deg, ...left), ten === 4 ? [placed(FOUR_HOLE, deg, ...left)] : [], 8);
      add(deg, placed(ZERO, deg, ...right), [placed(ZERO_HOLE, deg, ...right)], 9);
    }
  }
  const { foot, top, corner, r } = TRIANGLE, a = Math.atan2(corner[0], corner[1]), back = [];
  for (let i = 1; i < 20; i++) back.push([r * Math.sin(a - 2 * a * i / 20), r * Math.cos(a - 2 * a * i / 20), 0]);
  add(0, placed([[-foot[0], foot[1], 0.07], [foot[0], foot[1], 0.07], [top[0], top[1], 0.07], [corner[0], corner[1], 0.07], ...back, [-corner[0], corner[1], 0.07], [-top[0], top[1], 0.07]], 0), [circle(0, PIP.ring)]);
  return out;
}

const FINE = 0.8;                   // mm, the longest side of a triangle on the cone
const LEAN = unit([D.insertSlope, 1]);
/** The insert and its scale: { ceramic, paint }, and in `off` how far the cut face's area is from what it should be. */
function insert() {
  const ceramic = faces(), paint = faces(), clean = ([x, y]) => [x, y];
  /** A corner on the cone, h over its face. */
  const up = ([x, y], h = 0) => { const r = Math.hypot(x, y); return { p: [x, y, insertZ(r) + h], n: [LEAN[0] * x / r, LEAN[0] * y / r, LEAN[1]] }; };
  let laid = 0;
  /** A flat outline with holes, cut into triangles no side of which is over `most`: the gloss shows every bend of its normals.
   *  A side is halved by its own length alone, so two triangles that share one agree. */
  const sheet = (to, line, holes, h, most) => {
    const all = [line, ...holes].flat(), v = (p) => new THREE.Vector2(p[0], p[1]);
    const put = (a, b, c) => {
      const ab = Math.hypot(a[0] - b[0], a[1] - b[1]), bc = Math.hypot(b[0] - c[0], b[1] - c[1]), ca = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(ab, bc, ca), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (m <= most) { to.tri(up(a, h), up(b, h), up(c, h)); laid += to === ceramic ? Math.abs(polyArea([a, b, c])) : 0; return; }
      if (m === ab) { const q = mid(a, b); put(a, q, c); put(q, b, c); } else if (m === bc) { const q = mid(b, c); put(a, b, q); put(a, q, c); } else { const q = mid(c, a); put(a, b, q); put(q, b, c); }
    };
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(line.map(v), holes.map((q) => q.map(v)))) put(all[a], all[b], all[c]);
  };
  /** The side of a cut between two lines, at heights h0 and h1. in: +1 when the cut lies to the left of the line (its outer
   *  edge), -1 round what stands in it. The normal rounds a curve and breaks at a corner. */
  const side = (to, L0, h0, L1, h1, way) => {
    const n = L0.length, slope = Math.max(1e-6, Math.hypot(L1[0][0] - L0[0][0], L1[0][1] - L0[0][1]) < 1e-6 ? 1e-6 : CUT.side), drop = h0 - h1;
    const edge = L0.map((p, i) => { const q = L0[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l * way, (q[0] - p[0]) / l * way]; });
    const blend = (a, b) => (a[0] * b[0] + a[1] * b[1] > 0.8 ? unit([a[0] + b[0], a[1] + b[1]]) : a);
    const nor = (m) => unit([m[0] * drop, m[1] * drop, slope]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = nor(blend(edge[i], edge[(i + n - 1) % n])), b = nor(blend(edge[i], edge[j])), long = Math.hypot(L0[j][0] - L0[i][0], L0[j][1] - L0[i][1]);
      // halved as the sheet beside it is, so that both have the same corners
      let k = 1; while (long / k > FINE) k *= 2;
      const row = (L, h) => Array.from({ length: k + 1 }, (_, t) => ({ p: up(lerp(L[i], L[j], t / k), h).p, n: lerp(a, b, t / k) }));
      to.band(row(L0, h0), row(L1, h1));
    }
  };
  const round = (poly, steps) => roundPoly(poly, 0, steps).map(clean);
  const list = cuts(), holes = Array.from({ length: 12 }, () => []);
  let hollow = 0;
  for (const { deg, line, stand, steps } of list) {
    const L = round(line, steps), F = round(inside(line, CUT.side), steps), S = stand.map((s) => round(s, steps)), T = stand.map((s) => round(inside(s, -CUT.side), steps));
    holes[Math.round(deg / 30) % 12].push(L);
    hollow += polyArea(L) - S.reduce((a, s) => a + polyArea(s), 0);
    side(ceramic, L, 0, L, -CUT.lip, 1);
    side(paint, L, -CUT.lip, F, -CUT.deep, 1);
    S.forEach((s, i) => { side(ceramic, s, 0, s, -CUT.lip, -1); side(paint, s, -CUT.lip, T[i], -CUT.deep, -1); });
    sheet(paint, F, T, -CUT.deep, FINE);
    // what stands in the cut keeps the ceramic's face; the one in the triangle has the pip's hole in it
    for (const s of S) {
      const pit = deg === 0 ? [circle(0, PIP.plot + 0.03)] : [];
      for (const p of pit) { side(ceramic, p.map(clean), 0, p.map(clean), -0.09, 1); hollow += polyArea(p); }
      sheet(ceramic, s, pit.map((p) => p.map(clean)), 0, FINE);
    }
  }
  // The face in twelve pieces, a five-minute mark in the middle of each; whole degrees, so that neighbors share their corners.
  const at = (deg, r) => { const a = ((deg + 360) % 360) * DEG; return [r * Math.sin(a), r * Math.cos(a)]; };
  for (let k = 0; k < 12; k++) {
    const line = [];
    for (let d = -15; d <= 15; d++) line.push(at(30 * k + d, FACE[0]));
    for (let d = 15; d >= -15; d--) line.push(at(30 * k + d, FACE[1]));
    sheet(ceramic, line, holes[k], 0, FINE);
  }
  const want = 180 * Math.sin(DEG) * (FACE[1] ** 2 - FACE[0] ** 2) - hollow;
  // The turned edges. Outside: a round shoulder, the polished bevel, a low upright wall. Inside: a narrow bevel and a wall.
  const wall = D.insertR1, bz = insertZ(D.insertBevelR);
  ceramic.add(lathe([soft([[wall, D.bezelZ1 - 0.25], [wall, D.insertRimZ, 0.05], [D.insertBevelR, bz, 0.06], [FACE[1], insertZ(FACE[1])]])], { segs: 360 }), (x, y) => { const t = Math.min(1, Math.max(0, (Math.hypot(x, y) - 18.7) / 0.08)); return 1 - (1 - RIM) * t; });
  ceramic.add(lathe([soft([[FACE[0], insertZ(FACE[0])], [INNER.faceR, insertZ(INNER.faceR), 0.05], [INNER.bevelR, INNER.bevelZ, 0.06], [INNER.wallR, 9.95]])], { segs: 360 }));
  return { ceramic: ceramic.geo({ color: true }), paint: paint.geo(), off: Math.abs(laid - want), marks: list.length };
}

/** The plot of lume in the triangle: a low dome that fills its pit. */
function pip() {
  const f = faces(), { plot, proud } = PIP, n = 56, prof = [[plot + 0.05, -0.08], [plot, -0.03], [plot - 0.02, -0.012]];
  for (let k = 1; k <= 8; k++) { const t = 1 - k / 8; prof.push([(plot - 0.02) * t, -0.012 + (proud + 0.012) * (1 - t * t)]); }
  const rows = prof.map(([rho, h], i) => Array.from({ length: n }, (_, j) => {
    const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a), x = rho * c, y = PIP.r + rho * s, r = Math.hypot(x, y);
    const [p, q] = [prof[Math.max(0, i - 1)], prof[Math.min(prof.length - 1, i + 1)]], k = i === prof.length - 1 ? 0 : (q[1] - p[1]) / (q[0] - p[0]);
    return { p: [x, y, insertZ(r) + h], n: unit([D.insertSlope * x / r - k * c, D.insertSlope * y / r - k * s, 1]) };
  }));
  for (let i = 0; i < rows.length - 1; i++) f.band(rows[i], rows[i + 1], true);
  return f.geo();
}

// ---------------------------------------------------------------------------------------------------------------------
// the crystal

/**
 * The body of the glass at its edge. The kit's crystal only adds reflections, so against the pale page the edge would turn
 * white; in the pictures it is grey glass with one thin line at its corner. From in front there is next to none of it (`floor`),
 * and the rest (`edge`) comes in as the watch is tipped from `from` to `to` (0 square on, 1 seen from the side), so it never lies over the
 * markers. far: the wall on the other side, seen through the top. A bright `line` goes out with the room at night.
 */
function glassBody({ floor = 0, edge = 0, tint = 0x34383c, from = 0.6, to = 0.95, far = false, line = false }) {
  return new THREE.ShaderMaterial({
    name: 'crystal body',
    uniforms: { tint: { value: new THREE.Color(tint) }, lit: { value: line ? new THREE.Color(tint).g : 0 }, amount: { value: new THREE.Vector4(floor, edge, from, to) } },
    vertexShader: `varying vec3 vV; varying vec3 vUp;
      void main() { vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vUp = normalMatrix * vec3( 0.0, 0.0, 1.0 ); vV = - mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float lit; uniform vec4 amount; varying vec3 vV; varying vec3 vUp;
      void main() {
        float tip = 1.0 - abs( dot( normalize( vUp ), normalize( vV ) ) ), room = lit > 0.0 ? smoothstep( 0.1, 1.0, tint.g / lit ) : 1.0;
        gl_FragColor = vec4( tint, room * ( amount.x + amount.y * smoothstep( amount.z, amount.w, tip ) ) );
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: far ? THREE.BackSide : THREE.FrontSide, toneMapped: false,
  });
}

/** The version's ceramic. What it mirrors is held under SHEEN and takes on the ceramic's own hue the brighter it gets, so a
 *  bright room turns the blue lighter and never grey. Worked back through the page's tone mapping (which takes the grey out
 *  of dark colors) from the maker's front picture: (13,28,53) and (12,21,36) in shade, (44,64,89) and (78,111,142) in light. */
function ceramicOf(look) {
  const m = makeCeramic(look && look.insert !== undefined ? look.insert : 0x0d1930);
  const gleam = m.onBeforeCompile;      // finish.js's soft light: it lands after this cap, which would swallow it
  m.vertexColors = true;
  m.onBeforeCompile = (s, r) => {
    gleam.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 gloss = ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat + reflectedLight.directSpecular + reflectedLight.indirectSpecular;
        float most = max( gloss.r, max( gloss.g, gloss.b ) );
        vec3 hue = mix( vec3( 1.0 ), sqrt( diffuse / max( max( diffuse.r, diffuse.g ), max( diffuse.b, 1e-4 ) ) ), most / ( most + 0.06 ) );
        hue *= vColor.r * ${SHEEN.toFixed(3)} / ( ${SHEEN.toFixed(3)} + most );
        clearcoatSpecularDirect *= hue; clearcoatSpecularIndirect *= hue; reflectedLight.directSpecular *= hue; reflectedLight.indirectSpecular *= hue; }`);
  };
  m.customProgramCacheKey = () => `gs ushio ceramic with its gleam ${SHEEN}`;
  return m;
}

function part(g, m, name, { cast = false, receive = true, order = 0 } = {}) {
  const o = new THREE.Mesh(g, m);
  o.name = name; o.castShadow = cast; o.receiveShadow = receive; o.renderOrder = order;
  return o;
}

/** Flat sapphire with a bevelled edge, in layers that write no depth. */
function crystal(M) {
  const R = D.glassR, T = D.glassTop, E = D.glassEdgeZ, r = R - BEVEL, q = { receive: false }, g = new THREE.Group();
  g.name = 'crystal';
  const coat = (from, name, k) => { const m = from.clone(); m.name = name; m.specularIntensity = k; return m; };
  const wall = [[R - 0.02, D.glassUnder], [R - 0.02, E]], slant = [[R - 0.02, E], [r, T - 0.02]];
  g.add(
    part(lathe([[[R, LIP.z - 0.1], [R, E]], [[R, E], [r, T]], [[r, T], [r - 0.2, T], [0.2, T], [0, T]]], { segs: 240 }), coat(M.crystal, 'crystal', GLASS.face), 'crystal', { ...q, order: 20 }),
    part(lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.3, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 180 }), coat(M.crystalInner, 'crystal underside', GLASS.inner), 'crystal underside', { ...q, order: 19 }),
    part(lathe([wall, slant], { segs: 240 }), glassBody({ floor: 0.04, edge: 0.4, from: 0.75 }), 'crystal edge body', { ...q, order: 18 }),
    part(lathe([wall, slant], { segs: 240 }), glassBody({ edge: 0.55, from: 0.4, to: 0.8, far: true }), 'crystal far edge body', { ...q, order: 17 }),
    part(lathe([[[R + 0.004, E - 0.03], [R + 0.004, E], [R - 0.03, E + 0.034]]], { segs: 240 }), glassBody({ floor: 0.08, edge: 0.14, tint: 0xdfe5e8, from: 0.3, to: 0.8, line: true }), 'crystal corner line', { ...q, order: 22 }),
  );
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------

export async function buildBezel({ M, F, report, look }) {
  const group = new THREE.Group(), turning = new THREE.Group();
  group.name = 'bezel'; turning.name = 'bezel ring';
  const metal = ring(), top = insert(), face = part(top.ceramic, ceramicOf(look), 'bezel insert', { cast: true });
  turning.add(
    part(metal.satin, F.tiSatinAO, 'bezel slope'),
    part(metal.mirror, F.tiMirrorAO, 'bezel blocks', { cast: true }),
    face,
    part(top.paint, F.white, 'bezel scale'),
    part(pip(), F.lumePip, 'bezel pip'),
  );
  // Standing still. The dark: the seam over the case, the line round the insert, the gap inside it, the seal round the glass.
  const neck = 19.3;                // inside the edge of the case's top (dims caseTopR 19.2)
  const dark = lathe([
    [[neck, D.caseTopZ - 0.25], [neck, D.bezelZ0 + 0.005]], [[neck, D.bezelZ0 + 0.005], [FOOT_R, D.bezelZ0 + 0.005]],
    [[RIM_R + 0.03, D.bezelZ1 - 0.2], [D.insertR1 - 0.03, D.bezelZ1 - 0.2]],
    [[INNER.wallR + 0.03, 10], [LIP.r1 - 0.03, 10]],
    [[LIP.r0 + 0.02, LIP.z - 0.12], [D.glassR - 0.04, LIP.z - 0.12]],
  ], { segs: 240 });
  // The seat: a low bright lip round the crystal and the shelf it lies on, which runs over the end of the dial's wall and
  // passes behind that wall as it leans in.
  const seat = lathe([
    [[LIP.r1, 9.8], [LIP.r1, LIP.z - 0.05]], [[LIP.r1, LIP.z - 0.05], [LIP.r1 - 0.05, LIP.z]], [[LIP.r1 - 0.05, LIP.z], [LIP.r0 + 0.03, LIP.z]],
    [[LIP.r0 + 0.03, LIP.z], [LIP.r0, LIP.z - 0.03]], [[LIP.r0, LIP.z - 0.03], [LIP.r0, D.rehautZ + 0.02]],
    [[LIP.r0, D.rehautZ + 0.02], [D.rehautR - 0.02, D.rehautZ + 0.02]], [[D.rehautR - 0.02, D.rehautZ + 0.02], [D.rehautR - 0.02, D.rehautZ - 0.25]],
  ], { segs: 240 });
  group.add(turning, part(dark, F.dark, 'bezel gasket'), part(seat, F.tiSeat, 'bezel seat'), crystal(M));

  let triangles = 0, calls = 0;
  group.traverse((o) => { if (o.isMesh) calls += o.castShadow ? 2 : 1; if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const box = new THREE.Box3().setFromObject(turning), p = metal.mirror.attributes.position, warn = (s) => report.warnings.push(`bezel: ${s}`);
  let atTwelve = 0;                 // the blocks' faces reach +Y at full radius only when one stands at 12
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.3) atTwelve = Math.max(atTwelve, p.getY(i));
  report.bezel = { triangles, calls, widest: +box.max.x.toFixed(3), marks: top.marks, faceOff: +top.off.toFixed(5) };
  if (triangles > MOST) warn(`${triangles} triangles, over ${MOST}`);
  if (calls > CALLS) warn(`${calls} draw calls, over ${CALLS}`);
  if (Math.abs(box.max.y - D.bezelR) > 0.01) warn(`widest at r ${box.max.y.toFixed(3)}, not ${D.bezelR}`);
  if (Math.abs(atTwelve - D.bezelR) > 0.01) warn(`no block at 12 (r ${atTwelve.toFixed(2)} there)`);
  if (top.marks !== 70) warn(`${top.marks} cuts in the insert, not 70`);      // 59 minutes, two digits more at each of five numerals, the triangle
  if (top.off > 0.002) warn(`the insert's face is ${top.off.toFixed(3)} mm2 off: a cut was lost or doubled`);

  return {
    group, ring: turning,
    async recolor(to) {
      const fresh = ceramicOf(to);
      return { apply() { const old = face.material; face.material = fresh; old.dispose(); }, drop() { fresh.dispose(); } };
    },
  };
}

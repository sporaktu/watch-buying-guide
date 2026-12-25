// The case of the Cape Cod and its crown, in polished steel [maker's pictures]. Seen from above it is a link of anchor chain: two round
// rails with a square body between them. Each rail runs from lug tip to lug tip as one tube, arched along the watch. Inside it, beyond
// a sharp crease, the body's face runs on from its corners into the four lugs, falls towards the gap and rolls over into the wall
// beside the strap. Under the rail lies a second crease and then the flank, which bulges out again and ends over the back plate.
//
// buildCase   the rails with the lugs, the body with its face, ends and opening, the flank, the two stubs, the bars, a floor under the
//             dial. The back plate is in back.js
// buildCrown  the crown and its tube
//
// How it is made: a rail with its two lugs is one skin through sections of constant y, and so is the flank. The body is a block between
// them. The parts run into one another, which draws the creases: between rail and face, between lug and body, under the rail.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, BRUSH_TILE } from '../../kit/geo.js';
import { bend, clamp, ease, fromCorners, line, loft, mirrored, mix, quarter, roundRect, rows, shaded, softPoly } from './case-parts.js';
import { curve } from './size.js';

// NOT IN DIMS. A lug of the Small by sections of constant y, from the end of the body to the tip, in mm. [R] front pictures 040244 and
// 055548 for x and y; camera solve of 044312 back-5 and side-4 for the heights (its flat underside agrees to 0.1 mm in four places).
//   c      where the rail meets the lug's upper face, and how far that lies under the rail's top
//   e, w   the wall beside the strap: its upper edge, and where it stands out furthest
//   f, g   the flat underside, from its inner to its outer edge;  u: where the rail's round begins, beyond a narrow chamfer
//   o      the height at which the rail stands out furthest;  top: the rail's crest (null: size.railTop)
//    y      c           e           w            f            g             u             o     top
const LUG = [
  [10.3,  9.70, 0.44, 8.45, 4.55, 8.05, 2.60, 8.80, 1.30, 10.60, 1.60, 10.92, 2.18, 3.95, null],
  [10.9,  9.69, 0.44, 8.40, 4.02, 7.95, 2.45, 8.70, 1.12, 10.72, 1.30, 11.06, 1.80, 3.78, 5.50],
  [11.5,  9.68, 0.44, 8.34, 3.80, 7.88, 2.30, 8.56, 1.00, 10.80, 1.12, 11.08, 1.58, 3.56, 5.30],
  [12.0,  9.64, 0.44, 8.20, 3.64, 7.73, 2.20, 8.40, 0.92, 10.82, 1.03, 10.98, 1.52, 3.38, 5.12],
  [12.5,  9.57, 0.44, 7.92, 3.51, 7.42, 2.10, 8.12, 0.83, 10.62, 0.93, 10.70, 1.50, 3.21, 4.93],
  [13.0,  9.47, 0.44, 7.52, 3.40, 7.12, 2.00, 7.82, 0.72, 10.28, 0.81, 10.36, 1.46, 3.05, 4.72],
  [13.6,  9.23, 0.46, 7.30, 3.24, 7.05, 1.90, 7.63, 0.59, 9.80, 0.68, 9.90, 1.42, 2.90, 4.48],
  [14.2,  8.83, 0.50, 7.27, 3.10, 7.05, 1.80, 7.60, 0.47, 9.22, 0.56, 9.34, 1.36, 2.76, 4.23],
  [14.8,  8.20, 0.54, 7.27, 2.94, 7.06, 1.75, 7.62, 0.35, 8.60, 0.42, 8.74, 1.30, 2.60, 3.95],
  [15.4,  7.82, 0.50, 7.27, 2.77, 7.07, 1.72, 7.66, 0.26, 8.02, 0.30, 8.16, 1.22, 2.42, 3.66],
  [15.9,  7.60, 0.42, 7.27, 2.58, 7.09, 1.70, 7.60, 0.42, 7.78, 0.46, 7.90, 1.16, 2.24, 3.30],
  [16.25, 7.46, 0.28, 7.28, 2.38, 7.13, 1.68, 7.44, 0.74, 7.56, 0.78, 7.66, 1.20, 2.08, 2.84],
  [16.47, 7.36, 0.16, 7.28, 2.12, 7.20, 1.66, 7.33, 1.14, 7.37, 1.16, 7.41, 1.34, 1.90, 2.36],
  [16.55, 7.30, 0.04, 7.28, 1.86, 7.27, 1.68, 7.28, 1.52, 7.29, 1.52, 7.30, 1.54, 1.74, 1.96],
];
// NOT IN DIMS. The flank under the rail: how far out and how high its bulge, its lower edge, which on the Small steps down near both ends
// and rises at the corner to the rail, and its shoulder at the dark groove under the rail [R] camera solve. A table with one height for
// the lower edge is a flank without the step
//    y     bulge        lower edge   shoulder
const FLANK = [
  [0,     11.14, 2.10, 10.27, 1.05, 3.12],
  [4.5,   11.14, 2.06, 10.27, 1.05, 2.92],
  [7.0,   11.14, 1.88, 10.27, 1.05, 2.58],
  [7.7,   11.14, 1.78, 10.28, 0.96, 2.45],
  [8.3,   11.15, 1.68, 10.30, 0.78, 2.33],
  [8.9,   11.15, 1.58, 10.34, 0.56, 2.20],
  [9.5,   11.17, 1.48, 10.40, 0.34, 2.07],
  [10.1,  11.19, 1.40, 10.45, 0.18, 1.95],
  [10.7,  11.20, 1.36, 10.48, 0.24, 1.98],
  [11.1,  11.19, 1.38, 10.54, 0.42, 2.02],
  [11.45, 11.16, 1.42, 10.70, 0.64, 2.02],
  [11.7,  11.09, 1.50, 10.86, 0.96, 1.98],
  [11.9,  11.00, 1.60, 10.96, 1.38, 1.92],
];
const CREST = 0.45;      // [R] the rail's crest, from the crease (0) to the outer edge (1)
const SINK = 0.16;       // [E] the face rounds down this far into the crease beside the rail
const DARK = 0.08;       // [R] the shade in the crease between rail and face, black on every picture
const SAG = 0.20;        // [R] at 3 and 9 o'clock the crease under the rail runs this much lower than size.railUnder
const END = { out: 0.10, high: 1.62, low: 0.72, r: 0.035 };   // [R] the body's end under its roll: a flat wall that stands out this far, down to a step, and a second one
const FOOT = { y: 11.76, up: 0.5 };   // [R] the lug's flat underside begins here with a sharp step; before it the steel lies this much higher
const BAR_R = 0.65;      // [E] the bar that holds the strap
// NOT IN DIMS. The stub over the strap's end [R] front pictures and camera solve: its flat middle's half width, how far the facet beside
// it falls, how its middle comes up out of the body's roll and then leans, its back's height and how far out the back reaches
const STUB = { flat: 0.78, fall: 0.46, z0: 4.32, lean: 0.16, rise: 0.56, run: 0.42, start: 10.8, back: 1.25, backY: 12.93, arc: 0.49, root: 10.55 };

// NOT IN DIMS. The crown [R] front picture 040244 and back-5: the ribs all round, how deep they are, where they end, the
// domed disc and how far it swells (parts of the radius or the length); the H: half length and half width, stroke, serif, slab, bar
const CROWN = { count: 36, depth: 0.1, ribs: 0.61, disc: 0.68, dome: 0.25, h: [0.40, 0.37, 0.15, 0.27, 0.10, 0.12] };

const SMALL = curve([[0, 6.75], [2.6, 6.72], [6.7, 6.3], [10, 5.75], [13, 4.75], [15.3, 3.0], [16.3, 1.6], [16.9, 0.4]]);      // [R] railTop of the Small, whose lug the table is

export default (size) => {
  const { D, strap } = size, k = D.half / 11.5, kz = D.railTop[0][1] / 6.75, last = D.lug[D.lug.length - 1];
  const own = (name, value) => size.own('case', name, value);
  // a place on the Small's lug, carried over to this size: x between the gap and the rail's edge, y between the body's end and the tip
  const X = (x) => D.gapX + (x - 7.24) * (D.half - D.gapX) / 4.26, Y = (y) => (y <= 11.29 ? y * D.bodyY / 11.29 : D.bodyY + (y - 11.29) * (last[1] - D.bodyY) / 5.26);
  // the rail's crest over a lug: this size's own rail, and over it what the Small's lug stands over the Small's rail; at the tip the table's own height
  const crest = (y, top) => mix(size.railTop(Y(y)) + (top - SMALL(y)) * kz, top * kz, ease(13, 16.4, y));
  const low = (y) => size.railUnder(y) - SAG * kz * (1 - ease(0, 7 * k, Math.abs(y)));

  /** The sections of a rail with its lugs, as a function of the place t: 0 the middle of the case, the last row the tip. */
  function railRows() {
    const lug = own('LUG', LUG.map(([y, xc, dc, xe, ze, xw, zw, xf, zf, xg, zg, xu, zu, zo, top]) => [Y(y), X(xc), dc * kz, X(xe), ze * kz, X(xw), zw * kz, X(xf), zf * kz, X(xg), zg * kz, X(xu), zu * kz, zo * kz, top === null ? size.railTop(Y(y)) : crest(y, top)]));
    // between the bodies' ends only the tube is seen; the rest lies inside the body, clear of the room for the dial
    const inX = Math.max(D.openHalfX + 0.35, D.creaseX - 0.7), first = lug[0], ys = [0, 0.2, 0.4, 0.6, 0.76, 0.88].map((f) => f * first[0]);
    const middle = ys.map((y) => { const top = size.railTop(y), u = low(y); return [y, X(9.72), top - size.faceZ(y) + SINK * kz, inX, size.faceZ(y) - 1.1, inX - 0.05, 0.6 * u + 0.4 * top, inX + 0.1, u + 0.12, X(10.4), u - 0.02, X(10.55), u - 0.12, 0.47 * u + 0.53 * top, top]; });
    return [...middle, ...lug];
  }
  const mid = (p, q) => [mix(p[0], q[0], 0.6), mix(p[1], q[1], 0.6)];
  /** A closed section as a flat end that looks towards 12. */
  function lid(y, pts) {
    const c = [0, 1].map((q) => pts.reduce((a, p) => a + p[q], 0) / pts.length), list = [];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (const v of [c, q, p]) list.push([[v[0], y, v[1]], [0, 1, 0], 1]); });
    return fromCorners(list);
  }
  const at = (list) => list[list.length - 1];
  function buildRail() {
    const table = railRows(), read = rows(table), n = table.length - 1, ts = [];
    for (let i = 0; i < n; i++) { const m = i < 6 ? 4 : 6; for (let q = 0; q < m; q++) ts.push(i + q / m); }
    ts.push(n);
    // the step at the root of the lug's flat underside, with rows of its own so that it stays sharp
    const F = own('FOOT', { y: Y(FOOT.y), up: FOOT.up * kz }), tOf = (y) => { let a = 6, b = n; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (read(m)[0] < y) a = m; else b = m; } return a; };
    for (const d of [-0.12, -0.10, -0.085, -0.05, -0.015, 0, 0.02]) ts.push(tOf(F.y + d * k));
    ts.sort((a, b) => a - b);
    const sec = { wall: [], flat: [], edge: [], tube: [] }, dark = [], ys = [];
    for (const t of ts) {
      const [y, xc, dc, xe, ze, xw, zw, xf, zf0, xg, zg0, xu, zu, zo, top] = read(t), up = F.up * (1 - ease(F.y - 0.1 * k, F.y, y)), zf = zf0 + up, zg = Math.min(zg0 + up, Math.max(zg0, zu)), xo = Math.max(size.railX(y), xu), zc = top - dc;
      const xt = mix(xc, xo, CREST);
      // the lug's upper face: level at the crease, falling towards the gap, then over a fine edge into the upright wall
      const wide = Math.max(0.01, xc - xe), over = Math.min(0.35 * k, wide), face = [], r = Math.min(0.09 * k, 0.4 * wide, 0.2 * (ze - zw));
      const near = Math.min(0.17 * k, 0.3 * wide);
      const lip = Math.min(0.6 * SINK * kz, 0.2 * wide), fall = (x) => zc + lip * ease(0, near, xc - x) - (zc + lip - ze) * (Math.max(0, xc - x) / wide) ** 1.15, slope = 1.15 * (zc + lip - ze) / wide, sl = Math.hypot(1, slope), wl = Math.hypot(xe - xw, ze - zw);
      const a = [xe + r / sl, ze + r * slope / sl], b = [xe - r * (xe - xw) / wl, ze - r * (ze - zw) / wl];
      for (let i = 0; i <= 14; i++) { const x = i < 8 ? xc - [-over / near, 0, 0.25, 0.45, 0.62, 0.8, 1, 1.4][i] * near : mix(xc - 1.4 * near, a[0], (i - 7) / 7); face.push([x, i === 14 ? a[1] : Math.max(fall(x), a[1])]); }
      sec.wall.push([...face, ...bend(a, mid(a, [xe, ze]), mid(b, [xe, ze]), b, 5), ...bend(b, [mix(b[0], xw, 0.4), mix(b[1], zw, 0.4)], [xw, mix(zw, ze, 0.3)], [xw, zw], 6), ...bend([xw, zw], [xw, mix(zw, zf, 0.7)], [mix(xf, xw, 0.55), zf], [xf, zf], 9)]);
      sec.flat.push([[xf, zf], ...line([xf, zf], [xg, zg], 2)]);
      sec.edge.push([[xg, zg], ...line([xg, zg], [xu, zu], 1)]);
      // the tube: out and up from its lower edge, over the crest, and down behind the crease
      const drop = dc + Math.min(0.32 * kz, 0.9 * dc), deep = Math.max(dc * 1.02, drop), back = xt - (xt - xc) / Math.sqrt(Math.max(0.05, 1 - (1 - dc / deep) ** 2));
      sec.tube.push([[xu, zu], ...quarter([xu, zu], [xo, zo], 'x', 14, 2), ...quarter([xo, zo], [xt, top], 'z', 16), ...quarter([xt, top], [back, top - deep], 'x', 14, 2)]);
      dark.push([xc, xt, zc]); ys.push(y);
    }
    // the shade in the crease: the tube's inner side mirrors the steel close to it, not the room
    const crease = (i, j, x) => { const [xc, xt] = dark[i]; return j < 31 ? 1 : mix(DARK, 1, ease(xc + 0.12 * k, xc + 0.12 * k + 0.4 * (xt - xc), x)); };
    const under = (i, j) => (j > 14 ? 1 : mix(mix(0.03, 1, ease(3, 9, j)), 1, ease(D.bodyY - 1.1 * k, D.bodyY - 0.1 * k, ys[i])));
    const half = [
      loft(ys, sec.wall, (i, j, x) => (j <= 14 ? mix(DARK, 1, ease(0.03 * k, 0.17 * k, dark[i][0] - x)) : j <= 19 ? mix(1, 0.45, ease(15, 19, j)) : 0.45)),
      loft(ys, sec.flat), loft(ys, sec.edge, (i) => mix(0.05, 1, ease(D.bodyY - 0.6 * k, D.bodyY + 0.5 * k, ys[i]))), loft(ys, sec.tube, (i, j, x) => Math.min(crease(i, j, x), under(i, j))),
    ];
    // the nose: its last section is closed flat
    half.push(lid(ys[ys.length - 1], [...at(sec.wall), ...at(sec.flat).slice(1), ...at(sec.edge).slice(1), ...at(sec.tube).slice(1)]));
    return both(half);
  }
  /** Four copies of what is given for the corner at 1 o'clock, or two when it lies on the 3 o'clock side as a whole. */
  const both = (list) => { const up = [...list, ...list.map((g) => mirrored(g, 1))]; return merge([...up, ...up.map((g) => mirrored(g, 0))]); };

  function buildFlank() {
    // a deep case's back plate stands higher than the window in it, and the flank with it
    const lift = D.plateZ || 0, up = (z) => lift + z * (kz - lift / 6.75);
    const table = own('FLANK', FLANK.map(([y, xq, zq, xl, zl, zs]) => [y <= 11.29 ? Y(y) : D.bodyY + (y - 11.29) * k, xq * k, up(zq), xl * k, up(zl), up(zs)]));
    const read = rows(table), n = table.length - 1, ys = [], sec = [], r = 0.1 * k;
    const add = ([y, xq, zq, xl, zl, zs]) => {
      const p = [[xl - 0.5 * k, zl + 0.02], [xl - r, zl]], xs = xq - 0.07 * k, u = Math.min(r, 0.4 * (zs - zq));
      p.push(...bend([xl - r, zl], [xl - r * 0.3, zl], [xl + r * 0.35, zl + r * 0.5], [xl + r * 0.8, zl + r * 1.3], 4));
      const a = p[p.length - 1];
      p.push(...bend(a, [a[0] + (xq - a[0]) * 0.45, mix(a[1], zq, 0.38)], [xq, mix(a[1], zq, 0.62)], [xq, zq], 10));
      p.push(...bend([xq, zq], [xq, mix(zq, zs, 0.35)], [xs + 0.02 * k, mix(zq, zs, 0.7)], [xs, zs - u], 6));
      p.push(...bend([xs, zs - u], [xs - u * 0.15, zs - u * 0.3], [xs - u * 0.6, zs], [xs - u * 1.4, zs + u * 0.08], 5), ...line([xs - u * 1.4, zs + u * 0.08], [Math.min(xs - 0.75 * k, X(9.7)), zs + 0.12 * kz], 2));
      ys.push(y); sec.push(p);
    };
    for (let i = 0; i < n; i++) for (let q = 0; q < 5; q++) add(read(i + q / 5));
    add(read(n));
    const g = loft(ys, sec, (i, j) => { const last = sec[i].length - 1; return j <= 1 ? 0.12 : last - j <= 1 ? 0.02 : mix(0.02, 1, ease(1, 5, last - j)); });
    // its hidden inner side, so that it is closed
    const inside = loft(ys, sec.map((s) => { const a = s[s.length - 1], b = s[0]; return [a, [Math.min(a[0], b[0]), a[1]], b]; }), () => 0.12);
    return both([g, inside, lid(ys[ys.length - 1], sec[sec.length - 1])]);
  }

  /** One stub over the strap's end, at 12 o'clock, and the other: flat middle, a facet on each side, the end an arc that leans in. */
  function buildStubs() {
    const S = own('STUB', { flat: STUB.flat * k, fall: STUB.fall * kz, z0: STUB.z0 * kz, lean: STUB.lean * kz / k, rise: STUB.rise * kz, run: STUB.run * k, start: Y(STUB.start), back: STUB.back * kz, backY: Y(STUB.backY), arc: STUB.arc * k, root: Y(STUB.root) });
    const hw = D.stubHalf, y1 = D.stubY, r = 0.07 * k, list = [];
    // its top comes up out of the body's roll and falls a little towards the end
    // (it must leave the roll once and for good: a dip there flares its foot)
    const top = (y) => {
      const d = y - S.start, f = size.faceZ(Math.min(y, D.bodyY)), h = S.z0 - S.lean * d + S.rise * Math.exp(-d / S.run);
      return d < 0 ? Math.min(h, f - 0.02) : clamp(h, f + 0.25 * Math.min(d, 0.4 * k), f + 1.6 * d + 8 * d * d / k);
    }, z1 = top(y1);
    const end = (x, z) => y1 - S.arc * (x / hw) ** 2 - (y1 - S.backY) * clamp((z1 - z) / (z1 - S.back)) * (1 - S.arc * (x / hw) ** 2 / (y1 - S.backY));
    // the section at y, anticlockwise with x right and z up: middle, facets, sides, back
    const loop = (y) => { const h = top(y), low = S.back, P = softPoly([[S.flat, h], [-S.flat, h], [-hw, h - S.fall], [-hw, low], [hw, low], [hw, h - S.fall]], [0.5 * k, 0.5 * k, 0.2 * k, r, r, 0.2 * k], 4); const p = P[6], q = P[7]; P.splice(7, 0, ...[1, 2, 3, 4, 5, 6, 7].map((i) => [mix(p[0], q[0], i / 8), mix(p[1], q[1], i / 8)])); return P; };
    const steps = [0, 0.05, 0.08, 0.11, 0.14, 0.17, 0.2, 0.24, 0.28, 0.34, 0.42, 0.55, 0.7, 0.85, 1], round = 4, rings = [];
    for (const t of steps) rings.push([t, 0]);
    for (let i = 1; i <= round; i++) rings.push([1, i / round]);
    const m = loop(y1).length, at = (i, j, o) => {
      const [t, q] = rings[i], a = q * Math.PI / 2, L = loop(y1 - 0.3 * k)[j], e = end(L[0], L[1]) - r, y = mix(S.root, e, t), P = loop(Math.min(y, y1))[j];
      const cx = 0, cz = (S.back + z1) / 2, d = r * (1 - Math.cos(a)), l = Math.hypot(P[0] - cx, P[1] - cz) || 1;
      o[0] = P[0] - (P[0] - cx) / l * d; o[2] = P[1] - (P[1] - cz) / l * d; o[1] = y + r * Math.sin(a);
    };
    const uv = (i, j, o) => { o[0] = rings[i][0] / BRUSH_TILE; o[1] = j / m / BRUSH_TILE; }, edge = new Set([1, 2, 3, 4, 5, 15, 16, 17, 18, 19, 22, 23, 24, 25, 26, 43, 44, 45, 46, 47]), one = (i, j, o) => { o[0] = o[1] = o[2] = edge.has(j % m) ? 0.15 : 1; }, plain = (i, j, o) => { o[0] = o[1] = o[2] = 1; };
    list.push(gridGeo(rings.length, m, at, uv, { closedJ: true, color: one }));
    const rim = Array.from({ length: m }, (_, j) => { const o = []; at(rings.length - 1, j, o); return o; }), cz = (S.back + z1) / 2;
    list.push(gridGeo(5, m, (i, j, o) => { const s = 1 - i / 4, p = rim[j], x = p[0] * s, z = cz + (p[2] - cz) * s; o[0] = x; o[2] = z; o[1] = i ? end(x, z) : p[1]; }, uv, { closedJ: true, color: plain }));
    const g = merge(list);
    return merge([g, mirrored(g, 1)]);
  }
  /** The two bars between the lugs. */
  function buildBars() {
    const r = own('BAR_R', BAR_R * k), hx = D.gapX + 0.45 * k, g = lathe([[[0, -hx], [r - 0.08, -hx]], [[r, -hx + 0.08], [r, 0], [r, hx - 0.08]], [[r - 0.08, hx], [0, hx]]], { segs: 32 });
    g.rotateY(Math.PI / 2); g.translate(0, strap.barY, strap.barZ);
    return shaded(merge([g, mirrored(g, 1)]), 0.8);
  }

  /** The body: its face with the opening, the rolled ends down to the back plate, the wall of the opening. */
  function buildBody() {
    const hx = D.plateHalfX > X(9.9) ? Math.min(D.plateHalfX, X(10.34)) - 0.08 * k : X(10.0), h1 = X(9.5), h0 = D.openHalfX + 0.1 * k, foot = D.plateThick - 0.22, y1 = Math.min(D.faceEndY - 0.1, D.openHalfY + 0.42), out = [];
    const slope = (y) => (size.faceZ(y + 1e-3) - size.faceZ(y - 1e-3)) / 2e-3;
    // --- the two ends: one profile in (y, z), drawn across the body
    const prof = [], zEnd = size.faceZ(D.bodyY);
    for (let i = 0; i <= 26; i++) { const y = D.bodyY - (D.bodyY - y1) * Math.cos(Math.PI / 2 * i / 26); prof.push([y, size.faceZ(y)]); }
    // under the roll two flat steps with sharp lines, each edge a small round
    const W = own('END', { out: END.out * k, high: END.high * kz, low: END.low * kz, r: END.r * k }), yo = D.bodyY + W.out, roll = prof.length, yp = Math.min(D.plateHalfY, D.bodyY - 0.24) - 0.25;
    const steps = softPoly([[D.bodyY, zEnd], [D.bodyY, zEnd - 0.15 * kz], [yo, zEnd - 0.3 * kz], [yo, W.high], [D.bodyY, W.high], [D.bodyY, W.low], [yp, W.low], [yp, foot], [0, foot], [0, zEnd]], W.r, 3);
    prof.push(...steps.slice(6, 42), [yp, W.low], [yp, foot]);
    const cut = roundRect(D.openHalfX, D.openHalfY, D.openR, 32, 8), groove = own('GROOVE', D.grooveOut), n = cut.pts.length;
    const side = [0, 0.1, 0.2, 0.32, 0.44, 0.56, 0.7, 1].map((t) => mix(h1, hx, t)), xsBand = [...side.slice(1).map((x) => -x).reverse(), ...side.slice(1)];
    const sink = (x) => -SINK * kz * (0.3 * clamp((Math.abs(x) - h0) / (X(9.74) - h0)) ** 2 + 0.7 * ease(h1, X(9.74), Math.abs(x)) ** 1.2), beside = (x) => mix(1, DARK, ease(X(9.52), X(9.68), Math.abs(x)));
    const endBand = (xs) => gridGeo(prof.length, xs.length, (i, j, o) => { o[0] = xs[j]; o[1] = prof[i][0]; o[2] = prof[i][1] + (i < roll ? sink(xs[j]) : 0); }, (i, j, o) => { o[0] = prof[i][0] / BRUSH_TILE; o[1] = xs[j] / BRUSH_TILE; },
      { flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = i < roll ? beside(xs[j]) : i > prof.length - 4 ? 0.12 : 1; } });
    // --- the face round the opening: rings from the opening's edge over the groove to a rectangle
    const outer = cut.pts.map(([x, y]) => { const s = Math.max(Math.abs(x) / h1, Math.abs(y) / y1); return [x / s, y / s]; });
    // the rectangle's corners belong to the ring
    for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { let b = 0, d = 1e9; outer.forEach(([x, y], i) => { const q = Math.hypot(x - sx * h1, y - sy * y1); if (q < d) { d = q; b = i; } }); outer[b] = [sx * h1, sy * y1]; }
    const e = 0.06 * k, w = 0.045 * k, ring = [[0, -0.05 * k - 0.02], [0.02 * k, -0.02 * k], [e, 0], [groove - w, 0], [groove - w * 0.5, -w * 0.9], [groove, -w * 1.25], [groove + w * 0.5, -w * 0.9], [groove + w, 0]];
    const rings = ring.map(([d, dz]) => cut.pts.map(([x, y], j) => { const [nx, ny] = cut.nor[j], px = x + nx * d, py = y + ny * d; return [px, py, size.faceZ(py) + dz]; }));
    const inner = rings[rings.length - 1];
    for (const s of [0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1]) rings.push(inner.map(([x, y], j) => { const px = mix(x, outer[j][0], s), py = mix(y, outer[j][1], s); return [px, py, size.faceZ(py) + sink(px)]; }));
    const lip = (a, b) => gridGeo(b - a + 1, n, (i, j, o) => { [o[0], o[1], o[2]] = rings[a + i][j]; }, (i, j, o) => { const p = rings[a + i][j % n]; o[0] = p[1] / BRUSH_TILE; o[1] = p[0] / BRUSH_TILE; },
      { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = a + i >= 4 && a + i <= 6 ? 0.25 : 1; } });
    // one true normal for the face wherever two of its pieces meet, or the mirror shows the seam
    const flat = (g) => {
      const p = g.attributes.position, m = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (Math.abs(y) > D.faceEndY || p.getZ(i) < D.dialZ) continue; const a = (sink(x + 1e-3) - sink(x - 1e-3)) / 2e-3, b = slope(y), l = Math.hypot(1, a, b); m.setXYZ(i, -a / l, -b / l, 1 / l); }
      return g;
    };
    out.push(lip(0, 2), flat(lip(2, 3)), lip(3, 7), flat(lip(7, rings.length - 1)));
    // the bands beside and beyond the rings take their points from the outermost ring, so that no hairline opens between them
    const yStrip = [];
    for (const [x, y] of outer) { if (Math.abs(x - h1) < 1e-9) yStrip.push(y); if (Math.abs(y - y1) < 1e-9) xsBand.push(x); }
    for (const a of [yStrip, xsBand]) a.sort((p, q) => p - q);
    const strip = gridGeo(yStrip.length, side.length, (i, j, o) => { const y = yStrip[i]; o[0] = side[j]; o[1] = y; o[2] = size.faceZ(y) + sink(side[j]); }, (i, j, o) => { o[0] = yStrip[i] / BRUSH_TILE; o[1] = side[j] / BRUSH_TILE; },
      { flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = beside(side[j]); } });
    flat(strip);
    out.push(strip, mirrored(strip, 0));
    const band = flat(endBand(xsBand));
    out.push(band, mirrored(band, 1));
    // --- the wall of the opening, down to under the dial
    const floor = D.dialZ - 0.3, top = (j) => rings[0][j][2];
    out.push(gridGeo(3, n, (i, j, o) => { const p = cut.pts[j]; o[0] = p[0]; o[1] = p[1]; o[2] = mix(top(j), floor - 0.05, i / 2); }, (i, j, o) => { const p = cut.pts[j % n]; o[0] = p[1] / BRUSH_TILE; o[1] = p[0] / BRUSH_TILE; },
      { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = mix(0.8, 0.35, i / 2); } }));
    // --- the sides, which the rails and the flank cover, and the underside inside the back plate
    const yb = prof.map((p) => p[0]), corners = [];
    const quad = (a, b, c, d, m, s) => { for (const v of [a, b, c, a, c, d]) corners.push([v, m, s]); };
    for (const s of [1, -1]) for (const t of [1, -1]) for (let i = 0; i < prof.length - 1; i++) {
      const dip = (n) => (n < roll ? sink(hx) : 0), ya = prof[i][0], yc = prof[i + 1][0], za = prof[i][1] + dip(i), zc = prof[i + 1][1] + dip(i + 1), x = s * hx;
      const q = [[x, 0, i ? za : size.faceZ(0) + dip(0)], [x, 0, zc], [x, t * yc, zc], [x, t * ya, za]];
      if (s * t > 0) quad(q[0], q[1], q[2], q[3], [s, 0, 0], 0.12); else quad(q[0], q[3], q[2], q[1], [s, 0, 0], 0.12);
    }
    const hy = yb[yb.length - 1], eye = D.plateZ ? own('EYE', 12.8) : 0;      // [E] open where a window in the back shows the movement
    if (!eye) {
      // dark over the plate; what lies outside the plate's edge is seen from behind, polished like the rest
      const px = Math.min(hx, D.plateHalfX - 0.04), py = Math.min(hy, D.plateHalfY - 0.04), flat = (x0, y0, x1, y1, shade) => { if (x1 - x0 > 1e-6 && y1 - y0 > 1e-6) quad([x0, y0, foot], [x0, y1, foot], [x1, y1, foot], [x1, y0, foot], [0, 0, -1], shade); };
      flat(-px, -py, px, py, 0.12); flat(-hx, -hy, -px, hy, 0.85); flat(px, -hy, hx, hy, 0.85); flat(-px, py, px, hy, 0.85); flat(-px, -hy, px, -py, 0.85);
    }
    else {
      const m = 96, on = (i) => { const a = 2 * Math.PI * (i + 0.5) / m; return [Math.cos(a), Math.sin(a)]; }, far = ([x, y]) => { const s = Math.max(Math.abs(x) / hx, Math.abs(y) / hy); return [x / s, y / s, foot]; };
      const near = ([x, y]) => [eye * x, eye * y, foot], corner = (a, b) => [a, b].every((p) => Math.abs(Math.abs(p[0]) - hx) < 1e-9) || [a, b].every((p) => Math.abs(Math.abs(p[1]) - hy) < 1e-9);
      for (let i = 0; i < m; i++) {
        const p = on(i), q = on((i + 1) % m), a = far(p), b = far(q);
        quad(near(p), near(q), b, a, [0, 0, -1], 0.12);
        if (!corner(a, b)) for (const v of [a, b, [Math.sign(a[0] + b[0]) * hx, Math.sign(a[1] + b[1]) * hy, foot]]) corners.push([v, [0, 0, -1], 0.12]);
      }
    }
    // --- the floor under the dial
    const fx = D.openHalfX + 0.1, fy = D.openHalfY + 0.1;
    quad([-fx, -fy, floor], [fx, -fy, floor], [fx, fy, floor], [-fx, fy, floor], [0, 0, 1], 0.3);
    out.push(fromCorners(corners));
    return merge(out);
  }

  return {
    buildCase({ metals, model }) {
      const steel = metals.of(model);
      const group = new THREE.Group(); group.name = 'case';
      const add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
      add('rails', buildRail(), steel.polishAO);
      add('flank', buildFlank(), steel.polishAO);
      add('body', buildBody(), steel.polishAO);
      add('stubs', buildStubs(), steel.polishAO);
      add('bars', buildBars(), steel.polishAO);
      return { group };
    },
    buildCrown({ metals, model }) {
      const group = new THREE.Group(); group.name = 'crown';
      const R = own('CROWN_R', D.crownR), L = D.crownX1 - D.crownX0, disc = CROWN.disc * R, sag = CROWN.dome * L, ball = (disc * disc + sag * sag) / (2 * sag);
      const dome = (r) => L - 0.03 * k - ball + Math.sqrt(Math.max(0, ball * ball - r * r)), s0 = CROWN.ribs * L, s1 = dome(disc), deep = CROWN.depth * R;
      const seat = D.crownIn - D.crownX0;      // it runs in under the rail as far as the flank, as on back-5 [R]: z where it begins
      // ribs: round backs, sharp valleys, running out on the smooth shoulder
      const rib = (r, z, phi) => { const f = ease(seat, seat + 0.10 * L, z) * (1 - ease(s0 - 0.07 * L, s0 + 0.03 * L, z)); return [r - deep * f * (1 - Math.abs(Math.cos(CROWN.count / 2 * phi))) ** 1.3, z]; };
      const inShade = (r, z, phi) => mix(1, 0.15, ease(0.4, 1, 1 - Math.abs(Math.cos(CROWN.count / 2 * phi))) * (z > seat + 0.05 * L && z < s0 ? 1 : 0));
      const shoulder = bend([R, s0], [R, s0 + 0.09 * L], [disc + 0.16 * R, s1 - 0.015 * L], [disc + 0.05 * R, s1], 10), g = 0.03 * R;
      const parts = [
        lathe([[[0, seat + 0.02], [R * 0.86, seat], [R * 0.90, seat]]], { segs: 72, shade: () => 0.3 }),
        lathe([[[R * 0.90, seat], [R * 0.96, seat + 0.02 * L], [R, seat + 0.07 * L], [R, seat + 0.12 * L], ...line([R, seat + 0.12 * L], [R, s0 - 0.08 * L], 3), ...line([R, s0 - 0.08 * L], [R, s0], 6), ...shoulder]], { segs: CROWN.count * 12, mod: rib, shade: inShade }),
        lathe([[[disc + 0.05 * R, s1], [disc + 0.05 * R - g * 0.4, s1 - g], [disc, s1 - g], [disc - 0.2 * g, dome(disc - 0.2 * g)]]], { segs: 96, shade: () => 0.12 }),
        lathe([Array.from({ length: 15 }, (_, i) => { const r = (disc - 0.2 * g) * (1 - i / 14); return [r, dome(r)]; })], { segs: 96 }),
        // the tube it screws down on
        lathe([[[0.62 * R, -1.9 * k], [0.62 * R, seat + 0.05]]], { segs: 48, shade: () => 0.2 }),      // its end lies well inside, or it shows from below
      ];
      // the raised H on the dome, its two stems along the watch: strips that follow the dome, each with rounded edges
      const letter = [], up = 0.05 * k, e = 0.045 * k, H = CROWN.h.map((v) => v * R);
      const strip = (x0, x1, y0, y1) => {
        const cut = (a, b) => { const n = Math.max(2, Math.ceil((b - a) / (0.09 * k))); return [a, a + e * 0.35, a + e * 0.7, a + e, ...line([a + e, 0], [b - e, 0], n).map((p) => p[0]), b - e * 0.7, b - e * 0.35, b]; };
        const xs = cut(x0, x1), ys = cut(y0, y1), rise = (v, a, b) => Math.sin(Math.PI / 2 * clamp(Math.min(v - a, b - v) / e));
        letter.push(gridGeo(xs.length, ys.length, (i, j, o) => { o[0] = xs[i]; o[1] = ys[j]; o[2] = dome(Math.hypot(xs[i], ys[j])) - 0.02 + (up + 0.02) * Math.min(rise(xs[i], x0, x1), rise(ys[j], y0, y1)); },
          (i, j, o) => { o[0] = xs[i] / BRUSH_TILE; o[1] = ys[j] / BRUSH_TILE; }, { color: (i, j, o) => { o[0] = o[1] = o[2] = 1; } }));
      };
      const [half, wide, stem, serif, slab, bar] = H;      // half length of a stem, half width, stroke, serif's length and height, crossbar
      for (const s of [-1, 1]) {
        const c = s * (wide - serif / 2);
        strip(c - stem / 2, c + stem / 2, -half, half);
        for (const t of [-1, 1]) strip(c - serif / 2, c + serif / 2, Math.min(t * half, t * (half - slab)), Math.max(t * half, t * (half - slab)));
      }
      strip(-(wide - serif / 2), wide - serif / 2, -bar / 2, bar / 2);
      const all = merge([...parts.map((p) => (p.attributes.color ? p : shaded(p))), ...letter]);
      // local z runs out along +x, and the letter's x along -z of the watch
      all.rotateY(Math.PI / 2); all.translate(D.crownX0, 0, D.crownZ);
      const mesh = new THREE.Mesh(all, metals.trim(model).polishAO); mesh.name = 'crown'; group.add(mesh);
      return { group };
    },
  };
};

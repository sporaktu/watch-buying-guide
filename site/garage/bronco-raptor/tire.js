// The tire: BFGoodrich All-Terrain T/A KO2, 37x12.50R17LT. The tread is read off the maker's picture of the pattern square on, its size across and round
// off Ford's own photographs of the truck; the lettering is drawn letter by letter from Ford's close-up of the sidewall.
// The pattern looks the same turned half round, so one half of a repeat is written down and the other is that half turned.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { plate, merge, geometry } from '../shapes.js';
import { panel, knots } from '../panel.js';
import { strokes } from '../letters.js';
import { facing } from '../bag.js';
import { tilts } from '../grain.js';
import * as D from './dims.js';
import { detail, fewer, wider } from '../detail.js';

const R = D.TIRE.r, ROUNDS = 26, P = 112, ACROSS = 512, SX = 0.176, SY = P / 750, DEEP = 12;   // 15/32 in. of tread
// the repeats are not all of one length, which is what keeps a real tire quiet
const LENGTHS = [1.09, 0.95, 1.02, 0.90, 1.09, 1.02, 0.90, 0.95, 1.09, 0.95, 1.02, 1.09, 0.90, 1.02, 0.95, 1.09, 0.90, 1.02, 1.09, 0.95, 0.90, 1.02, 1.09, 0.95, 1.02, 1.03], SUM = LENGTHS.reduce((a, b) => a + b), START = [0]; for (const l of LENGTHS) START.push(START[START.length - 1] + l / SUM);
const angle = (s) => { const q = s / P, k = Math.floor(q), f = q - k, m = ((k % ROUNDS) + ROUNDS) % ROUNDS, turns = Math.floor(k / ROUNDS); return 2 * Math.PI * (turns + START[m] + f * (START[m + 1] - START[m])); };

/** A cross-section from the middle of the tread out and down the side: place and outward direction at a way t along it. */
function section(points) {
  const L = roundPoly([...points, [points[points.length - 1][0] - 90, points[points.length - 1][1]], [0, points[points.length - 1][1]]], 0, 6).filter(p => p[1] >= points[points.length - 1][1] - 0.01).slice(0, -2), len = [0]; for (let i = 1; i < L.length; i++) len.push(len[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const end = len[len.length - 1], at = (t) => { let i = 0; while (i < L.length - 2 && len[i + 1] < t) i++; const f = (t - len[i]) / (len[i + 1] - len[i]); return [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]; };
  return { end, len, knots: len, at(t) { const m = t < 0 ? -1 : 1, a = Math.min(end, Math.abs(t)), p = at(a), q = at(Math.max(0, a - 0.5)), w = at(Math.min(end, a + 0.5)), dz = w[0] - q[0], dr = w[1] - q[1], l = Math.hypot(dz, dr) || 1; return { z: m * p[0], r: p[1], nz: -dr / l * m, nr: dz / l }; }, down(r) { let a = 0, b = end; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (at(m)[1] > r) a = m; else b = m; } return a; } };
}
const CREASE = [129.5, 122.3];
const TOP = [   // the two kinds of shoulder lug: a plain one that turns straight down the side, and one with a step cut into its corner
  section([[0, R], [60, R - 0.6], [100, R - 2], [CREASE[0], R - 4.4, 2.2], [143, 434, 8], [151.5, 414, 12], [156.8, 396, 14], [159.5, 378, 0], [160, 371, 0]]),
  section([[0, R], [60, R - 0.6], [100, R - 2], [CREASE[1], R - 3.8, 1.4], [127.5, 452.5, 5], [138.5, 448.5, 1.6], [146.5, 431, 2.5], [152.5, 412, 12], [157, 396, 12], [159.5, 378, 0], [160, 371, 0]]),
];
const BED = section([[0, R - DEEP], [60, R - DEEP - 0.6], [100, R - DEEP - 2], [121, R - DEEP - 5, 14], [135, 437, 16], [143, 421, 16], [148.6, 404, 16], [152.6, 388, 14], [155.4, 374, 10], [156.6, 366, 4]]);
/** A part made flat (x along the tire, y across it, z up from the surface), laid on; what lies deep is dark. */
function lay(g, top, s0, turn = 0, dark = 0.34) {
  const p = g.attributes.position, n = g.attributes.normal, N = p.count, uv = new Float32Array(N * 2), col = new Float32Array(N * 3), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    let s = p.getX(i), t = p.getY(i), a = n.getX(i), b = n.getY(i); const h = p.getZ(i), c = n.getZ(i); if (turn) { s = turn - s; t = -t; a = -a; b = -b; }
    const q = top.at(t), w = angle(s + s0), cw = Math.cos(w), sw = Math.sin(w), r = q.r + q.nr * h; pos.set([r * cw, r * sw, q.z + q.nz * h], i * 3);
    const rr = -q.nz * b + q.nr * c, zz = q.nr * b + q.nz * c, l = Math.hypot(rr, a, zz) || 1; nor.set([(rr * cw - a * sw) / l, (rr * sw + a * cw) / l, zz / l], i * 3); uv.set([s / P, 0.5 + t / ACROSS], i * 2);
    const k = h > -2 ? 1 : dark; col.set([k, k, k], i * 3);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setIndex(g.index ? Array.from(g.index.array) : Array.from({ length: N }, (_, i) => i)); return o;
}
// ---- the pattern, as places in the picture: [along the picture's width, down it]; the tread's middle is at 937
const px = (L) => L.map(([x, y]) => [y * SY, (x - 937) * SX, 0]).reverse(), TURN = 1323 * SY;
const HOOK = px([[750, 530], [885, 558], [912, 590], [912, 650], [893, 662], [820, 660], [768, 648], [722, 665], [712, 715], [694, 748], [640, 768], [645, 793], [720, 795], [735, 830], [722, 898], [625, 942], [545, 942], [540, 895], [522, 862], [490, 835], [490, 772], [545, 718], [580, 640], [632, 615], [642, 590]]);
const LONG = px([[775, 878], [832, 915], [858, 910], [905, 935], [908, 1010], [890, 1040], [810, 1062], [745, 1025], [715, 1045], [722, 1068], [745, 1088], [745, 1130], [702, 1225], [688, 1285], [630, 1325], [565, 1320], [497, 1272], [540, 1180], [588, 1055], [690, 940]]);
const MID = px([[770, 705], [893, 715], [905, 757], [975, 785], [1075, 825], [1085, 860], [1118, 935], [1112, 997], [985, 985], [972, 935], [912, 903], [812, 862], [798, 832], [748, 755]]);
const TRI = px([[543, 970], [613, 970], [576, 1032]]), TRI_IN = px([[557, 979], [599, 979], [577, 1015]]);
const BARS = [px([[165, 562], [235, 572], [450, 530], [452, 542], [237, 586], [163, 576]]), px([[150, 905], [240, 928], [328, 917], [330, 929], [240, 942], [146, 919]])];
// down the side: [mm along, radius]; the way along is stretched so that it meets the tread's own edges
const along = (() => { const M = [[80, 985], [118, 1254], [147, 1395], [187, 1612], [199, 1735], [237, 2004]]; return (x) => { let i = 0; while (i < M.length - 2 && x > M[i + 1][0]) i++; return (M[i][1] + (M[i + 1][1] - M[i][1]) * (x - M[i][0]) / (M[i + 1][0] - M[i][0])) * SY; }; })();
const side = (k, L) => L.map(([x, r]) => [along(x), -TOP[k].down(r), 0]);
const LUGS = [
  [0, [...px([[201, 1395], [345, 1325], [447, 1315], [291, 1483], [302, 1492], [470, 1316], [530, 1340], [540, 1375], [524, 1442], [488, 1470], [412, 1448], [395, 1466], [442, 1502], [437, 1588], [424, 1616], [375, 1630], [201, 1612]]).reverse(),
    ...side(0, [[187, 434], [191, 421], [206, 403], [201, 395], [188, 392], [178, 378], [153, 378], [122, 395], [118.4, 396], [118.4, 426], [127, 425], [146, 407], [168, 399.4], [152, 411.5], [133.5, 427], [139, 432]])]],
  [1, [...px([[242, 985], [385, 940], [435, 910], [480, 908], [538, 1040], [528, 1103], [430, 1072], [350, 1093], [297, 1100], [297, 1120], [350, 1121], [430, 1106], [520, 1136], [512, 1165], [460, 1258], [345, 1258], [242, 1254]]).reverse(),
    ...side(1, [[118, 440], [118, 396], [105, 397], [78.5, 431]])]],
];
const SIGN = side(0, [[80, 386], [92, 401.5], [105, 386]]).map(([s, t]) => [s, -BED.down(TOP[0].at(-t).r), 0]);                    // the little triangle with T/A at the foot of each groove
// the thin cuts, and how far they go
const CUTS = [
  ...[[[662, 580], [715, 612], [905, 612]], [[560, 712], [632, 695], [708, 717]], [[495, 808], [560, 812], [640, 785]], [[693, 942], [800, 982], [905, 985]], [[590, 1080], [663, 1092], [725, 1135]], [[540, 1212], [600, 1222], [690, 1223]], [[795, 810], [870, 805], [905, 757]], [[970, 935], [1010, 878], [1075, 870]],
    [[250, 1430], [335, 1387], [430, 1397], [525, 1407]], [[250, 1530], [350, 1547], [437, 1543]], [[303, 1035], [410, 1010], [525, 1007]], [[300, 1190], [410, 1192], [500, 1216]]].map(L => L.map(([x, y]) => [y * SY, (x - 937) * SX])),
  side(0, [[170, 455], [161, 432], [183, 411], [188, 405], [188, 392]]), side(1, [[102, 446], [96, 431], [115, 413], [120, 413], [128, 407], [121, 396]]),
];

/** Letters in outline, in mm: along the tire at a radius of 315, and up from the line they stand on. Read off Ford's close-up, laid out flat. */
const N1 = [[0, 0], [15.7, 26.8], [33.9, 26.8], [31.8, 22.3], [38, 26], [46, 27], [57, 27], [63, 25.5], [65, 22], [62, 14.5], [54, 0], [37, 0], [45.5, 13], [48, 18], [46.5, 20], [40, 20.3], [33, 18.6], [27.5, 14], [18, 0]];
const LETTER = {
  B: [[[0, 0], [18.6, 35.5], [75, 35.5], [79.5, 33], [80.5, 30], [80, 27], [76, 19.5], [70.5, 15.8], [72, 12.5], [69, 6.5], [64, 2], [59, 0]], [[35.5, 29], [55.5, 28.7], [57.3, 26.5], [55.7, 21.9], [53, 20.4], [31.5, 20.5]], [[28.6, 16], [49, 14.8], [51, 12.6], [48.6, 8], [45.6, 6.2], [24, 6.4]]],
  F: [[[0, 0], [19.6, 34.5], [78, 34], [73.8, 26.8], [36, 26.8], [31.8, 18.2], [66, 17.8], [61.6, 9.8], [27.6, 10], [22, 0]]],
  G: [[[2, 0.6], [0, 5.2], [3.6, 14.7], [9.6, 25.1], [18, 32.9], [25, 36], [73.3, 35.2], [78.4, 31.8], [78.8, 24.4], [59.6, 24.4], [56.4, 27.3], [52.6, 29.5], [37, 29.5], [32.6, 27.3], [28.6, 20], [23.6, 9.4], [24.6, 5.8], [40.6, 5.3], [47.6, 8], [50.6, 11.7], [42.3, 11.7], [45.4, 17], [74.6, 16.5], [69.9, 9.4], [62, 2.4], [56, 0], [6.9, 0]]],
  o: [[[1.2, 1], [0, 4.1], [3.8, 12.8], [10.7, 21.4], [19.3, 26], [29.7, 27.8], [53.8, 27.2], [62.4, 24.8], [65.5, 20.5], [62, 11.9], [58, 4.6], [50.3, 0.6], [41.7, 0], [3.8, 0]], [[25.3, 18.8], [31.4, 20.9], [41.7, 20.7], [47.2, 18.4], [46.9, 15.3], [43.8, 8.8], [40, 6], [33, 5], [20.2, 5.3], [17.9, 7.6], [20.2, 13.6]]],
  d: [[[2.1, 0.4], [0, 4.5], [3, 12.5], [10.2, 21.4], [20, 26.4], [30.7, 27.7], [45.9, 26.8], [49.8, 23.8], [54.8, 35.6], [71.3, 35.6], [50.4, 0], [5, 0]], [[25.4, 20.5], [32.5, 21.8], [42.3, 21.4], [44.6, 19.3], [41.4, 12.5], [37, 7.1], [30.7, 4.7], [19.1, 4.8], [17.3, 7.1], [20, 14.3]]],
  r: [[[0, 0], [15.7, 26.8], [33.9, 26.8], [31.8, 22.3], [34.8, 24.5], [41, 26.8], [52.7, 26.8], [57, 23.8], [57, 17.3], [55.7, 14.3], [39.6, 14.3], [39, 17], [34.8, 18.2], [29.5, 16.8], [25.9, 12], [17.9, 0]]],
  i: [[[0, 0], [14.3, 23], [32, 23], [18.2, 0]]], dot: [[[20.9, 28.7], [19.6, 32.3], [23, 35.4], [36, 35.4], [37.3, 32.9], [34.8, 28.7]]],
  c: [[[1.4, 0.7], [0, 4.6], [4.1, 13.6], [10.4, 22.6], [19.3, 26.9], [31.8, 28], [56.8, 27.4], [63, 24.6], [63, 18.9], [61.8, 15.7], [47, 15.7], [45.5, 18.6], [42.5, 21], [31.8, 20.6], [26.4, 18.6], [21.4, 11.8], [19.6, 7.3], [21.4, 5.4], [35.4, 5.4], [41.6, 10.4], [57.7, 10.4], [55, 5.5], [47.9, 0.9], [38.9, 0], [3.6, 0]]],
  h: [[[0, 0], [21, 35.7], [37.5, 35.7], [31.3, 23.2], [38, 26.3], [46, 27.2], [57, 27], [63, 25.5], [65, 22], [62, 14.5], [54, 0], [37, 0], [45.5, 13], [48, 18], [46.5, 20], [40, 20.3], [33, 18.6], [27.5, 14], [17, 0]]], n: [N1],
  A: [[[0, 0], [37.5, 35.5], [66.3, 35.5], [66.9, 0], [47.5, 0], [47.5, 5.4], [21, 5.4], [15.4, 0]], [[29.7, 11.8], [48.9, 11.8], [47.5, 26.6]]],
  l: [[[0, 0], [17.3, 36], [33, 36], [16.4, 0]]], '-': [[[0, 14], [3.6, 23.2], [22, 23.2], [18.6, 14]]],
  T: [[[0, 28.8], [3, 35.7], [53, 35.7], [50, 28.8], [36, 28.8], [21.5, 0], [3, 0], [16.6, 28.8]]],
  e: [[[2, 0.9], [0, 5.6], [3, 14.4], [9.3, 22.8], [18.2, 27.2], [29, 28.2], [46.8, 27.8], [51.8, 24.8], [51.8, 21], [49.5, 14.7], [20, 14.7], [17, 9.4], [17.3, 5.8], [32.5, 6], [37, 8.2], [46.3, 8.4], [43.2, 3.8], [37, 0.8], [29, 0], [4, 0]], [[21.8, 19.4], [26.6, 23.8], [36.6, 24.4], [38.8, 22.4], [37.5, 19.2]]],
  a: [[[1.3, 1.2], [0, 6.4], [3, 15], [8.4, 23.2], [17.3, 27], [33.4, 27.8], [38.2, 25], [39.6, 27.4], [52.5, 27.4], [43.2, 0], [29.6, 0], [26, 1.4], [23, 0], [4.8, 0]], [[18.2, 20.8], [26.3, 22], [33.4, 21.4], [35.2, 18.4], [33.4, 11.6], [28, 6.8], [15.5, 6.4], [13.4, 9.3], [14.6, 15.8]]],
  '/': [[[0, 0], [30.4, 36.5], [46, 36.5], [15.2, 0]]],
  K: [[[0, 0], [8.3, 19], [20.2, 19], [17.3, 12.3], [26, 19], [37, 19], [24, 9.4], [28.3, 0], [16.3, 0], [14, 5.6], [11.5, 0]]],
  O: [[[1.5, 1.3], [0, 4.2], [4.8, 13.8], [10.6, 19], [30.8, 20], [35.6, 17.7], [34.6, 12.9], [28.8, 3.3], [21, 0], [3.8, 0]], [[12.5, 11.9], [17.3, 15.8], [24, 15.8], [26, 12.9], [22, 6.2], [18.3, 3.7], [10.6, 3.7], [9.2, 6.2]]],
  2: [[[0, 0], [2.5, 6.5], [10, 9.8], [22, 12], [24.5, 13.6], [23, 15], [15, 15], [13, 12.6], [4.5, 12.6], [7, 17], [12, 19.8], [30, 19.8], [34.5, 17.5], [34, 13], [29, 9], [18, 7], [13.5, 5], [28.5, 5], [25.8, 0]]],
};
// where the words stand: [angle of the first letter's foot, stretch, the letters with their places]
const WORDS = [
  [228, 0.905, [['B', 0], ['F', 80], ['G', 154.3], ['o', 235.9], ['o', 307.6], ['d', 380.4], ['r', 446.8], ['i', 508.1], ['dot', 508.1], ['c', 545.4], ['h', 611.2]]],
  [65.1, 1.03, [['A', 0], ['l', 74.8], ['l', 106.3], ['-', 141], ['T', 171.3], ['e', 223], ['r', 281], ['r', 335.5], ['a', 391], ['i', 447.9], ['dot', 446], ['n', 478.3]]],
  [-43.4, 1.08, [['T', 0], ['/', 47.7], ['A', 87.3]]],
  [-80.5, 0.86, [['K', 0], ['O', 39.4], ['2', 77.8]]],
];
export const SIDE = [[156.6, 366], [157.6, 352], [158.4, 335], [158.2, 318], [156.2, 298], [152.2, 279], [146.5, 262], [140.5, 250], [134, 242], [126, 237], [118, 234]];
const sideZ = D.spline([...SIDE].reverse().map(([z, r]) => [r, z]));
const RA = 236, RB = 372, HATCH = 0.06, sideV = (r) => HATCH + 0.01 + (r - RA) / (RB - RA) * (1 - HATCH - 0.01), LINE_R = 304.5, TALL = 1.05;
/** Raised letters: a rim round each, and a field of fine ribs inside it. */
function letters() {
  const rim = { p: [], n: [], u: [], i: [], c: [] }; let tone = 1; const put = (m, x, y, h, nx, ny, nz, u, v) => { const a = m.a - x / 315, r = LINE_R + y, c = Math.cos(a), s = Math.sin(a), dz = (sideZ(r + 1) - sideZ(r - 1)) / 2, k = 1 / Math.hypot(1, dz); rim.p.push((r - dz * k * h) * c, (r - dz * k * h) * s, sideZ(r) + h * k); const nr = ny * k - nz * dz * k; rim.n.push(nx * s + nr * c, -nx * c + nr * s, nz * k + ny * dz * k); rim.u.push(u, v); rim.c.push(tone, tone, tone); return rim.p.length / 3 - 1; };
  for (const [a0, wide, L] of WORDS) for (const [c, x0] of L) {
    const m = { a: a0 * Math.PI / 180 }, loops = LETTER[c].map((q, i) => { const g = q.map(([x, y]) => [(x0 + x) * wide, y * TALL]).flatMap((p, k, A) => { const w = A[(k + 1) % A.length], n = Math.max(1, Math.ceil(Math.hypot(w[0] - p[0], w[1] - p[1]) / wider(6) - 1e-6)); return Array.from({ length: n }, (_, j) => [p[0] + (w[0] - p[0]) * j / n, p[1] + (w[1] - p[1]) * j / n]); }); let s = 0; g.forEach((p, k) => { const w = g[(k + 1) % g.length]; s += p[0] * w[1] - w[0] * p[1]; }); return (s > 0) === (i === 0) ? g : g.reverse(); }), H = 1.5, F = 0.3, W = 2.1, inner = [];
    for (const g of loops) {
      const n = g.length, E = g.map((p, k) => { const w = g[(k + 1) % n], l = Math.hypot(w[0] - p[0], w[1] - p[1]); return [-(w[1] - p[1]) / l, (w[0] - p[0]) / l]; });          // points into the letter's body
      const inset = (d) => g.map((p, k) => { const a = E[(k + n - 1) % n], b = E[k], q = 1 + a[0] * b[0] + a[1] * b[1], f = d / Math.max(q, 0.45); return [p[0] + (a[0] + b[0]) * f, p[1] + (a[1] + b[1]) * f]; });
      const A = g, B = inset(0.6), C = inset(W), U = 0.5, V = 0.5; inner.push(C.map(p => new THREE.Vector2(...p.map(v => Math.round(v * 1e4) / 1e4))));
      const strip = (P, h0, Q, h1, nf) => { for (let k = 0; k < n; k++) { const j = (k + 1) % n, e = E[k], N = nf(e), v = [put(m, ...P[k], h0, ...N, U, V), put(m, ...P[j], h0, ...N, U, V), put(m, ...Q[j], h1, ...N, U, V), put(m, ...Q[k], h1, ...N, U, V)]; rim.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); } };
      tone = 2; strip(A, -0.4, B, H, (e) => [-e[0] * 0.92, -e[1] * 0.92, 0.4]); tone = 5; strip(B, H, C, H, () => [0, 0, 1]); tone = 0.35; strip(C, H, C, F, (e) => [e[0], e[1], 0]);
    }
    tone = 1.3; const [out, ...holes] = inner, T = THREE.ShapeUtils.triangulateShape(out, holes), all = inner.flat(), at = (p) => put(m, p.x, p.y, F, 0, 0, 1, p.x / 1979, 0.004 + (p.y / 40) * (HATCH - 0.01));
    // the field follows the tire's bulge, so its triangles are kept small. Its points and lengths are rounded: browsers differ in the last digits, and must still cut it alike, or the baked light does not fit
    const long = (E) => Math.round(E[0].distanceTo(E[1]) * 1e3);
    const cut = (a, b, d) => { const E = [[a, b, d], [b, d, a], [d, a, b]].sort((x, y) => long(y) - long(x))[0]; if (long(E) > Math.round(wider(9) * 1e3)) { const q = E[0].clone().lerp(E[1], 0.5); cut(E[0], q, E[2]); cut(q, E[1], E[2]); return; } const w = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x); if (w > 0) rim.i.push(at(a), at(b), at(d)); else rim.i.push(at(a), at(d), at(b)); };
    for (const [a, b, d] of T) cut(all[a], all[b], all[d]);
  }
  const g = geometry(rim.p, rim.n, rim.u, rim.i); g.setAttribute('color', new THREE.Float32BufferAttribute(rim.c, 3)); return g;
}
const plainColour = (g, k = 1) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(k), 3)); return g; };
/** The tire's body between the blocks. */
function bed() {
  const ni = ROUNDS * fewer(6, 3), T = [0, 40, 80, 105, 118, 126, 136, 146, 158, 172, 186, 198, BED.end - 0.1], all = [...T.slice(1).reverse().map(t => -t), ...T], m = all.length, pos = [], nor = [], uv = [], col = [], idx = [];
    for (let i = 0; i <= ni; i++) for (const t of all) { const q = BED.at(t), s = i / ni * ROUNDS * P, w = angle(s), k = 0.30 + 0.62 * D.smooth(150, 200, Math.abs(t)); pos.push(q.r * Math.cos(w), q.r * Math.sin(w), q.z); nor.push(q.nr * Math.cos(w), q.nr * Math.sin(w), q.nz); uv.push(s / P, 0.985); col.push(k, k, k); }
    for (let i = 0; i < ni; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + m, a + m + 1, a, a + m + 1, a + 1); } const g = geometry(pos, nor, uv, idx); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/** The smooth side, without its lettering. */
const skin = (flip) => { const n = 24 * fewer(6, 3), m = fewer(SIDE.length * 2 - 1, 12), rs = [373, ...Array.from({ length: m - 1 }, (_, i) => 366 + (234 - 366) * i / (m - 2))], low = (r) => (r > 366 ? sideZ(366) - 3 : sideZ(r)), pos = [], nor = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (const r of rs) { const a = 2 * Math.PI * i / n, dz = (sideZ(r + 1) - sideZ(r - 1)) / 2, l = Math.hypot(1, dz); pos.push(r * Math.cos(a), r * Math.sin(a), low(r)); nor.push(-dz / l * Math.cos(a), -dz / l * Math.sin(a), 1 / l); uv.push(-i / n, sideV(Math.max(RA, r))); } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + 1, a + m + 1, a, a + m + 1, a + m); } const g = geometry(pos, nor, uv, idx), z = g.index.array; { const q = (k) => pos.slice(k * 3, k * 3 + 3), [a, b, c] = [q(z[0]), q(z[1]), q(z[2])], cz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (cz < 0) for (let i = 0; i < z.length; i += 3) { const t = z[i]; z[i] = z[i + 1]; z[i + 1] = t; } } return flip ? g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI)) : g; };
/** The tire in two parts: the tread down to the fine line on the side, and the smooth sides with the lettering. */
export function buildTire(fine = 1) {
  const L = [], flat = (o, t, opt = {}) => plate(o, t, { e: 0.9, corner: 0, n: 1, ...opt }).translate(0, 0, -t);
  const inner = [HOOK, LONG].map(o => flat(o, DEEP + 1)), mid = flat(MID, DEEP + 1), tri = plate(TRI, 5, { e: 0.25, corner: 0, n: 1, holes: [TRI_IN] }), bars = BARS.map(o => plate(o, 4.5, { e: 0.8, corner: 0, n: 1 })), sign = plate(SIGN, 5, { e: 0.6, corner: 0, n: 1 });
  const lugs = LUGS.map(([k, o]) => { const T = TOP[k], K = T.knots.filter((v, i, A) => v > 100 && (i === 0 || v - A[i - 1] > 0.05)).map(v => -v).reverse(), kv = [...K.filter((v, i) => i === 0 || v - K[i - 1] > 0.6), -100, -60, 0], ku = knots(Math.min(...o.map(p => p[0])) - 1, Math.max(...o.map(p => p[0])) + 1, 16); return [T, panel({ surf: (u, v, q) => { q[0] = u; q[1] = v; q[2] = 0; return q; }, outline: o, ku, kv, gap: 0, roll: 0.9, rollSteps: 1, flange: DEEP + 1, corner: 0, steps: 1 })]; });
  for (let k = 0; k < ROUNDS; k++) { const s0 = k * P; for (const turn of [0, TURN]) {
    for (const g of inner) L.push(lay(g, TOP[0], s0, turn)); for (const [T, g] of lugs) L.push(lay(g, T, s0, turn));
    if (fine) { L.push(lay(tri, BED, s0, turn, 0.6), lay(sign, BED, s0, turn, 0.8)); for (const b of bars) L.push(lay(b, BED, s0, turn, 0.6)); }
    if (turn === 0) L.push(lay(mid, TOP[0], s0)); else L.push(lay(mid, TOP[0], s0, turn));
  } }
  L.push(bed());
  return { tread: merge(L), side: merge([plainColour(skin(false)), plainColour(skin(true)), letters()]) };
}
/** The side for a tire seen from some way off. */
export function farSide() { const k = detail.k; detail.k = Math.min(k, 0.5); try { return merge([plainColour(skin(false)), plainColour(skin(true)), letters()]); } finally { detail.k = k; } }
/** The same tread for a tire seen from some way off: every block in its place, without the rolled edges and the small bars between them. */
export function farTread() {
  const L = [], block = (o, t) => { const n = o.length, pos = [], nor = [], idx = [], P = o.map(p => new THREE.Vector2(p[0], p[1])), up = THREE.ShapeUtils.isClockWise(P) ? -1 : 1; for (const p of o) { pos.push(p[0], p[1], 0); nor.push(0, 0, 1); } for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P, [])) idx.push(a, b, c);
    for (let i = 0; i < n; i++) { const p = o[i], q = o[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = (q[1] - p[1]) / l * up, y = -(q[0] - p[0]) / l * up, k = pos.length / 3; for (const [w, z] of [[p, 0], [q, 0], [q, -t], [p, -t]]) { pos.push(w[0], w[1], z); nor.push(x, y, 0); } if (up > 0) idx.push(k, k + 3, k + 2, k, k + 2, k + 1); else idx.push(k, k + 2, k + 3, k, k + 1, k + 2); }
    return geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx); };
  const inner = [HOOK, LONG, MID].map(o => block(o, DEEP + 1)), lugs = LUGS.map(([k, o]) => { const T = TOP[k], K = T.knots.filter(v => v > 100).map(v => -v).reverse(), kv = [...K.filter((v, i) => i === 0 || v - K[i - 1] > (detail.k < 0.5 ? 30 : 14)), -60, 0]; return [T, panel({ surf: (u, v, q) => { q[0] = u; q[1] = v; q[2] = 0; return q; }, outline: o, ku: [Math.min(...o.map(p => p[0])) - 1, Math.max(...o.map(p => p[0])) + 1], kv, gap: 0, roll: 0, rollSteps: 0, flange: DEEP + 1, corner: 0, steps: 1 })]; });
  for (let k = 0; k < ROUNDS; k++) for (const turn of [0, TURN]) { for (const g of inner) L.push(lay(g, TOP[0], k * P, turn)); for (const [T, g] of lugs) L.push(lay(g, T, k * P, turn)); }
  L.push(bed()); return merge(L);
}
/** The weight on it: flat where it meets the ground, a little fuller just above. */
export function loaded(g, ground = D.GROUND) { const p = g.attributes.position; g.userData.round = Float32Array.from(p.array); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -300) { const t = Math.min(1, (-300 - y) / 135); p.setZ(i, p.getZ(i) * (1 + 0.028 * Math.sin(Math.PI * t))); } if (y < ground) p.setY(i, ground); } return g; }

// ---- the fine relief, painted: cuts in the tread; on the side the small lettering, the lines round it and the ribs of the letters
const texture = (src, w, h, colour) => { const t = src instanceof Uint8Array ? new THREE.DataTexture(src, w, h, THREE.RGBAFormat) : new THREE.CanvasTexture(src); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
function heights(c) { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height, o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[(h - 1 - y) * w + x] = d[(y * w + x) * 4]; return o; }       // row 0 is the texture's foot
export function treadMaps(most = 4096) {
  const H = Math.min(4096, most), W = H / 4, X = W / P, Y = H / ACROSS, make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, a = make(), b = make(), A = a.getContext('2d', { willReadFrequently: true }), B = b.getContext('2d');
  A.fillStyle = '#808080'; A.fillRect(0, 0, W, H); B.fillStyle = '#fff'; B.fillRect(0, 0, W, H);
  const line = (g, L, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; for (const turn of [0, TURN]) for (let k = -3; k <= 3; k++) { g.beginPath(); L.forEach(([s, t], i) => { const u = (turn ? turn - s : s) + k * P, v = turn ? -t : t; g[i ? 'lineTo' : 'moveTo'](u * X, H - (v + ACROSS / 2) * Y); }); g.stroke(); } };
  for (const L of CUTS) { line(A, L, 1.5 * X, '#5c5c5c'); line(A, L, 0.9 * X, '#101010'); line(B, L, 1.1 * X, '#3a3a3a'); }
  // the mould's parting line on the side of each lug, and T/A on the little triangles
  const TA = [[[-5, 1.8], [0, 1.8]], [[-2.5, 1.8], [-3.6, -1.8]], [[-0.6, -1.8], [1.6, 1.8]], [[1.4, -1.8], [4.4, 1.8], [5.2, -1.8]]], [s0, t0] = [(SIGN[0][0] + SIGN[2][0]) / 2, SIGN[0][1] + 5.2]; for (const L of TA) line(A, L.map(([x, y]) => [s0 + x, t0 + y]), 0.7 * X, '#d8d8d8');
  return { normalMap: texture(tilts(heights(a), W, H, 0.022, false), W, H), map: texture(b, W, H, true) };
}
export function sideMaps(most = 8192) {
  const W = Math.min(8192, most), H = W / 8, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), K = W / 8192, V = (r) => H - sideV(r) * H, U = (deg) => (((-deg / 360) % 1) + 1) % 1 * W, perR = (sideV(301) - sideV(300)) * H; g.fillStyle = '#707070'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#707070'; for (let x = 0; x < W; x += 5 * K) { g.fillStyle = (Math.round(x / 5 / K) & 1) ? '#b8b8b8' : '#484848'; g.fillRect(x, H * (1 - HATCH), 5 * K, H * HATCH); }
  // rings: the serrated line that ends the lettering, and the steps near the wheel
  const ring = (r, w, s) => { g.fillStyle = s; g.fillRect(0, V(r) - w * perR / 2, W, w * perR); }; ring(366, 1.4, '#c8c8c8'); ring(364.4, 0.9, '#303030'); ring(247, 0.8, '#a8a8a8'); ring(243.5, 1.2, '#484848'); for (let x = 0; x < W; x += 9 * K) { g.fillStyle = '#404040'; g.fillRect(x, V(366.8), 4 * K, perR * 1.4); }
  // text: a line drawn stroke by stroke as an engraver cuts it; deg is its middle, r its foot
  const text = (t, deg, r, size, { gap = 0.34, wide = 0.78, bold = 0.15, lean = 0, tone = '#e0e0e0' } = {}) => { const S = strokes(t, { gap, wide, lean, space: 0.55 }), mm = W / (2 * Math.PI * r), x0 = U(deg) - S.width * size / 2 * mm; g.strokeStyle = tone; g.lineWidth = Math.max(1, bold * size * (mm + perR) / 2); g.lineJoin = g.lineCap = 'round'; for (const s of S.strokes) for (const o of [0, W, -W]) { g.beginPath(); s.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x0 + x * size * mm + o, V(r + y * size))); g.stroke(); } };
  const oval = (deg, r0, r1, len) => { const mm = W / (2 * Math.PI * (r0 + r1) / 2), w = len * mm, x = U(deg) - w / 2, y = V(r1), h = V(r0) - y; g.strokeStyle = '#c0c0c0'; g.lineWidth = 1.6 * K; for (const o of [0, W, -W]) { g.beginPath(); g.roundRect(x + o, y, w, h, h / 2); g.stroke(); } };
  text('LOAD RANGE', 118, 252, 4.6); text('C', 108.4, 251, 6.5); oval(108.4, 249, 259.5, 10.5); text('37X12.50R17LT', 95.5, 251, 7.6, { bold: 0.13 }); text('116 S', 80.5, 251, 7.6, { bold: 0.13 }); oval(82, 249, 260.5, 27);
  text('CANADA AND U.S. CODES ONLY', 56, 265.5, 2.5); text('MAX LOAD 1250 KG (2755 LBS)', 56, 260.4, 3.3); text('AT 310 KPA (45 PSI) COLD', 56, 255, 3.3); oval(56, 252.4, 270.5, 74);
  text('F4318C', 36, 253, 5); oval(36, 250.6, 260.4, 33); text('DOT', 21, 253, 4.4); text('B31V', 14, 253, 4.4); text('00VX', 7, 253, 4.4); text('2023', -1, 253, 4.4); oval(10, 250.6, 259.6, 108); text('MADE IN U.S.A.', -16, 254, 3.8);
  text('E4', -33, 252, 5); oval(-33, 249.6, 259.6, 15); text('116 S AT 310 KPA', -48, 253, 3.8); text('PR6', -72, 252, 5);
  for (const [t, a, r] of [['DANGER   NEVER MOUNT A 16 INCH TIRE ON A 17 INCH RIM', -101, 256], ['WARNING   SERIOUS INJURY MAY RESULT FROM TIRE FAILURE', -101, 251.6], ['UNDERINFLATION AND OVERLOADING - FOLLOW OWNERS MANUAL', -134, 256], ['NEVER EXCEED 40 PSI TO SEAT BEADS', -134, 251.6]]) text(t, a, r, 2.5);
  text('TREAD PLIES  3 POLYESTER 2 STEEL 1 NYLON', -160, 257, 3); text('SIDEWALL PLIES  3 POLYESTER', -160, 252, 3); oval(-160, 249.6, 262, 84); text('TUBELESS', 176, 252, 4.6); text('RADIAL', 165, 252, 4.6); text('M+S', 150, 257, 4.6); text('TRACTION A', 150, 251, 4.2); oval(150, 248.8, 263.6, 36);
  // Baja Champion: two words, two chequered flags and a cactus
  { const deg = 99, r = 297.5, mm = W / (2 * Math.PI * 312), T = (t, dx, y, size) => { const S = strokes(t, { gap: 0.40, wide: 1.12, lean: 0.4, space: 0.5 }), x0 = U(deg) + dx * mm; for (const [w, s] of [[0.36, '#e4e4e4'], [0.17, '#707070']]) { g.strokeStyle = s; g.lineWidth = w * size * (mm + perR) / 2; g.lineJoin = 'round'; g.lineCap = 'butt'; for (const q of S.strokes) { g.beginPath(); q.forEach(([x, y1], i) => g[i ? 'lineTo' : 'moveTo'](x0 + x * size * mm, V(r + y + y1 * size))); g.stroke(); } } };
    T('Baja', -20, 24, 9.5); T('Champion', -30, 0, 8.6); g.fillStyle = '#d8d8d8'; for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) if (((i + j) & 1) && (i < 5 || i > 7)) { const x = -26 + i * 4.6 + j * 1.6, y = 11.6 + j * 2.9; g.fillRect(U(deg) + x * mm, V(r + y + 2.6), 4.2 * mm, 2.6 * perR); }
    g.strokeStyle = '#e4e4e4'; g.lineWidth = 2.4 * mm; g.lineCap = 'round'; for (const L of [[[8, 11], [10, 32]], [[4.6, 23], [5, 18.5], [8.6, 18]], [[12.6, 27], [12.2, 21.5], [9, 20.5]]]) { g.beginPath(); L.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](U(deg) + x * mm, V(r + y))); g.stroke(); } }
  return { normalMap: texture(tilts(heights(c), W, H, 0.012 / K, false), W, H) };
}

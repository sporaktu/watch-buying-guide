// The back of the truck: tail lamps, gate handle and badge, hinge plate with the horse, spare's carrier, high brake light, rear glass
// hinges, bumper with plate, hitch and tow loop, exhaust tips. Seen from behind: u = -z runs to the right, v up. [R] off Ford's rear picture.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, tube, bolt, roundBox, geometry, merge } from '../shapes.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { Bag, drape, dense, box, circle, facing, stand } from '../bag.js';
import { word } from '../letters.js';
import { pod } from './side.js';
import * as D from './dims.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), { smooth, lerp } = D;
/** The tail's face at a place, d in front of it; it falls away round the corner as the lamps do. */
const face = (d) => (u, v, o) => { const a = Math.abs(u); o[0] = 3668 + d - 0.0040 * Math.max(0, a - 735) ** 2; o[1] = v; o[2] = -u; return o; };
const U = (P) => P.map(([z, y, r]) => [-z, y, r]);          // the lists give z first

function buildLamps(B) {
  const house = U([[834, 796, 14], [812, 813, 14], [690, 804, 6], [685, 468, 6], [816, 464, 18], [837, 486, 14]]);
  const up = U([[822, 768, 5], [742, 773, 6], [717, 748, 8], [717, 688, 6], [738, 672, 6], [786, 680, 10], [823, 712, 8]]), low = U([[823, 550, 6], [800, 574, 8], [728, 574, 6], [718, 558, 6], [719, 510, 6], [742, 482, 8], [808, 478, 8], [824, 491, 6]]), mid = U([[815, 649, 4], [718, 649, 4], [718, 602, 4], [815, 602, 4]]);
  const shrink = (P, k) => { const c = [0, 1].map(i => (Math.min(...P.map(p => p[i])) + Math.max(...P.map(p => p[i]))) / 2); return P.map(([x, y, r]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, r]); };
  B.both(drape(plate(dense(house, 30), 40, { e: 5, corner: 4, n: 3, holes: [up, low, mid] }), face(-28)), 'gloss');
  B.both(drape(plate(dense(house, 40), 2, { e: 0.5, corner: 4, n: 1 }), face(-26)), 'dark');
  for (const [P, c] of [[up, [768, 725]], [low, [768, 526]]]) {
    B.both(drape(plate(P, 4, { e: 1.5, corner: 4, n: 1 }), face(-22)), 'inred');
    B.both(drape(plate(shrink(P, 1), 13, { e: 3, corner: 4, n: 2, holes: [shrink(P, 0.84)] }), face(-20)), 'red');
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const u = -(c[0] + i * 21), v = c[1] + j * 21; B.both(drape(plate(box(u - 7, u + 7, v - 7, v + 7, 3), 5, { e: 2, corner: 3, n: 2 }), face(-18)), 'led'); }
    B.both(drape(plate(P, 8, { e: 5, corner: 4, n: 4 }), face(6)), 'redlens');
  }
  B.both(drape(plate(mid, 3, { e: 1, corner: 4 }), face(-18)), 'lamp'); for (let k = -3; k <= 3; k++) B.both(drape(plate(box(-766 + k * 13 - 4, -766 + k * 13 + 4, 606, 645, 1), 6, { e: 3, corner: 1, n: 2 }), face(-16)), 'lamp');
  B.both(drape(plate(mid, 8, { e: 3, corner: 4, n: 3 }), face(6)), 'lens');
  B.both(roundBox(40, 400, 200, 6, 1).translate(3560, 640, 745), 'dark'); B.both(roundBox(8, 310, 44, 3, 1).translate(3606, 636, 838), 'dark');
  // the black cover that wraps round to the side
  B.both(pod([[3586, 560, 16], [3586, 716, 16], [3610, 726, 14], [3664, 714, 16], [3680, 690, 14], [3678, 570, 14], [3636, 552, 14]], 806, 884, { r: 12, r0: 6, corner: 12, n: 4, mid: 5, at: (t) => [1 - 0.22 * t, 1 - 0.13 * t * t, -26 * t * t - 4 * t, 0] }), 'trim');
}

const HORSE = [[1585, 165], [1620, 125], [1680, 105], [1750, 110], [1805, 145], [1830, 195], [1815, 245], [1770, 285], [1715, 305], [1745, 345], [1760, 400], [1748, 455], [1728, 486], [1800, 462], [1835, 468], [1840, 490], [1790, 545], [1735, 590], [1705, 640], [1700, 665], [1720, 692], [1710, 765], [1680, 740], [1635, 705], [1640, 655], [1668, 605], [1640, 598], [1590, 575], [1590, 625], [1560, 665], [1500, 690], [1498, 760], [1500, 860], [1520, 940], [1535, 1030], [1500, 1055], [1455, 1050], [1475, 990], [1470, 930], [1448, 880], [1440, 960], [1435, 1015], [1400, 1048], [1375, 1035], [1390, 985], [1408, 900], [1405, 800], [1385, 730], [1350, 695], [1300, 695], [1310, 745], [1335, 800], [1355, 850], [1345, 885], [1310, 895], [1270, 860], [1215, 800], [1160, 740], [1135, 700], [1160, 690], [1165, 630], [1145, 570], [1140, 540], [1175, 560], [1200, 585], [1215, 520], [1250, 470], [1250, 445], [1290, 455], [1310, 435], [1340, 440], [1385, 420], [1420, 440], [1480, 395], [1540, 335], [1600, 300], [1650, 290], [1700, 262], [1742, 235], [1732, 200], [1700, 178], [1650, 168], [1610, 182]];
function buildGate(B, note) {
  const tail = (u, v, o) => D.shell(D.uOfZ(-u), v, o), flat = (d) => (u, v, o) => { o[0] = 3634 + d; o[1] = v; o[2] = -u; return o; };
  // pull handle
  B.add(drape(plate(U([[538, 507, 7], [489, 507, 7], [489, 774, 7], [538, 774, 7]]), 44, { e: 9, corner: 7, n: 4 }), flat(2)), 'trim'); B.add(drape(plate(U([[546, 499, 9], [481, 499, 9], [481, 782, 9], [546, 782, 9]]), 5, { e: 2, corner: 8, n: 2 }), flat(-1)), 'dark');
  // badge: a plate shaped like a fish, with the truck's name
  const badge = U([[614, 429, 2], [614, 403, 2], [592, 397, 6], [560, 380, 14], [485, 380, 14], [448, 396, 8], [441, 418, 6], [478, 441, 14], [558, 441, 14], [588, 429, 8]]); B.add(drape(plate(badge, 6, { e: 2, corner: 4, n: 2, note }), (u, v, o) => { tail(u, v, o); return o; }), 'trim');
  const W = word('RAPTOR', { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], size: 21, rise: 2, sink: 0.5, mid: true, wide: 1.1, weight: 0.22, gap: 0.34 }); { const p = W.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 80; p.setY(i, p.getY(i) + 6 * (p.getY(i) / 21 - 0.5) * (1 - x * x)); } } B.add(drape(W.translate(-524, 401, 6), tail), 'grey');
  // hinge plate on the passenger's side, its bolts, the painted hinges, and the horse
  const H = [[380, 864, 4], [562, 864, 16], [588, 842, 12], [588, 786, 14], [570, 764, 14], [511, 723, 30], [497, 681, 24], [498, 543, 24], [513, 513, 30], [579, 464, 14], [590, 449, 10], [590, 396, 14], [565, 381, 10], [380, 381, 4], [150, 470, 30], [150, 770, 30]];
  B.add(drape(plate(H, 26, { e: 7, corner: 6, n: 3, note }), flat(-2)), 'grey');
  for (const [z, y] of [[456, 809], [529, 809], [458, 420], [528, 420]]) { B.add(drape(plate(circle(z, y, 15, 24), 2, { e: 0.8, corner: 0, n: 1 }), flat(23.6)), 'trim'); B.add(stand(bolt(9.5, 6, { sides: 6, socket: 4 }), flat(24), z, y), 'gloss'); } for (const y of [809, 420]) B.add(drape(plate(circle(493, y, 12, 20), 1, { e: 0.4, corner: 0, n: 1 }), flat(23.6)), 'trim');
  for (const [a, b] of [[779, 846], [389, 457]]) { B.add(drape(plate([[592, a, 8], [662, a, 4], [662, b, 4], [592, b, 12]], 24, { e: 6, corner: 6, n: 3 }), flat(0)), 'paint'); B.add(drape(plate([[618, a + 12, 3], [648, a + 12, 3], [648, b - 14, 3], [618, b - 14, 3]], 3, { e: 1.4, corner: 3, n: 2 }), flat(22.5)), 'paint'); }
  const k = 0.1253; B.add(drape(plate(HORSE.map(([x, y]) => [565 + (x - 1488) * k, 650 - (y - 580) * k, 0.8]), 4, { e: 0.5, corner: 0, n: 1, note }), (u, v, o) => tail(u, v, o)), 'gloss');
  // strip under the glass, glass hinges, washer
  B.add(sweep(roundPoly([[-5, -7], [5, -7], [5, 7], [-5, 7]], 2, 2), Array.from({ length: 11 }, (_, i) => { const z = 650 - 130 * i; return V3(3604 + 8 * (1 - (z / 650) ** 2), 935, z); }), { up: [0, 1, 0] }), 'trim');
  const top = (u, v, o) => D.topShell(D.uOfZ2(-u), v, o);
  for (const s of [1, -1]) B.add(drape(plate([[s * 410 - 33, 1250, 8], [s * 410 + 33, 1250, 8], [s * 410 + 33, 1330, 0], [s * 410 + 33, 1398, 6], [s * 410 - 33, 1398, 6], [s * 410 - 33, 1330, 0]], 24, { e: 6, corner: 6, n: 3 }), top), 'trim');
  B.add(drape(plate(box(158, 178, 1296, 1314, 4), 12, { e: 4, corner: 4 }), top), 'trim');
}

/** Bands between the rows of a loft: rows[i][j] = [x, y, z]; each band has its own normals, so the folds between them stay sharp. */
export function bands(rows, flip = false) {
  const pos = [], nor = [], uv = [], idx = [], n = rows.length, m = rows[0].length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (let j = 0; j < m - 1; j++) { const base = pos.length / 3; for (let i = 0; i < n; i++) for (const e of [0, 1]) { const p = rows[i][j + e], a = sub(rows[Math.min(n - 1, i + 1)][j + e], rows[Math.max(0, i - 1)][j + e]), b = sub(rows[i][j + 1], rows[i][j]), s = flip ? -1 : 1, q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...q) * s || 1; pos.push(...p); nor.push(q[0] / l, q[1] / l, q[2] / l); uv.push(0, 0); }
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2; if (flip) idx.push(a, a + 3, a + 2, a, a + 1, a + 3); else idx.push(a, a + 2, a + 3, a, a + 3, a + 1); } }
  return geometry(pos, nor, uv, idx);
}
function buildBumper(B, note) {
  // read off the picture, driver's side to passenger's: top back edge, crease, foot: [z, y]
  const T = D.spline([[-970, 352], [-930, 349], [-765, 319], [0, 300], [450, 285], [781, 320], [928, 326], [970, 364]]), C = D.spline([[-970, 330], [-926, 293], [-894, 255], [-836, 236], [-286, 221], [300, 228], [723, 235], [822, 238], [902, 262], [931, 300], [970, 340]]);
  const F = D.spline([[-970, 250], [-911, 154], [-747, 70], [-636, 63], [-300, 57], [-276, 57], [-213, 85], [-66, 85], [235, 77], [265, 58], [707, 57], [740, 69], [883, 152], [970, 260]]), X = (z) => 3722 - 232 * smooth(760, 1010, Math.abs(z)) ** 0.9 - 1.6e-5 * z * z;
  const zs = []; for (let z = -966; z <= 966; z += 14) zs.push(z);
  const R = zs.map(z => { const x = X(z), t = T(z), c = Math.min(C(z), t - 8), f = Math.min(F(z), c - 40), q = (a, y) => [a, y, z]; return [q(x - 170, t - 4), q(x - 64, t), q(x - 50, t - 2), q(x - 5, c + 8), q(x, c), q(x - 3, c - 9), q(x - 24, f + 9), q(x - 34, f), q(x - 120, f + 6)]; });
  const g = bands(R), n = g.attributes.normal; let up = 0; for (let i = 0; i < zs.length * 2; i++) up += n.getY(i); B.add(up < 0 ? bands(R, true) : g, 'trim');
  for (const e of [0, zs.length - 1]) { const P = R[e], c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), pos = [], idx = []; pos.push(...c); for (const p of P) pos.push(...p); for (let j = 1; j <= P.length; j++) idx.push(0, j, j % P.length + 1); const cap = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); cap.computeVertexNormals(); if (cap.attributes.normal.getZ(0) * (e ? 1 : -1) < 0) { const a = cap.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } cap.computeVertexNormals(); } B.add(cap, 'trim'); }
  const at = (d) => (u, v, o) => { const z = -u, c = C(z); o[0] = X(z) - 0.115 * Math.max(0, c - v) + d; o[1] = v; o[2] = z; return o; };
  // plate, its housing, sensors, bolts, step grip
  B.add(drape(plate(dense(U([[727, 70, 8], [319, 70, 8], [319, 250, 8], [727, 250, 8]]), 40), 18, { e: 4, corner: 4, n: 2, holes: [U([[704, 82, 8], [390, 82, 8], [390, 238, 8], [704, 238, 8]])] }), at(-6)), 'trim'); B.add(drape(plate(U([[704, 82, 8], [390, 82, 8], [390, 238, 8], [704, 238, 8]]), 3, { e: 1, corner: 8 }), at(-4)), 'dark');
  B.add(drape(plate(U([[697, 86, 8], [397, 86, 8], [397, 234, 8], [697, 234, 8]]), 4, { e: 1, corner: 8, n: 2, holes: [circle(-660, 222, 4, 10), circle(-434, 222, 4, 10)] }), at(-1)), 'grey');
  for (const z of [812, 300, -290, -800]) { B.add(stand(plate(circle(0, 0, 15, 26), 2, { e: 0.8, corner: 0, n: 1, holes: [circle(0, 0, 12.5, 26)] }), at(0), -z, 160), 'grey'); B.add(stand(plate(circle(0, 0, 12.2, 26), 1.4, { e: 0.6, corner: 0, n: 1 }), at(0), -z, 160), 'trim'); }
  for (let z = -700; z <= 700; z += 17) { const x = X(z) - 60; B.add(roundBox(46, 3, 6, 1.2, 1).translate(x - 26, T(z) + 0.6, z), 'trim'); }
  void note;
  // under it: tow loop, hitch, socket, exhaust tips
  B.add(tube([[3560, 66, 504], [3640, 40, 504], [3700, -22, 512], [3706, -36, 557], [3700, -22, 603], [3640, 40, 611], [3560, 66, 611]].map(([x, y, z]) => [x, y, -z]), 10, { r: 34, n: 12 }), 'under');
  { const sq = (a) => [[-a, -a], [a, -a], [a, a], [-a, a]], h = plate(sq(33).map(p => [...p, 6]), 150, { e: 2, corner: 6, holes: [sq(25).map(p => [...p, 3])] }).rotateY(Math.PI / 2).translate(3556, 38, 4); B.add(h, 'under'); B.add(plate(sq(27), 2, { corner: 0, n: 1 }).rotateY(Math.PI / 2).translate(3620, 38, 4), 'dark'); }
  B.add(roundBox(60, 56, 100, 8, 2).translate(3650, 34, 170), 'under'); B.add(roundBox(130, 40, 900, 8, 2).translate(3500, 34, 0), 'under');
  for (const z of [398, 318]) { const run = [[31, 0], [34, 2], [34, 170], [31, 170], [31, 6], [31, 0]].map(([r, h]) => [r, h]); const o = facing(lathe([[[34, 0], [34, 190]]], { segs: 32 }), 100, 0), i = facing(lathe([[[30, 0], [30, 190]]], { segs: 32 }), 100, 90), e = facing(lathe([[[34, 190], [32, 192.5], [30, 190]]], { segs: 32 }), 100, 0); void run; const all = merge([o, i, e]); { const p = all.attributes.position; for (let k = 0; k < p.count; k++) if (p.getZ(k) > 150) p.setZ(k, p.getZ(k) + p.getY(k) * 0.9); } B.add(all.rotateY(Math.PI / 2 - 0.12).translate(3440, 6, z), 'chrome'); }
}
function buildSpare(B) {
  const S = D.SPARE;
  // the carrier behind the wheel, the hub cap in front, the high brake light on its bracket
  B.add(plate([[-150, -120, 40], [150, -120, 40], [150, 120, 40], [-150, 120, 40]], 90, { e: 12, corner: 30 }).rotateY(Math.PI / 2).translate(3650, S.y, 0), 'trim'); B.add(facing(lathe([[[88, 0], [88, 150], [70, 170]]], { segs: 40 }), 80, 0).rotateY(Math.PI / 2).translate(3700, S.y, 0), 'trim');
  B.add(plate([[-110, 0, 10], [110, 0, 10], [80, 330, 10], [-80, 330, 10]], 16, { e: 4, corner: 8 }).rotateY(Math.PI / 2).translate(3668, 780, 0), 'trim');
  const lens = [[-178, 1112, 8], [172, 1112, 8], [184, 1160, 8], [-190, 1160, 8]].map(([z, y, r]) => [-z, y, r]), house = [[-150, 1086, 14], [150, 1086, 14], [202, 1112, 6], [206, 1158, 12], [190, 1169, 10], [-190, 1169, 10], [-206, 1158, 12], [-202, 1112, 6]].map(([u, y, r]) => [u - 6, y, r]);
  const f = (d) => (u, v, o) => { o[0] = 3762 + d - 0.00012 * u * u; o[1] = v; o[2] = -u; return o; };
  B.add(drape(plate(dense(house, 40), 92, { e: 8, corner: 4, n: 3 }), f(-92)), 'trim'); B.add(drape(plate(dense(lens, 40), 4, { e: 1.5, corner: 6 }), f(-2)), 'red'); for (const u of [-130, 3, 136]) B.add(drape(plate(circle(u, 1137, 9, 18), 3.4, { e: 1.5, corner: 0 }), f(1.4)), 'led'); B.add(drape(plate(dense(lens, 40), 8, { e: 4, corner: 6, n: 3 }), f(1.5)), 'redlens');
}
export function buildRear(M, { note = () => {} } = {}) { const B = new Bag(M, 'rear'), say = (s) => note('rear: ' + s); buildLamps(B); buildGate(B, say); buildBumper(B, say); buildSpare(B); return B.done(); }

// What the seats and the dash stand in: door cards, pillars with their belts, roll structure, roof lining, overhead console and mirror, floor,
// pedals, sills, cargo area and the inner side of the swing gate. [M] solved from Ford's inside pictures, [R] read off photographs, [E] estimated.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, roundBox, bolt, tube, sweep, bend, loft, merge } from '../shapes.js';
import { roundPoly, lathe } from '../../watch3d/kit/geo.js';
import { step, curve, mirrorZ } from '../panel.js';
import { drape, stand, circle, dense, box, facing, hatch } from '../bag.js';
import { eased } from '../upholstery.js';
import { mark as marks } from '../marks.js';
import { sign } from '../signs.js';
import { cut, putter, facingBack } from './dash.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';

const mark = (name, o) => merge(marks(name, o));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), fine = () => detail.k > 0.5;
/** Pieces of both sides: whatever is put in is mirrored too. */
const twice = (B) => ({ add: (g, m) => B.both(g, m), note: B.note });
const bar = (w, h, r) => roundPoly([[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]], 0, fewer(4, 2));

/** A door card as it is seen from inside on the driver's side: u = -x, so that the front of the truck is to the right; v up. */
const inner = (z, more = () => 0) => (u, v, o) => { o[0] = -u; o[1] = v; o[2] = z - more(-u, v) - 0.05 * Math.max(0, v - 740); return o; };
export function buildCards(C) {
  const B = twice(C), X = (P) => P.map(([x, y, r]) => [-x, y, r]), swell = (x, y) => 6 * step(200, 300, y) - 5 * step(560, 600, y);
  for (const f of [true, false]) {
    const card = inner(772, swell), dx = f ? 0 : 684, sx = (x) => x + dx;
    cut(B, card, X(f ? [[752, 884, 6], [1722, 884, 10], [1716, 620, 40], [1690, 280, 60], [1640, 208, 40], [1560, 196, 30], [980, 282, 60], [812, 300, 30], [772, 520, 40]] : [[1784, 884, 10], [2560, 884, 20], [2556, 720, 50], [2500, 560, 90], [2392, 430, 90], [2316, 262, 70], [2250, 214, 40], [1860, 236, 40], [1800, 280, 30]]), 'cabin', { du: 50, dv: 40, roll: 6, flange: 26 });
    // the door's inner shell behind it, seen along the card's edges
    B.add(plate(X(f ? [[716, 150, 40], [1730, 150, 20], [1736, 884, 10], [690, 884, 10]] : [[1772, 150, 20], [2300, 150, 60], [2540, 420, 90], [2640, 700, 40], [2636, 884, 10], [1772, 884, 10]]), 6, { e: 2, n: 1 }).applyMatrix4(facingSide(0, 0, 806)), 'cabin');
    // the padded part along the top, with the pull in it [M]
    const top = inner(746, (x, y) => 9 * step(735, 790, y) - 9 * step(840, 880, y)), end = f ? 1650 : 2470, x0 = sx(f ? 1003 : 1146); cut(B, top, X([[x0 + 66, 872, 20], [end, 872, 26], [end - 46, 756, 40], [end - 70, 741, 24], [x0 + 20, 741, 16], [x0, 762, 12]]), 'seathide', { du: 40, dv: 14, roll: 9, flange: 24 });
    const at = (x, y, z, lean = 0) => { const m = new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeRotationX(-lean)).setPosition(x, y, z); return (g, k, a = 0, b = 0, c = 0) => B.add(g.translate(a, b, c).applyMatrix4(m), k); };
    const P = at(f ? 1186 : 1872, 800, 735), O = [[-73, 24, 18], [-58, 41, 18], [60, 41, 20], [73, 26, 14], [73, -24, 18], [58, -41, 18], [-60, -41, 18], [-73, -26, 18]], k = (s, t = s) => O.map(([x, y, r]) => [x * s, y * t, r * s]);
    P(plate([[-108, 46, 26], [-20, 62, 40], [118, 62, 30], [192, 16, 18], [186, -20, 20], [96, -58, 30], [-92, -58, 26], [-108, -34, 26]], 7, { e: 3, n: 2, holes: [k(0.94, 0.92)] }), 'cabin', 0, 0, -3); P(plate(k(0.97, 0.95), 7, { e: 2, n: 2, holes: [k(0.78, 0.66)] }), 'bright', 0, 0, 1); P(plate(k(1.0, 1.0), 3.4, { e: 0.8, n: 1, holes: [k(0.96, 0.94)] }), 'bright', 0, 0, 3.6); P(plate(k(0.80, 0.69), 3, { e: 0.8, n: 1, holes: [k(0.77, 0.645)] }), 'bright', 0, 0, 5.6); P(plate(k(0.84, 0.74), 2, { e: 0.4, n: 1 }), 'dark', 0, 0, -14); P(roundBox(46, 50, 12, 6, 3), 'cabin', -32, 0, -6); P(roundBox(34, 40, 4, 3, 2), 'weave', -33, 0, 0.6);
    if (f) { const S = at(1054, 792, 735); S(plate(box(-15, 15, -29, 29, 6), 5, { e: 1.6, n: 2 }), 'cabin', 0, 0, -1); for (const [n, y] of [['unlock', 13], ['lock', -13]]) { S(plate(box(-11, 11, -11.6, 11.6, 3), 3, { e: 1, n: 1 }), 'piano', 0, y, 3); C.add(sign(n, 1.4).applyMatrix4(facingSide(1054, 792 + y, 728.4)), 'signs'); } }
    // arm rest and, ahead of it, the bar to pull the door shut by [R]
    const a0 = f ? 1300 : 2136, a1 = f ? 1700 : 2470, R = [[a0 - 16, 676, 730, 12, 30], [a0 + 6, 674, 712, 24, 58], [a0 + 60, 674, 706, 27, 64], [a1 - 60, 668, 708, 27, 62], [a1 - 8, 664, 716, 22, 50], [a1, 664, 726, 12, 30]].map(([x, y, z, h, w]) => roundPoly([[-w / 2, -h, 12], [w / 2, -h, 12], [w / 2, h, 14], [-w / 2, h, 14]].map(([a, b, r]) => [a, b, Math.min(r, h * 0.9, w * 0.45)]), 0, fewer(5, 2)).map(([a, b]) => [x, y + b, z + w / 2 + a])); B.add(loft(R, { steps: 0 }), 'seathide');
    const b0 = f ? 1078 : 1890; { const Q = at((b0 + a0) / 2, 652, 742), L = (a0 - b0) / 2; Q(plate([[-L - 6, 32, 6], [L - 26, 26, 14], [L + 4, 4, 12], [L - 6, -20, 10], [-L + 34, -34, 10]], 40, { e: 8, n: 3 }), 'cabin', 0, 0, -14); Q(plate([[-L + 14, 22, 4], [L - 36, 17, 8], [L - 22, 0, 6], [L - 30, -12, 6], [-L + 44, -24, 6]], 2.4, { e: 0.8, n: 1 }), 'weave', 0, 0, 25.4); }
    // pressed field below it, the net pocket with its orange cord [M]
    if (fine()) cut(B, inner(767, swell), X(f ? [[1300, 520, 20], [1620, 540, 30], [1610, 330, 40], [1540, 262, 40], [1230, 316, 30], [1140, 352, 20]] : [[2140, 520, 20], [2380, 530, 30], [2330, 400, 50], [2250, 280, 40], [2120, 290, 30], [2080, 340, 20]]), 'cabin', { du: 60, dv: 50, roll: 6, flange: 12 });
    const m = f ? (x) => x : (x) => 1836 + (x - 850) * 0.70, U = [[1266, 516, 10], [1236, 546, 14], [1204, 541, 6], [1052, 372, 26], [912, 354, 22], [903, 512, 6], [850, 508, 10], [848, 330, 20], [866, 308, 20], [1080, 306, 26], [1116, 330, 20]].map(([x, y, r]) => [-m(x), y, r]), N = [[1208, 531], [1060, 366], [905, 350], [899, 511]].map(([x, y]) => [-m(x), y, 6]), bow = inner(764, (x, y) => 20 * Math.sin(Math.PI * step(m(900), m(1200), x)) * step(330, 520, y) + 4);
    B.add(drape(plate(dense(U, 60), 14, { e: 4, n: 2 }), inner(764)), 'cabin'); cut(B, bow, N, 'net', { du: 24, dv: 24, roll: 0.5, flange: 0.5 }); B.add(tube(Array.from({ length: 9 }, (_, i) => { const x = m(888 + (1216 - 888) * i / 8), o = [0, 0, 0]; inner(764)(-x, 511 + 18 * i / 8, o); o[2] -= 4 + 6 * Math.sin(Math.PI * i / 8); return o; }), 3.4, { r: 80, n: 8 }), 'accent');
    for (const [x, y] of [[872, 492], [874, 424], [874, 337], [1229, 515], [1163, 440], [1098, 362]]) B.add(stand(bolt(6.4, 3.4, { sides: fewer(20, 8), socket: 3.4 }), inner(750), -m(x), y, 1), 'zincbolt');
    // belt line: seal along the glass
    B.add(roundBox((f ? 960 : 660), 16, 40, 6, 2).translate(f ? 1240 : 2120, 886, 776), 'rubber');
  }
}
/** Upright on the inner side of the driver's door, to be read from the seats. */
const facingSide = (x, y, z) => new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, y, z);

export function buildPillars(B) {
  const T = twice(B), path = (L, r = 60) => bend(L, r, 6);
  // A: broad trim beside the windshield, with an upright vent in its foot [M]
  T.add(sweep(bar(56, 136, 18), path([[866, 900, 722], [952, 1010, 704], [1102, 1318, 648], [1120, 1340, 640]], 90), { up: [1, 0.3, 0] }), 'cabin');
  { const m = new THREE.Matrix4().makeBasis(V3(-0.42, 0.10, -0.90).normalize(), V3(0.46, 0.88, -0.10).normalize(), V3(0.79, -0.45, -0.42).normalize()).setPosition(948, 1032, 668), put = (g, k, x = 0, y = 0, z = 0) => T.add(g.translate(x, y, z).applyMatrix4(m), k); put(plate(box(-17, 17, -56, 56, 8), 7, { e: 2, n: 2, holes: [box(-10, 10, -48, 48, 3)] }), 'cabin'); put(roundBox(20, 98, 2, 0.8, 1), 'dark', 0, 0, 1); for (let i = 0; i < 10; i++) put(roundBox(20, 1.6, 7, 0.6, 1), 'cabin', 0, -43 + i * 9.5, 4); }
  // its head turns into the rail over the door in one sweep [P]
  { const g = plate([[978, 1205, 10], [1088, 1146, 10], [1144, 1262, 80], [1240, 1335, 60], [1290, 1350, 6], [1290, 1372, 6], [1080, 1360, 12], [1038, 1345, 12]], 62, { e: 14, n: fewer(4, 2), back: true }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.min(1, Math.max(0, (1300 - y) / 120)); p.setZ(i, (p.getZ(i) - 31) * (1 - 0.6 * t) + 640 + (1352 - y) * 0.19); } g.computeVertexNormals(); T.add(g, 'cabin'); }
  // B: padded post, with the loop to hold on to and the belt's ring [M]
  T.add(loft([[108, 1690, 1850, 700, 790], [300, 1700, 1846, 700, 790], [880, 1716, 1840, 690, 792], [1120, 1730, 1846, 664, 748], [1345, 1736, 1860, 630, 716]].map(([y, a, b, c, d]) => [[a, y, c], [b, y, c], [b, y, d], [a, y, d]]), { r: 22, steps: fewer(4, 2) }), 'cabin');
  T.add(sweep(bar(38, 46, 14), path([[1822, 1258, 660], [1830, 1212, 616], [1832, 1090, 600], [1830, 978, 606], [1824, 918, 676]], 40), { up: [1, 0, 0] }), 'cabin');
  belt(T, [1790, 1127, 661], [1606, 455, 664], [1782, 300, 692]);
  // C, and the braces that run down to the tail
  T.add(loft([[640, 2574, 2680, 690, 770], [880, 2590, 2690, 688, 780], [1120, 2596, 2690, 660, 742], [1345, 2560, 2670, 626, 706]].map(([y, a, b, c, d]) => [[a, y, c], [b, y, c], [b, y, d], [a, y, d]]), { r: 22, steps: fewer(4, 2) }), 'cabin'); belt(T, [2660, 1090, 640], [2440, 470, 560], [2640, 760, 676]);
  // behind the rear doors the bars are painted like the body, and a black arch is bolted between them: the Raptor has it, other Broncos do not [R]
  T.add(sweep(bar(58, 68, 20), path([[2606, 1346, 652], [2780, 1346, 655], [2900, 1290, 668], [3060, 1118, 694], [3236, 918, 722], [3290, 857, 731]], 150), { up: [0, 0, 1] }), 'paint');
  T.add(sweep(bar(66, 76, 20), path([[2580, 1337, 636], [2730, 1337, 638]], 60), { up: [0, 0, 1] }), 'cabin');
  { const at = [[3018, 1150, 672], [2990, 1204, 622], [2950, 1312, 440], [2934, 1338, 250], [2930, 1344, 0]], way = [...at, ...at.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])]; B.add(sweep(bar(112, 36, 9), path(way, 130), { up: [0.85, 0.5, 0] }), 'cabin');
    // its feet lie on the bars' inner faces, four bolts each
    const n = V3(-0.04, -0.13, -0.99).normalize(), u = V3(0.67, -0.735, 0.07).normalize(), v = V3().crossVectors(n, u).normalize(); u.crossVectors(v, n); const m = new THREE.Matrix4().makeBasis(u, v, n).setPosition(3006, 1176, 650); T.add(plate([[-96, -34, 14], [78, -34, 14], [98, 0, 14], [78, 34, 14], [-96, 34, 14]], 9, { e: 2, n: 2, back: true }).applyMatrix4(m), 'cabin');
    for (const [x, y] of [[-70, -14], [-70, 14], [40, 0], [72, 0]]) T.add(bolt(9, 6, { socket: true }).translate(x, y, 9).applyMatrix4(m), 'iron2'); }
  // rails along the roof, bars across [R]
  T.add(sweep(bar(78, 58, 16), path([[1070, 1352, 628], [1300, 1372, 634], [1800, 1376, 634], [2600, 1368, 630]], 200), { up: [0, 1, 0] }), 'cabin');
  for (const [x, y, w, h] of [[1800, 1372, 96, 46], [2580, 1322, 74, 70]]) B.add(sweep(bar(w, h, 16), path([[x, y - 26, 632], [x, y, 520], [x, y + 8, 0], [x, y, -520], [x, y - 26, -632]], 160), { up: [0, 1, 0] }), 'cabin');
  B.add(loft([[-640, 1346], [-560, 1356], [0, 1364], [560, 1356], [640, 1346]].map(([z, y]) => [[1012, y - 26, z], [1106, y - 14, z], [1110, y + 14, z], [1020, y + 8, z]]), { r: 9, steps: 2 }), 'cabin');
}
/** A belt: from its ring on the pillar to the seat's side, and down to its reel. */
function belt(T, ring, low, reel) {
  const web = (a, b, w = 47) => { const p = V3(...a), q = V3(...b); return sweep([[-0.7, -w / 2], [0.7, -w / 2], [0.7, w / 2], [-0.7, w / 2]], [p, q], { up: q.clone().sub(p).normalize().cross(V3(0, 0, 1)).toArray() }); };
  T.add(web(ring, low), 'web'); T.add(web([ring[0] + 4, ring[1], ring[2] + 9], reel), 'web'); T.add(roundBox(70, 20, 16, 7, 3).translate(ring[0], ring[1] + 4, ring[2] + 6), 'cabin'); T.add(facing(lathe([[[15, 0], [15, 5], [12, 9], [0.4, 9]]], { segs: fewer(28, 12) }), 4, 0).rotateY(Math.PI).translate(ring[0], ring[1] + 32, ring[2] + 14), 'cabin'); T.add(roundBox(34, 60, 16, 6, 2).translate(ring[0], ring[1] + 20, ring[2] + 14), 'cabin');
  const d = V3(...low).sub(V3(...ring)); T.add(roundBox(54, 22, 9, 4, 2).translate(ring[0] + d.x * 0.62, ring[1] + d.y * 0.62, ring[2] + d.z * 0.62 - 2), 'cabin'); T.add(roundBox(30, 34, 3, 1.4, 1).translate(ring[0] + d.x * 0.66, ring[1] + d.y * 0.66, ring[2] + d.z * 0.66 - 3), 'chromed'); T.add(roundBox(44, 60, 16, 6, 2).translate(low[0], low[1] - 14, low[2] + 6), 'cabin');
}
/** The roof's lining: two felt panels in front, a broad one behind, each with its latches [R]. Goes with the roof. */
/** The felt under the roof and its latches: under the two front panels, or under the rest. */
export function buildLining(B, front) {
  const under = (u, v, o) => { o[0] = v; o[1] = 1421 - 46 * (u / 620) ** 2 - 20 * step(1180, 1030, v) ** 2; o[2] = -u; return o; };
  for (const [a, b, c, d] of front ? [[-592, -14, 1046, 1788], [14, 592, 1046, 1788]] : [[-592, 592, 1812, 2540], [-592, 592, 2620, 3400]]) cut(B, under, [[a, c, 30], [b, c, 30], [b, d, 30], [a, d, 30]], 'headliner', { du: 80, dv: 100, roll: 5, flange: 10 });
  // over the joints between them a dark strip each: the roof's own joints let a line of daylight through there
  const above = (u, v, o) => { under(u, v, o); o[1] += 7; return o; };
  for (const [a, b, c, d] of front ? [[-46, 46, 1050, 1786], [-600, 600, 1764, 1822]] : [[-600, 600, 2510, 2650]]) cut(B, above, [[a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0]], 'cabin', { du: 80, dv: 100, roll: 0.5, flange: 0.5 });
  if (front) B.add(sweep(bar(34, 16, 5), [V3(1046, 1412, 0), V3(1790, 1416, 0)], { up: [0, 1, 0] }), 'cabin');
  for (const [x, z] of [[1100, 40], [1100, -40], [1100, 470], [1100, -470], [1750, 60], [1750, -60], [1750, 500], [1750, -500], [1850, 300], [1850, -300]].filter(([x]) => (x < 1800) === front)) { B.add(roundBox(76, 18, 40, 8, 3).translate(x, 1396 - 24 * (z / 600) ** 2, z), 'cabin'); B.add(facing(lathe([[[15, 0], [15, 5], [12, 7], [9, 6]]], { segs: fewer(28, 12) }), 3, 12).rotateX(Math.PI / 2).translate(x + 16, 1388 - 24 * (z / 600) ** 2, z), 'accent'); B.add(roundBox(52, 9, 20, 4, 2).translate(x - 8, 1386 - 24 * (z / 600) ** 2, z), 'cabin'); }
}
export function buildHeader(B) {
  // visors, folded up
  const visor = [[1022, 112, 26], [1022, 500, 40], [1064, 520, 30], [1186, 512, 34], [1186, 112, 26]]; for (const s of [1, -1]) { const g = plate(visor.map(([x, z, r]) => [x, z, r]), 17, { e: 7, n: 3, back: true }).rotateX(Math.PI / 2); B.add((s > 0 ? g : mirrorZ(g)).rotateZ(0.12).translate(7, 1204, 0), 'headliner'); B.add(roundBox(26, 5, 74, 2, 1).translate(1156, 1325, s * 270), 'paper'); B.add(roundBox(6, 5.6, 74, 1, 1).translate(1172, 1327, s * 270), 'ochre'); B.add(tube([[1048, 1336, s * 500], [1048, 1336, s * 552]], 6, { n: 10 }), 'cabin'); }
  // overhead console [R]: six switches, speaker, two lamps
  const m = new THREE.Matrix4().makeBasis(V3(0, 0, -1), V3(0.94, 0.34, 0).normalize(), V3(0.34, -0.94, 0).normalize()).setPosition(1118, 1330, 0), put = putter(B, m), O = [[-84, -98, 30], [84, -98, 30], [104, -40, 50], [86, 96, 34], [-86, 96, 34], [-104, -40, 50]];
  put(plate(O, 34, { e: 9, n: 3 }), 'cabin', 0, 0, -28); put(plate(O.map(([x, y, r]) => [x * 0.84, y * 0.86, r * 0.8]), 3, { e: 1.4, n: 2 }), 'deck', 0, 0, 5); put(plate(box(-66, 66, 14, 62, 8), 2, { e: 0.8, n: 1 }), 'cabin', 0, 0, 7.4); if (fine()) put(roundBox(168, 1, 0.8, 0.3, 1), 'dark', 0, 2, 8);
  for (let i = 0; i < 6; i++) { const x = -52 + i * 20.8; put(roundBox(19, 26, 12, 3, 2).rotateX(0.25), 'piano', x, 36, 9); put(sign('aux' + (i + 1), 1.35).rotateX(0.25), 'signs', x, 44, 14.0); if (fine()) for (const k of [-1, 0, 1]) put(roundBox(14, 1.2, 1, 0.4, 1).rotateX(0.25), 'dark', x, 30 + k * 3, 15.2 - k * 0.8); }
  put(facing(lathe([[[14, 0], [14, 3], [11, 4], [0.4, 3.4]]], { segs: fewer(28, 12) }), 1, 0), 'cabin', -32, -16, 7.6); if (fine()) for (let i = 0; i < 4; i++) put(roundBox(9, 1.2, 1, 0.3, 1), 'dark', 40, -10 - i * 3, 8.2);
  put(plate(box(-78, 78, -52, -26, 7), 2.4, { e: 0.8, n: 1 }), 'piano', 0, -4, 7.4); for (const s of [-1, 1]) { put(plate(box(-15, 15, -10, 10, 3), 2.4, { e: 0.8, n: 1 }), 'paper', s * 58, -43, 9.4); if (fine()) for (const y of [-37, -49]) put(plate(box(-9, 9, -5, 5, 1.4), 1.4, { e: 0.4, n: 1 }), 'cabin', s * 30, y, 9.4); }
  put(plate([[-46, -8, 4], [46, -8, 4], [40, 8, 4], [-40, 8, 4]], 1.6, { e: 0.5, n: 1 }), 'piano', 0, -70, 7.6); put(sign('passenger', 1.5), 'signs', 0, -70, 9.8);
  // mirror on its foot [M]
  { const q = putter(B, facingBack(966, 1233, 17, -0.10, 0.10)); q(roundBox(222, 66, 26, 18, 4), 'cabin', 0, 0, -14); q(plate([[-105, -24, 14], [100, -27, 14], [105, 27, 12], [-103, 26, 14]], 1.6, { e: 0.5, n: 1 }), 'mirrorglass', 0, 0, -1.8); } B.add(roundBox(40, 92, 110, 14, 3).rotateZ(-0.68).translate(900, 1268, 0), 'cabin'); B.add(tube([[950, 1240, 12], [910, 1262, 4]], 11, { n: 14 }), 'cabin');
}

export function buildFloor(B) {
  // one rubber skin: toe board, foot wells, the step up to the sills; the tunnel under the console
  const Y = curve([[600, 344], [660, 286], [780, 152], [860, 118], [980, 110], [1200, 110], [1740, 116], [1900, 120], [2040, 126], [2080, 134], [2140, 146], [2200, 188], [2240, 216], [2320, 240], [2380, 334], [2440, 476], [2470, 482]]), at = (u, v, o) => { const x = -v, a = Math.abs(u), t = step(178, 143, a) * (1 - step(900, 700, x) * 0.2); o[0] = x; o[1] = Y(x) + Math.max(0, 238 - Y(x)) * step(632, 684, a) * step(860, 960, x) + 190 * t * (1 - step(2080, 2290, x)); o[2] = -u; return o; };
  cut(B, at, [[-766, -2460, 0], [766, -2460, 0], [766, -980, 0], [716, -880, 20], [712, -640, 0], [-712, -640, 0], [-716, -880, 20], [-766, -980, 0]], 'floor', { du: 44, dv: 44, fu: [[-660, 30, 6], [660, 30, 6], [-160, 22, 5], [160, 22, 5]], fv: [[-800, 90, 6]], roll: 1, flange: 1 });
  const lay = (P, m, t, o = {}) => B.add(drape(plate(P, t, { e: 0.8, n: 1, ...o }), at), m), mat = [[-600, -1190, 20], [-190, -1190, 20], [-190, -960, 40], [-300, -880, 30], [-600, -880, 20]], half = (P, s) => (s < 0 ? P : P.map(([x, y, r]) => [-x, y, r]).reverse()), rear = [[-600, -2030, 24], [-180, -2030, 24], [-180, -1850, 24], [-600, -1850, 24]];
  for (const s of [-1, 1]) for (const M of [mat, rear]) { lay(dense(half(M, s), 60), 'floor', 5, { e: 2, n: 2, holes: [half(M.map(([x, y, r]) => [-395 + (x + 395) * 0.93, (y - M[0][1]) * 0.88 + M[0][1] + 12, r * 0.7]), s)] }); if (detail.k > 0.3) for (const h of hatch(half(M.map(([x, y, r]) => [-395 + (x + 395) * 0.90, (y - M[0][1]) * 0.84 + M[0][1] + 16, r]), s), { pitch: 12, wide: 5, turn: s * 32 })) lay(h, 'floor', 3, { e: 1.2 }); }
  for (const s of [-1, 1]) { lay(plateRound(s * 530, -1150), 'cabin', 4); if (fine()) lay(plateRound(s * 230, -1110, 12), 'cabin', 7); }
  // sill plates with Ford Performance on them [M]
  for (const s of [-1, 1]) { const Q = new THREE.Matrix4().makeBasis(V3(s > 0 ? -1 : 1, 0, 0), V3(0, 0, s > 0 ? -1 : 1), V3(0, 1, 0)); void Q; const o = (g, m, y) => B.add(g.rotateX(-Math.PI / 2).rotateY(s > 0 ? Math.PI : 0).translate(1230, 238 + y, s * 722), m); o(plate(box(-250, 250, -30, 30, 10), 5, { e: 2, n: 2 }), 'cabin', 0); o(plate(box(-190, 190, -13, 13, 4), 2, { e: 0.8, n: 1 }), 'bright', 4.6); o(sign('sill', 1.28), 'signs', 7.4); }
  // the horse behind the console, and the hump it stands on
  B.add(roundBox(230, 210, 236, 40, 4).translate(1950, 100, 0), 'floor'); B.add(mark('HORSE', { size: 74, t: 1.4, e: 0.5, n: 1 }).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(1968, 205, 0), 'bright');
  // pedals: brake with its ribbed pad, throttle, foot rest [E]
  { const p = putter(B, facingBack(792, 236, 296, 0.5)); p(plate(box(-62, 62, -30, 30, 12), 12, { e: 4, n: 2 }), 'rubber'); for (let i = -2; i <= 2; i++) p(roundBox(108, 5, 5, 2, 1), 'floor', 0, i * 11, 12); p(tube([[0, 20, -4], [0, 190, -60]], 9, { n: 12 }), 'iron2'); } { const p = putter(B, facingBack(792, 218, 176, 0.55)); p(plate([[-25, -84, 12], [25, -84, 12], [22, 78, 14], [-22, 78, 14]], 12, { e: 4, n: 2 }), 'rubber'); for (let i = -5; i <= 4; i++) p(roundBox(38, 4, 5, 1.6, 1), 'floor', 0, i * 14, 12); } { const p = putter(B, facingBack(806, 214, 566, 0.7)); p(plate(box(-44, 44, -110, 110, 14), 16, { e: 5, n: 2 }), 'floor'); for (let i = -6; i <= 6; i++) p(roundBox(66, 6, 5, 2, 1), 'floor', 0, i * 14, 16); }
  for (const s of [1, -1]) B.add(roundBox(260, 640, 14, 6, 2).translate(780, 420, s * 714), 'cabin'); B.add(roundBox(20, 600, 1500, 6, 1).translate(648, 500, 0), 'floor');
  // under and behind the bench: the riser, the floor over the axle, the inner sides over the wheels; foot wells closed at the sills
  for (const s of [1, -1]) { const g = plate([[2196, 104, 0], [2480, 104, 0], [2480, 566, 0], [2446, 566, 0], [2424, 520, 40], [2322, 372, 60], [2258, 258, 40], [2214, 234, 0]], 8, { e: 1.5, n: 1, back: true }).translate(0, 0, 714); B.add(s > 0 ? g : mirrorZ(g), 'cabin'); }      // the side of the well under the bench, behind the doorway's edge
  B.add(roundBox(350, 10, 1240, 4, 1).translate(2605, 482, 0), 'floor'); for (const s of [1, -1]) { { const g = plate([[2300, 380, 0], [2440, 380, 0], [2500, 440, 0], [2580, 510, 0], [2660, 560, 0], [2740, 590, 0], [2740, 886, 0], [2572, 886, 0], [2566, 715, 0], [2505, 555, 0], [2400, 425, 0]], 8, { e: 1, n: 1, back: true }).translate(0, 0, 752); B.add(s > 0 ? g : mirrorZ(g), 'cabin'); } B.add(roundBox(290, 12, 150, 5, 1).translate(2575, 484, s * 660), 'floor'); B.add(roundBox(330, 220, 14, 5, 1).translate(800, 190, s * 764), 'floor'); B.add(roundBox(330, 14, 90, 5, 1).translate(800, 112, s * 742), 'floor'); B.add(roundBox(14, 310, 150, 5, 1).translate(2690, 765, s * 634), 'cabin'); }
}
const plateRound = (u, v, r = 34) => circle(u, v, r, 28);

export function buildCargo(B) {
  // floor liner with its ribbed fields and the horse [R]; Ford's own figures: 43.1 in between the wheel houses, 29.4 in long
  const F = (u, v, o) => { o[0] = -v; o[1] = 488; o[2] = -u; return o; }, lay = (P, m, t, o = {}) => B.add(plate(P, t, { e: 1.6, n: 2, ...o }).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0, 488, 0), m); void F;
  lay(box(-560, 560, -3566, -2716, 20), 'floor', 5); lay(box(-548, 548, -3550, -2790, 30), 'floor', 14, { e: 4, holes: [box(-528, 528, -3530, -2806, 20)] }); if (detail.k > 0.3) { for (const s of [-1, 1]) for (const h of hatch(box(s > 0 ? 80 : -330, s > 0 ? 330 : -80, -3510, -2830, 4), { pitch: 13, wide: 5, turn: 90 * 0 + s * 24 })) lay(h, 'floor', 8, { e: 1.2, n: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lay(box(s * 440 - 70 + i * 40, s * 440 - 54 + i * 40, -3500, -2840, 7), 'floor', 10, { e: 3 }); } lay(box(-74, 74, -3510, -3370, 8), 'cabin', 7); B.add(mark('HORSE', { size: 96, t: 1.6, e: 0.5, n: 1 }).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(3484, 495, 0), 'bright');
  // sides over the wheels, up to the windows
  const T = twice(B), side = (u, v, o) => { o[0] = -u; o[1] = v; o[2] = 562 + 70 * step(560, 905, v); return o; }; cut(T, side, [[-3566, 484, 10], [-2676, 484, 10], [-2676, 916, 14], [-3540, 916, 30]], 'cabin', { du: 60, dv: 40, roll: 8, flange: 30 }); if (fine()) cut(T, (u, v, o) => { side(u, v, o); o[2] -= 1; return o; }, [[-3440, 620, 30], [-3120, 620, 30], [-3120, 800, 30], [-3400, 800, 30]], 'cabin', { du: 60, dv: 50, roll: 5, flange: 9 }); T.add(plate([[2660, -780, 0], [2900, -772, 0], [3200, -761, 0], [3400, -752, 0], [3520, -728, 20], [3560, -690, 20], [3560, -621, 4], [2660, -621, 4]], 13, { e: 4, n: 2, back: true }).rotateX(-Math.PI / 2).translate(0, 912, 0), 'cabin'); T.add(roundBox(50, 426, 170, 16, 2).translate(3560, 699, 640), 'cabin');
  // the gate from inside: pressed steel in the truck's colour, black covers with slots [R]
  const G = (u, v, o) => { o[0] = 3588 - 16 * step(500, 540, v) * step(930, 890, v) * step(640, 590, Math.abs(u)); o[1] = v; o[2] = u; return o; }; cut(B, G, [[-640, 470, 20], [640, 470, 20], [640, 930, 16], [-640, 930, 16]], 'paint', { du: 34, dv: 20, roll: 3 }); const on = (g, m) => B.add(drape(g, G), m), slots = (x0, x1, y0, y1, n, gap) => { const L = [], h = (y1 - y0) / n; for (let i = 0; i < n; i++) L.push([[x0, y0 + i * h, 2], [x1, y0 + i * h, 2], [x1, y0 + i * h + h - gap, 2], [x0, y0 + i * h + h - gap, 2]]); return L; };
  on(plate([[-560, 806, 16], [170, 806, 16], [190, 830, 10], [190, 890, 14], [-560, 890, 16]], 13, { e: 1.8, n: 2, holes: detail.k > 0.3 ? [...slots(-520, -300, 822, 874, 4, 6), ...slots(-280, -90, 822, 874, 4, 6), ...slots(-70, 150, 822, 874, 4, 6)] : [] }), 'cabin'); on(plate([[330, 520, 20], [500, 520, 20], [520, 560, 20], [520, 800, 20], [330, 852, 24]], 13, { e: 2, n: 2, holes: detail.k > 0.3 ? slots(362, 490, 556, 800, 13, 8) : [] }), 'cabin'); for (const x of [-420, -60]) for (const y of [590, 620]) on(plate(box(x - 150, x + 150, y - 8, y + 8, 7), 4, { e: 2, n: 1 }), 'paint'); on(plate(box(592, 624, 700, 770, 4), 10, { e: 2 }), 'iron2');
}

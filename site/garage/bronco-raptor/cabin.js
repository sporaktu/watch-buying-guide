// The inside as it shows through the glass: seats and headrests, steering wheel, dash, roll structure, door tops. Simple dark shapes. [E], set by Ford's side and front pictures.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, tube, roundBox, bend, sweep } from '../shapes.js';
import { roundPoly } from '../../watch3d/kit/geo.js';
import { Bag } from '../bag.js';
import { pod } from './side.js';
import * as D from './dims.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** One front seat about its own middle z: cushion, back with bolsters, headrest. */
function seat(B, x, y, z, w, m = 'seat') {
  const put = (g, k = m) => B.add(g.translate(x, y, z), k), half = w / 2;
  const cushion = [[-270, 60, 40], [-280, 130, 50], [-60, 128, 60], [220, 92, 40], [240, 10, 30], [-240, 0, 40]].map(([a, b, r]) => [-a - 40, b, r]);
  put(pod(cushion, -half, half, { r: 46, r0: 46, corner: 30, steps: 3, n: 3, mid: 3 }));
  const back = [[170, 80, 40], [250, 60, 40], [330, 360, 80], [372, 640, 60], [330, 680, 46], [286, 640, 50], [232, 330, 90]];
  put(pod(back, -half * 0.92, half * 0.92, { r: 60, r0: 60, corner: 30, steps: 3, n: 4, mid: 5, at: (t) => { const q = Math.abs(t - 0.5) * 2; return [1, 1 - 0.05 * q ** 3, -16 * q * q, 0]; } }));
  for (const s of [1, -1]) put(pod([[150, 130, 30], [240, 120, 30], [300, 380, 60], [320, 520, 30], [262, 520, 40], [196, 340, 60]], s > 0 ? half * 0.55 : -half * 0.98, s > 0 ? half * 0.98 : -half * 0.55, { r: 36, r0: 36, corner: 26, steps: 3, n: 3, mid: 2 }));
  put(pod([[318, 706, 26], [300, 780, 34], [322, 862, 36], [380, 866, 34], [402, 800, 36], [392, 716, 26]], -128, 128, { r: 44, r0: 44, corner: 30, steps: 3, n: 4, mid: 3 }));
  for (const s of [1, -1]) put(tube([[352, 640, s * 58], [354, 720, s * 58]], 7, { n: 10 }), 'chrome');
}
export function buildCabin(M) {
  const B = new Bag(M, 'cabin'), C = new Bag(M, 'door-cards');
  for (const z of [375, -375]) seat(B, 1310, 250, z, 520); for (const z of [400, 0, -400]) seat(B, 2150, 270, z, z ? 430 : 330);
  // dash: a pad across, the cluster's hood, the screen, grab handle; steering wheel and its column
  const pad = pod([[640, 700, 40], [650, 900, 40], [760, 924, 50], [930, 918, 40], [968, 880, 30], [960, 760, 40], [900, 640, 40]], -700, 700, { r: 40, r0: 40, corner: 30, n: 4, mid: 14 }); B.add(pad, 'seat');
  B.add(pod([[820, 900, 20], [830, 968, 30], [900, 990, 26], [972, 978, 16], [978, 900, 12]], 200, 560, { r: 30, r0: 30, corner: 20, n: 4, mid: 5 }), 'seat'); B.add(roundBox(16, 170, 330, 8, 3).rotateZ(0.12).translate(966, 900, 0), 'gloss'); B.add(roundBox(130, 40, 420, 14, 3).translate(900, 940, -400), 'seat');
  const ring = bend(Array.from({ length: 25 }, (_, i) => [0, 186 * Math.cos(i / 24 * 2 * Math.PI), 186 * Math.sin(i / 24 * 2 * Math.PI)]), 10, 2), W = new THREE.Matrix4().makeRotationZ(0.42).setPosition(1092, 872, 380), P = Array.from({ length: 48 }, (_, i) => V3(0, 186 * Math.cos(i / 48 * 2 * Math.PI), 186 * Math.sin(i / 48 * 2 * Math.PI))); void ring;
  B.add(sweep(roundPoly([[-15, -15], [15, -15], [15, 15], [-15, 15]], 14, 4), P, { up: [1, 0, 0], closed: true }).applyMatrix4(W), 'seat'); B.add(roundBox(46, 120, 140, 22, 4).applyMatrix4(W), 'seat'); for (const a of [0, Math.PI, -Math.PI / 2]) B.add(roundBox(18, 34, 150, 8, 2).translate(0, 0, 110).rotateX(a).applyMatrix4(W), 'silver');
  B.add(tube([[1080, 866, 380], [900, 790, 380]], 38, { n: 18 }), 'seat');
  // console between the seats, door cards, floor behind
  B.add(roundBox(900, 330, 240, 40, 3).translate(1340, 440, 0), 'seat'); C.both(pod([[690, 120, 20], [690, 868, 14], [2540, 868, 14], [2540, 400, 20], [2320, 120, 20]], 772, 808, { r: 14, r0: 14, corner: 12, n: 2, mid: 2 }), 'seat'); B.add(roundBox(700, 10, 1400, 4, 1).translate(3080, 560, 0), 'seat'); B.both(roundBox(1000, 326, 50, 20, 2).translate(3060, 787, 730), 'seat');
  // roll structure: hoops at the doors and the back, rails along the roof, a bar across behind the front seats
  const pole = (L, r = 30) => B.both(tube(L, r, { r: 90, n: 16 }), 'seat');
  pole([[1040, 1328, 640], [1800, 1376, 640], [2560, 1376, 632], [3330, 1356, 610]], 28); pole([[1750, 100, 740], [1768, 880, 742], [1800, 1376, 640]], 34); pole([[2540, 420, 740], [2590, 920, 735], [2590, 1372, 632]], 34); pole([[2590, 1370, 632], [2900, 1200, 690], [3420, 930, 706], [3440, 640, 706]], 26);
  for (const x of [1800, 2590]) B.add(tube([[x, 1376, -650], [x, 1376, 650]], 30, { n: 16 }), 'seat');
  B.both(roundBox(150, 14, 520, 7, 3).rotateZ(0.2).translate(1120, 1344, 330), 'seat'); B.add(roundBox(26, 62, 230, 14, 4).rotateZ(-0.1).translate(1052, 1262, 0), 'gloss'); B.add(roundBox(70, 90, 130, 20, 3).translate(1010, 1320, 0), 'seat');
  B.add(plate([[-600, 0, 2.6], [600, 0, 2.6], [600, 6, 2.6], [-600, 6, 2.6]], 6, { e: 1.2, corner: 2 }).rotateY(-Math.PI / 2).translate(3500, 930, 0), 'seat');
  // the trim round each opening on the inside, which is why the clear part of a window is smaller than its glass
  const trimmed = (o, h, K = C) => { const g = plate(o, 26, { e: 6, corner: 20, n: 2, holes: [h], back: true }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + D.glassZ(p.getX(i), p.getY(i)) - 62); g.computeVertexNormals(); K.both(g, 'lined'); };
  trimmed([[770, 880], [1800, 880], [1800, 1350], [1080, 1350]], [[930, 892, 30], [1622, 892, 30], [1660, 1262, 40], [1190, 1262, 60]]);
  trimmed([[1720, 880], [2600, 880], [2600, 1350], [1720, 1350]], [[1870, 892, 30], [2330, 892, 40], [2440, 1000, 60], [2440, 1262, 40], [1880, 1262, 40]]);
  trimmed([[2640, 930], [3460, 930], [3420, 1360], [2640, 1360]], [[2800, 1010, 40], [3340, 1010, 40], [3320, 1290, 40], [2790, 1290, 40]], B);
  const G = B.done(); G.add(C.done()); return G;
}

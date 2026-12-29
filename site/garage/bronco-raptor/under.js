// What a low camera sees: frame, skid plates, arms, coil-over shocks, axles, shafts, tank, exhaust. Simple, but each in its own place. [R] and [E] off Ford's
// chassis pictures.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, tube, bolt, roundBox, geometry } from '../shapes.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { Bag, facing } from '../bag.js';
import * as D from './dims.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** A turned part [[r, h], ...] standing on a, pointing at b. */
function rod(run, a, b, segs = 28) { const g = facing(lathe([run], { segs }), (run[0][1] + run[run.length - 1][1]) / 2, 0), d = V3(...b).sub(V3(...a)); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.normalize())).translate(...a); }
const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const bar = (a, b, r, segs = 20) => rod([[0, 0], [r, 0], [r, len(a, b)], [0, len(a, b)]].flatMap((p, i, L) => (i && i < 3 ? [p, p] : [p])), a, b, segs);
function coil(a, b, r, wire, turns, n = 26) { const d = V3(...b).sub(V3(...a)), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.normalize()), P = []; for (let i = 0; i <= turns * n; i++) { const t = i / n * 2 * Math.PI; P.push(V3(r * Math.cos(t), r * Math.sin(t), L * i / (turns * n)).applyQuaternion(q).add(V3(...a))); } const ring = Array.from({ length: 9 }, (_, i) => [wire * Math.cos(i / 9 * 2 * Math.PI), wire * Math.sin(i / 9 * 2 * Math.PI)]); return sweep(ring, P, { up: d.toArray(), smooth: -1 }); }
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A coil-over shock from its lower eye to its top mount: black tube, red body rings, coil round the upper part, reservoir beside it. */
function shock(B, a, b, { coilFrom = 0.42, res = [90, 40, 0] } = {}) {
  const L = len(a, b), P = (t) => mix(a, b, t);
  B.both(rod([[0, 0], [16, 0], [22, 14], [36, 22], [38, 30]], a, b), 'under'); B.both(rod([[38, 0], [38, L * coilFrom - 24]], P(26 / L), b), 'gloss');
  for (const t of [0.12, coilFrom - 0.05]) B.both(rod([[38, 0], [41, 1], [41, 15], [38, 16]], P(t), b), 'fox'); B.both(rod([[38.6, 0], [38.6, L * 0.13]], P(0.2), b), 'silver');
  B.both(rod([[38, 0], [66, 3], [68, 12], [66, 22], [40, 26]], P(coilFrom), b), 'trim'); B.both(rod([[30, 0], [30, L * (0.93 - coilFrom)]], P(coilFrom), b), 'fox'); B.both(rod([[36, 0], [70, 2], [70, 16], [40, 26], [0, 26]], P(0.93), b), 'trim');
  B.both(coil(P(coilFrom + 0.05), P(0.94), 58, 8.5, 6), 'gloss');
  const c = P(0.14).map((v, i) => v + res[i]), d = P(0.5).map((v, i) => v + res[i]); B.both(rod([[0, 0], [24, 1], [29, 8], [29, len(c, d) - 8], [24, len(c, d)], [0, len(c, d)]], c, d), 'gloss'); B.both(rod([[29, 0], [31, 1], [31, 13], [29, 14]], mix(c, d, 0.84), d), 'fox');
}
export function buildUnder(M) {
  const B = new Bag(M, 'under');
  // frame: two rails that rise over the axles, and what ties them
  const rail = roundPoly([[-32, -58], [32, -58], [32, 58], [-32, 58]], 8, 2), path = [[-560, 150, 430], [-330, 130, 430], [-120, 118, 440], [420, 60, 470], [620, 30, 490], [2150, 30, 500], [2420, 110, 500], [2680, 208, 480], [3180, 208, 480], [3400, 120, 480], [3560, 110, 480]].map(p => V3(...p));
  B.both(sweep(rail, path, { up: [0, 1, 0] }), 'under');
  for (const [x, y] of [[640, 6], [1260, 6], [1980, 20], [2620, 200], [3360, 130]]) B.add(roundBox(90, 60, 960, 14, 2).translate(x, y, 0), 'under');
  // closed off above: engine bay, floor, wheel wells
  B.add(roundBox(1060, 8, 1240, 3, 1).translate(140, 330, 0), 'dark'); B.add(roundBox(1840, 10, 1560, 3, 1).translate(1560, 98, 0), 'dark'); B.add(roundBox(1200, 10, 1240, 3, 1).translate(3010, 400, 0), 'dark');
  B.add(roundBox(10, 560, 1600, 3, 1).translate(640, 370, 0), 'dark'); B.add(roundBox(10, 320, 1600, 3, 1).translate(2430, 250, 0), 'dark'); B.add(roundBox(10, 300, 1360, 3, 1).translate(3590, 440, 0), 'dark');
  // the wells: a round roof over each wheel and a wall inside it
  for (const [x, a0, a1, R, zin] of [[-10, 12, 146, 612, 500], [D.WHEELBASE - 8, 14, 176, 622, 500]]) {
    const n = 40, pos = [], nor = [], idx = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, c = Math.cos(a), q = Math.sin(a), r = R + (q > 0.7 ? 0 : 20 * (0.7 - q)); for (const z of [zin, 985]) { pos.push(x + r * c, r * q, z); nor.push(-c, -q, 0); } }
    for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } B.both(geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx), 'dark');
    const wall = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (x < 1000 ? i / 24 * 0.80 : i / 24); return [x + (R + 30) * Math.cos(a), (R + 30) * Math.sin(a), 0]; }); B.both(plate([...wall, [x - R - 30, 60, 0], [x + R + 30, 60, 0]].slice(0, -2).concat([]), 4, { corner: 0, n: 1 }).translate(0, 0, zin - 4), 'dark');
  }
  // skid plates under the engine, gearbox and transfer case, tank
  const skid = (x0, x1, y0, y1, w) => { const g = plate([[x0, -w, 30], [x1, -w * 0.9, 30], [x1, w * 0.9, 30], [x0, w, 30]], 7, { e: 3, corner: 20 }).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getX(i) - x0) / (x1 - x0); p.setY(i, p.getY(i) - 7 + D.lerp(y0, y1, t)); } g.computeVertexNormals(); return g; };
  B.add(skid(-150, 420, -112, -100, 330), 'steel'); B.add(skid(440, 1150, -98, -78, 300), 'steel'); B.add(skid(1170, 1720, -76, -62, 330), 'under');
  for (const x of [-90, 360, 520, 1080]) for (const z of [250, -250]) B.add(bolt(10, 6, { sides: 6 }).rotateX(Math.PI / 2).translate(x, -106 + 0.028 * (x + 150), z), 'gloss');
  B.add(roundBox(760, 190, 300, 60, 4).translate(2090, -10, -300), 'under'); B.add(roundBox(520, 210, 420, 60, 3).translate(80, 40, 0), 'iron'); B.add(roundBox(900, 200, 300, 70, 3).translate(820, 30, 0), 'iron');
  // front: lower and upper arms, knuckle, half shafts, steering rods, stabilizer, shocks
  const arm = (P, t, m = 'under') => B.both(plate(P, t, { e: 10, corner: 26, n: 3, back: true }).rotateX(-Math.PI / 2), m);
  { const lower = plate([[-230, -420, 30], [-150, -420, 30], [-60, -560, 60], [-46, -790, 20], [46, -790, 20], [70, -560, 60], [250, -420, 30], [330, -420, 30], [90, -830, 40], [-60, -840, 40]].map(([x, y, r]) => [x, y, r]), 54, { e: 12, corner: 20, n: 3, back: true }).rotateX(-Math.PI / 2), p = lower.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 60 - (p.getZ(i) - 420) * 0.19); lower.computeVertexNormals(); B.both(lower, 'under'); }
  void arm; B.both(tube([[-120, 246, 440], [-40, 262, 640], [0, 250, 760], [60, 262, 640], [170, 246, 440]], 21, { r: 60 }), 'under'); B.both(roundBox(120, 330, 70, 22, 3).translate(0, 60, 770), 'iron'); B.both(bar([0, 0, 330], [0, 0, 780], 24), 'under');
  for (const [z, r] of [[350, 58], [372, 50], [394, 55], [416, 46], [438, 50], [640, 44], [662, 50], [684, 46], [706, 54]]) B.both(bar([0, 0, z], [0, 0, z + 16], r, 28), 'rubber');
  B.both(bar([-190, 20, 300], [-170, 8, 720], 13), 'iron'); B.add(tube([[-330, 150, -700], [-330, 60, -420], [-330, 60, 420], [-330, 150, 700]], 17, { r: 80 }), 'under');
  shock(B, [30, -78, 690], [70, 430, 520], { res: [130, 30, 30] });
  // rear: axle tube, its differential, trailing arms, track bar, stabilizer, shocks
  const X = D.WHEELBASE; B.add(bar([X, 0, -800], [X, 0, 800], 47, 36), 'under'); B.both(bar([X, 0, 690], [X, 0, 780], 84, 36), 'under');
  { const o = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [138 * Math.cos(a), 152 * Math.sin(a), 24]; }); B.add(plate(o, 74, { e: 26, corner: 20, n: 5 }).rotateY(Math.PI / 2).translate(X + 46, 0, 20), 'silver'); B.add(plate(o.map(([x, y]) => [x * 1.12, y * 1.1, 24]), 18, { e: 4, corner: 20 }).rotateY(Math.PI / 2).translate(X + 36, 0, 20), 'silver'); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 2 * Math.PI; B.add(bolt(8, 6).rotateY(Math.PI / 2).translate(X + 53, 152 * Math.sin(a), 20 + 140 * Math.cos(a)), 'iron'); } for (const z of [-46, -23, 0, 23, 46]) B.add(roundBox(10, 190, 7, 3, 1).translate(X + 119, 0, 20 + z), 'silver'); B.add(roundBox(230, 230, 230, 70, 4).translate(X - 60, 0, 20), 'silver'); }
  B.both(sweep(roundPoly([[-22, -34], [22, -34], [22, 34], [-22, 34]], 10, 3), [V3(2260, -40, 560), V3(2600, -66, 590), V3(X, -70, 610)], { up: [0, 1, 0] }), 'under'); B.both(facing(lathe([[[0, 34], [26, 34], [46, 30], [50, 20], [50, -20], [46, -30], [26, -34], [0, -34]]], { segs: 32 }), 0, 0).translate(2240, -52, 580), 'under'); B.both(facing(lathe([[[0, 37], [24, 37], [24, 34]]], { segs: 24 }), 20, 0).translate(2240, -52, 580), 'steel');
  B.add(bar([X + 130, 92, 470], [X + 130, 4, -610], 16), 'under'); B.add(tube([[2620, 60, -560], [3120, 40, -560], [3150, 40, -500], [3150, 40, 500], [3120, 40, 560], [2620, 60, 560]], 14, { r: 60 }), 'under');
  shock(B, [X + 40, -50, 640], [X - 40, 460, 560], { res: [-110, 60, -10] });
  // shafts, exhaust with its muffler, brake lines left out
  B.add(bar([1500, 20, 40], [X - 170, 4, 20], 42, 28), 'under'); B.add(bar([200, -10, -150], [1200, 10, -180], 28), 'under');
  B.add(tube([[620, -10, 210], [1240, -16, 230], [1500, -20, 250]], 34, { r: 60 }), 'steel'); B.add(tube([[620, -10, -40], [1100, -16, 130], [1500, -20, 160]], 34, { r: 60 }), 'steel');
  B.add(roundBox(560, 150, 300, 60, 5).translate(1770, -4, 210), 'steel'); for (const [z, e] of [[300, 398], [200, 318]]) B.add(tube([[2040, 0, z], [2420, 40, z + 40], [2700, 215, 330 + (e - 318) * 0.8], [3180, 215, 300 + (e - 318)], [3440, 8, e]], 32, { r: 120, n: 16 }), 'steel');
  return B.done();
}

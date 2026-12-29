// What a low camera sees: frame, skid plates, arms, coil-over shocks, axles, shafts, tank, exhaust. Simple, but each in its own place. [R] and [E] off Ford's
// chassis pictures.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, tube, bolt, roundBox, geometry, loft, twoFaced } from '../shapes.js';
import { fair } from './body.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { Bag, facing, dense, circle } from '../bag.js';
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
  B.add(roundBox(1060, 8, 1240, 3, 1).translate(140, 330, 0), 'dark'); B.add(roundBox(1720, 10, 1700, 3, 1).translate(1560, 98, 0), 'dark'); B.add(roundBox(1200, 10, 1240, 3, 1).translate(3010, 400, 0), 'dark');
  B.add(roundBox(10, 560, 1600, 3, 1).translate(640, 370, 0), 'dark'); B.add(roundBox(10, 320, 1600, 3, 1).translate(2430, 250, 0), 'dark'); B.add(roundBox(10, 300, 1360, 3, 1).translate(3590, 440, 0), 'dark');
  // the wheel arches' liners: from the flare's lip in over the wheel to the frame, so that a flare is closed behind and an arch has a roof
  for (const [F, before, after, mid] of [[D.FLARE_F, [[-452, 60], [-452, 240], [-446, 400]], [[568, 140], [574, 120]], -10], [D.FLARE_R, [[2392, -20], [2394, 60]], [[3560, 300]], D.WHEELBASE - 8]]) {
    const P = fair([...before, ...F.lip, ...after], 90), n = P.length - 1, out = (x) => F.out(Math.max(F.out.from ?? -430, Math.min(x, 3540))), pos = [], nor = [], idx = [];
    const near = (x) => F === D.FLARE_R ? 0.35 + 0.65 * D.smooth(2420, 2620, x) : 1, S = [[-9, -5], [-12, 14], [-58, 27], [-130, 40], [-250, 46], [-470, 46], [-560, 30], [-575, -40]], m = S.length;       // [in from the lip, away from the wheel]
    for (let i = 0; i <= n; i++) { const p = P[i], q = P[Math.max(0, i - 1)], r = P[Math.min(n, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1, N = [-dy / l, dx / l], end = D.smooth(0, 60, Math.min(p[1] - 60, 200)); for (const [w, h] of S) { const k = w < -200 ? 1 : 0.35 + 0.65 * end; pos.push(p[0] + N[0] * h * k * near(p[0]), p[1] + N[1] * h * k * near(p[0]), Math.max(490, (F === D.FLARE_F && p[0] < -380 ? D.lerp(872, out(p[0]), D.smooth(405, 452, p[1])) : out(p[0])) + w - (1 - end) * 60 - (F === D.FLARE_F ? 0.0034 * Math.max(0, 105 - Math.hypot(p[0] - F.lip[0][0], p[1] - F.lip[0][1])) ** 2 + 20 * D.smooth(190, 120, Math.hypot(p[0] - F.lip[0][0], p[1] - F.lip[0][1])) : 0))); nor.push(0, 0, 0); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + 1, a + m + 1, a, a + m + 1, a + m); }
    const g = geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); B.both(twoFaced(g), 'liner');
    // the wall inside it, low enough to close the arch and high enough to leave the arms and shafts their way
    const wall = P.filter(p => p[1] > 150).map(p => { const d = Math.hypot(p[0] - mid, p[1]) || 1; return [p[0] + (p[0] - mid) / d * 40, p[1] + p[1] / d * 40, 0]; }); B.both(plate(wall, 6, { e: 0.5, corner: 0, n: 1, back: true }).translate(0, 0, 486), 'liner');
    // push pins that hold it
    for (let i = 14; i < n - 8; i += 11) { const p = P[i], q = P[i - 1], r = P[i + 1], l = Math.hypot(r[0] - q[0], r[1] - q[1]), N = new THREE.Vector3((r[1] - q[1]) / l, -(r[0] - q[0]) / l, 0); for (const w of [-96, -330]) { const h = w < -200 ? 45 : 34, g = bolt(10, 3, { sides: 16, socket: 3 }).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), N)); B.both(g.translate(p[0] - N.x * h, p[1] - N.y * h, out(p[0]) + w), 'under'); } }
  }
  // the flaps: mouldings that grow out of the flare's inner edge and hang behind the tire
  const flap = (L) => B.both(loft(L.map(([y, xf, xb, zi, zo, dy = 0]) => [[xf, y, zi], [xf, y + dy, zo], [xb, y + dy, zo], [xb, y, zi]]), { r: 9 }), 'trim');
  // front: a sheet that hangs behind the tire, its outer corner cut away; rear: a thicker moulding that follows the tire, and turns in at its foot [R]
  flap([[470, 396, 412, 900, 1040], [400, 440, 456, 860, 1036], [300, 504, 520, 780, 1030], [200, 560, 578, 720, 1016], [150, 586, 604, 706, 990], [100, 604, 620, 700, 958], [50, 616, 630, 698, 926], [0, 624, 637, 698, 894], [-28, 628, 640, 700, 872]]);
  flap([[560, 3230, 3250, 1030, 1066], [520, 3240, 3264, 1010, 1068], [460, 3282, 3310, 990, 1068], [398, 3322, 3356, 968, 1066, 0], [330, 3364, 3412, 948, 1070, 4], [245, 3416, 3470, 926, 1076, 8], [175, 3458, 3508, 912, 1062, 10], [139, 3486, 3526, 906, 1024, 12], [118, 3504, 3532, 908, 968, 14]]);
  // skid plates under the engine, gearbox and transfer case, tank
  const skid = (x0, x1, y0, y1, w) => { const g = plate([[x0, -w, 30], [x1, -w * 0.9, 30], [x1, w * 0.9, 30], [x0, w, 30]], 7, { e: 3, corner: 20 }).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getX(i) - x0) / (x1 - x0); p.setY(i, p.getY(i) - 7 + D.lerp(y0, y1, t)); } g.computeVertexNormals(); return g; };
  B.add(skid(-150, 420, -112, -100, 330), 'steel'); B.add(skid(440, 1150, -98, -78, 300), 'steel'); B.add(skid(1170, 1720, -76, -62, 330), 'under');
  for (const x of [-90, 360, 520, 1080]) for (const z of [250, -250]) B.add(bolt(10, 6, { sides: 6 }).rotateX(Math.PI / 2).translate(x, -106 + 0.028 * (x + 150), z), 'gloss');
  B.add(roundBox(760, 190, 300, 60, 4).translate(2090, -10, -300), 'under'); B.add(roundBox(520, 210, 420, 60, 3).translate(80, 40, 0), 'iron'); B.add(roundBox(900, 200, 300, 70, 3).translate(820, 30, 0), 'iron');
  // front: lower and upper arms, knuckle, half shafts, steering rods, stabilizer, shocks
  const arm = (P, t, m = 'under') => B.both(plate(P, t, { e: 10, corner: 26, n: 3, back: true }).rotateX(-Math.PI / 2), m);
  // the lower arm is a forging: two legs that meet at the ball joint, a raised rim round a sunk web, a boss where the shock stands
  {
    const fall = (z) => -60 - (z - 420) * 0.19, lay = (g) => { g.rotateX(-Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + fall(q.getZ(i))); g.computeVertexNormals(); return g; };
    const O = [[-222, -418, 26], [-150, -418, 26], [-92, -560, 70], [40, -640, 60], [200, -540, 60], [252, -418, 26], [326, -418, 26], [250, -600, 90], [104, -770, 60], [46, -838, 34], [-46, -838, 34], [-104, -770, 60], [-176, -600, 90]];
    B.both(lay(plate(dense(roundPoly(O, 20, 4).map(q => [...q, 0]), 40), 26, { e: 7, corner: 0, n: 3, back: true })), 'alloy');
    const mid = (a, b, w0, w1) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), n = [-dy / l, dx / l]; return dense([[a[0] + n[0] * w0, a[1] + n[1] * w0, 8], [a[0] - n[0] * w0, a[1] - n[1] * w0, 8], [b[0] - n[0] * w1, b[1] - n[1] * w1, 8], [b[0] + n[0] * w1, b[1] + n[1] * w1, 8]], 40); };
    for (const [a, b] of [[[-188, -440], [-128, -640]], [[-128, -640], [-10, -800]], [[290, -440], [200, -610]], [[200, -610], [10, -800]]]) B.both(lay(plate(mid(a, b, 9, 11), 48, { e: 6, corner: 6, n: 3, back: true }).translate(0, 0, -11)), 'alloy');
    for (const [x, y, r, h] of [[0, -806, 44, 58], [40, -690, 50, 46]]) B.both(lay(plate(circle(x, y, r, 36), h, { e: 7, corner: 0, n: 3, back: true }).translate(0, 0, -14)), 'alloy');
    for (const [x, y] of [[0, -806], [40, -690]]) B.both(bolt(17, 12, { sides: 6 }).rotateX(Math.PI / 2).translate(x, fall(-y) - 13, -y), 'satin');
    for (const x of [-186, 290]) B.both(bar([x - 46, fall(424) + 12, 424], [x + 46, fall(424) + 12, 424], 34, 28), 'rubber');
  }
  void arm; B.both(tube([[-120, 246, 440], [-40, 262, 640], [0, 250, 760], [60, 262, 640], [170, 246, 440]], 21, { r: 60 }), 'alloy'); B.both(roundBox(120, 330, 70, 22, 3).translate(0, 60, 770), 'alloy'); B.both(bar([0, 0, 330], [0, 0, 780], 24), 'under');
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

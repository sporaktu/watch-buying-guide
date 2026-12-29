// What a low camera sees: frame, skid plates, arms, coil-over shocks, axles, shafts, tank, exhaust. Simple, but each in its own place. [R] and [E] off Ford's
// chassis pictures.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, tube, bolt, bend, roundBox, geometry, loft, twoFaced } from '../shapes.js';
import { fair } from './body.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { Bag, facing, dense, circle } from '../bag.js';
import { mirrorZ } from '../panel.js';
import { mark } from '../marks.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** A turned part [[r, h], ...] standing on a, pointing at b. */
function rod(run, a, b, segs = 28) { const g = facing(lathe([run], { segs: fewer(segs, 8) }), (run[0][1] + run[run.length - 1][1]) / 2, 0), d = V3(...b).sub(V3(...a)); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.normalize())).translate(...a); }
const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const bar = (a, b, r, segs = 20) => rod([[0, 0], [r, 0], [r, len(a, b)], [0, len(a, b)]].flatMap((p, i, L) => (i && i < 3 ? [p, p] : [p])), a, b, segs);
function coil(a, b, r, wire, turns, n0 = 26) { const n = fewer(n0, 12); const d = V3(...b).sub(V3(...a)), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.normalize()), P = []; for (let i = 0; i <= turns * n; i++) { const t = i / n * 2 * Math.PI; P.push(V3(r * Math.cos(t), r * Math.sin(t), L * i / (turns * n)).applyQuaternion(q).add(V3(...a))); } const ring = Array.from({ length: 7 }, (_, i) => [wire * Math.cos(i / 7 * 2 * Math.PI), wire * Math.sin(i / 7 * 2 * Math.PI)]); return sweep(ring, P, { up: d.toArray(), smooth: -1 }); }
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A coil-over shock from its lower eye to its top mount: black tube, red body rings, coil round the upper part, reservoir beside it. */
function shock(B, a, b, { coilFrom = 0.42, res = [90, 40, 0] } = {}) {
  const L = len(a, b), P = (t) => mix(a, b, t);
  B.both(rod([[0, 0], [16, 0], [22, 14], [36, 22], [38, 30]], a, b), 'under'); B.both(rod([[38, 0], [38, L * coilFrom - 24]], P(26 / L), b), 'gloss');
  for (const t of [0.12, coilFrom - 0.05]) B.both(rod([[38, 0], [41, 1], [41, 15], [38, 16]], P(t), b), 'fox'); B.both(rod([[38.6, 0], [38.6, L * 0.13]], P(0.2), b), 'gloss');
  B.both(rod([[38, 0], [66, 3], [68, 12], [66, 22], [40, 26]], P(coilFrom), b), 'trim'); B.both(rod([[30, 0], [30, L * (0.93 - coilFrom)]], P(coilFrom), b), 'fox'); B.both(rod([[36, 0], [70, 2], [70, 16], [40, 26], [0, 26]], P(0.93), b), 'trim');
  B.both(coil(P(coilFrom + 0.05), P(0.94), 57, 11, 5), 'gloss');
  // the label: a black band with a grey foot, FOX in orange on it, twice round
  { const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(...b).sub(V3(...a)).normalize()), o = P(0.2), h = L * 0.13; B.both(rod([[38.9, 0], [38.9, h * 0.24]], P(0.2), b), 'grey');
    for (const other of [0, 1]) for (const turn of [0, 1]) for (const g0 of mark('FOX', { size: h * 0.30, t: 0.7, e: 0.2, n: 1 })) { const g = other ? mirrorZ(g0).rotateY(Math.PI) : g0, p = g.attributes.position, n = g.attributes.normal, v = V3(0, 0, 0); for (let i = 0; i < p.count; i++) { const w = turn * Math.PI + p.getX(i) / 39, r = 38.9 + p.getZ(i), y = p.getY(i) + h * 0.42; v.set(r * Math.cos(w), r * Math.sin(w), y).applyQuaternion(q); p.setXYZ(i, v.x + o[0], v.y + o[1], v.z + o[2]); v.set(n.getZ(i) * Math.cos(w) - n.getX(i) * Math.sin(w), n.getZ(i) * Math.sin(w) + n.getX(i) * Math.cos(w), n.getY(i)).applyQuaternion(q); n.setXYZ(i, v.x, v.y, v.z); } B.add(other ? mirrorZ(g) : g, 'fox'); } }
  const c = P(0.14).map((v, i) => v + res[i]), d = P(0.5).map((v, i) => v + res[i]); B.both(rod([[0, 0], [24, 1], [29, 8], [29, len(c, d) - 8], [24, len(c, d)], [0, len(c, d)]], c, d), 'gloss'); B.both(rod([[29, 0], [31, 1], [31, 13], [29, 14]], mix(c, d, 0.84), d), 'fox');
}
export function buildUnder(M) {
  // what hangs between the frame rails, below the floor: from above nobody sees it
  const B = new Bag(M, 'under', { name: 'under-middle', holds: (b, z) => z < 480 && b.max.y < (b.min.x > 2450 || b.max.x < 620 ? 325 : 92), seen: (p) => p.y - 300 < 0.30 * Math.hypot(p.x - 1500, p.z) }), W = new Bag(M, 'splash');      // W: the wall before each front tire, which goes with Ford's own bumper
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
    const g = geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); const low = (i) => F === D.FLARE_F && pos[3 * i] < -380 && P[Math.floor(i / m)][1] < 372, some = (is) => { const h = g.clone(), L = []; for (let i = 0; i < idx.length; i += 3) if (is === [0, 1, 2].every(k => low(idx[i + k]))) L.push(idx[i], idx[i + 1], idx[i + 2]); h.setIndex(L); return h; };
    B.both(twoFaced(some(false)), 'liner'); if (F === D.FLARE_F) W.both(twoFaced(some(true)), 'liner');
    // the wall inside it, low enough to close the arch and high enough to leave the arms and shafts their way
    const wall = P.filter(p => p[1] > 150).map(p => { const d = Math.hypot(p[0] - mid, p[1]) || 1; return [p[0] + (p[0] - mid) / d * 40, p[1] + p[1] / d * 40, 0]; }); B.both(plate(wall, 6, { e: 0.5, corner: 0, n: 1, back: true }).translate(0, 0, 486), 'liner');
    // push pins that hold it
    for (let i = 14; i < n - 8; i += 11) { const p = P[i], q = P[i - 1], r = P[i + 1], l = Math.hypot(r[0] - q[0], r[1] - q[1]), N = new THREE.Vector3((r[1] - q[1]) / l, -(r[0] - q[0]) / l, 0); for (const w of [-96, -330]) { const h = w < -200 ? 45 : 34, g = bolt(10, 3, { sides: 16, socket: 3 }).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), N)); (F === D.FLARE_F && p[0] < -380 && p[1] < 372 ? W : B).both(g.translate(p[0] - N.x * h, p[1] - N.y * h, out(p[0]) + w), 'under'); } }
  }
  // the flaps: mouldings that grow out of the flare's inner edge and hang behind the tire
  const flap = (L) => B.both(loft(L.map(([y, xf, xb, zi, zo, dy = 0]) => [[xf, y, zi], [xf, y + dy, zo], [xb, y + dy, zo], [xb, y, zi]]), { r: 9 }), 'trim');
  // front: a sheet that hangs behind the tire, its outer corner cut away; rear: a thicker moulding that follows the tire, and turns in at its foot [R]
  flap([[470, 396, 412, 900, 1040], [400, 440, 456, 860, 1036], [300, 504, 520, 780, 1030], [200, 560, 578, 720, 1016], [150, 586, 604, 706, 990], [100, 604, 620, 700, 958], [50, 616, 630, 698, 926], [0, 624, 637, 698, 894], [-28, 628, 640, 700, 872]]);
  flap([[560, 3230, 3250, 1030, 1066], [520, 3240, 3264, 1010, 1068], [460, 3282, 3310, 990, 1068], [398, 3322, 3356, 968, 1066, 0], [330, 3364, 3412, 948, 1070, 4], [245, 3416, 3470, 926, 1076, 8], [175, 3458, 3508, 912, 1062, 10], [139, 3486, 3526, 906, 1024, 12], [118, 3504, 3532, 908, 968, 14]]);
  // skid plates under the engine, gearbox and transfer case, tank
  const skid = (x0, x1, y0, y1, w) => { const g = plate([[x0, -w, 30], [x1, -w * 0.9, 30], [x1, w * 0.9, 30], [x0, w, 30]], 7, { e: 3, corner: 20, back: true }).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getX(i) - x0) / (x1 - x0); p.setY(i, p.getY(i) - 7 + D.lerp(y0, y1, t)); } g.computeVertexNormals(); return g; };
  B.add(skid(-150, 420, -112, -100, 330), 'steel'); B.add(skid(440, 1150, -98, -78, 300), 'steel'); B.add(skid(1170, 1720, -76, -62, 330), 'under');
  for (const x of [-90, 360, 520, 1080]) for (const z of [250, -250]) B.add(bolt(10, 6, { sides: 6 }).rotateX(Math.PI / 2).translate(x, -106 + 0.028 * (x + 150), z), 'gloss');
  B.add(roundBox(760, 190, 300, 60, 4).translate(2090, -10, -300), 'under'); B.add(roundBox(520, 210, 420, 60, 3).translate(80, 40, 0), 'iron'); B.add(roundBox(900, 200, 300, 70, 3).translate(820, 30, 0), 'iron');
  // front: lower and upper arms, knuckle, half shafts, steering rods, stabilizer, shocks
  const arm = (P, t, m = 'under') => B.both(plate(P, t, { e: 10, corner: 26, n: 3, back: true }).rotateX(-Math.PI / 2), m);
  // the lower arm is a forging: two legs that meet at the ball joint, a raised rim round a sunk web, a boss where the shock stands
  {
    const fall = (z) => -60 - (z - 420) * 0.19, lay = (g) => { g.rotateX(-Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + fall(q.getZ(i))); g.computeVertexNormals(); return g; };
    const S = roundPoly([[-17, -31, 6], [17, -31, 6], [24, -22, 5], [20, -14, 5], [18, 0, 8], [20, 14, 5], [24, 24, 5], [17, 31, 6], [-17, 31, 6], [-24, 24, 5], [-20, 14, 5], [-18, 0, 8], [-20, -14, 5], [-24, -22, 5]], 4, fewer(3, 1));
    for (const [L, k] of [[[[-186, 424], [-178, 500], [-140, 610], [-78, 712], [0, 806]], 0.34], [[[290, 424], [272, 510], [212, 612], [118, 712], [0, 806]], 0.5]]) {
      const X = D.spline(L.map(([x], i) => [i / 4, x])), Z = D.spline(L.map(([, z], i) => [i / 4, z])), n = fewer(22, 8);
      B.both(sweep(S, Array.from({ length: n + 1 }, (_, i) => V3(X(i / n), fall(Z(i / n)) + 10, Z(i / n))), { up: [0, 1, 0], smooth: 0.2, scale: (t) => 1.02 + k * Math.sin(Math.PI * t) ** 2 }), 'forging');
    }
    // the web between the legs, before the ball joint
    B.both(lay(plate(dense(roundPoly([[-92, -690, 30], [40, -650, 40], [128, -690, 30], [30, -800, 20], [-20, -800, 20]], 20, fewer(5, 3)).map(q => [...q, 0]), 30), 22, { e: 5, corner: 0, n: 3, back: true })), 'forging');
    for (const [x, y, r, h] of [[0, -806, 46, 58], [40, -690, 50, 46]]) { const w = fall(-y) - 14; B.both(rod([[0, 0], [r - 8, 0], [r - 3, 2], [r, 7], [r, h - 7], [r - 3, h - 2], [r - 8, h], [0, h]], [x, w, -y], [x, w + h, -y], 44), 'forging'); }
    for (const [x, y] of [[0, -806], [40, -690]]) B.both(bolt(17, 12, { sides: 6 }).rotateX(Math.PI / 2).translate(x, fall(-y) - 13, -y), 'satin');
    for (const x of [-186, 290]) B.both(bar([x - 46, fall(424) + 12, 424], [x + 46, fall(424) + 12, 424], 34, 28), 'rubber');
    // the arm closes round its bushes in an eye
    const eye = (x, y, z, r, w) => B.both(rod([[r * 0.72, 0], [r - 4, 0], [r - 1, 1.5], [r, 5], [r, w - 5], [r - 1, w - 1.5], [r - 4, w], [r * 0.72, w]], [x - w / 2, y, z], [x + w / 2, y, z], 36), 'forging');
    for (const x of [-186, 290]) eye(x, fall(424) + 12, 424, 47, 78); eye(-120, 246, 436, 39, 54); eye(170, 246, 436, 39, 54);
    // each leg's bush sits between two ears that come down from the frame, on a long bolt
    const ear = (x, y, z, r, up, zi, t = 9) => plate(dense(roundPoly([[-r, 0, 8], [-r * 0.7, -r * 0.8, r * 0.5], [r * 0.7, -r * 0.8, r * 0.5], [r, 0, 8], [r * 1.25, up, 6], [-r * 1.25, up, 6]], 8, fewer(4, 2)).map(q => [...q, 0]), 60), t, { e: 2, corner: 0, n: 2, back: true }).rotateY(Math.PI / 2).translate(x, y, z);
    for (const x of [-186, 290]) { const y = fall(424) + 12; for (const s of [-1, 1]) B.both(ear(x + s * 53 - 4.5, y, 424, 44, 150), 'gloss'); B.both(roundBox(124, 60, 190, 10, 3).translate(x, y + 126, 360), 'gloss'); B.both(rod([[0, 0], [14, 0], [14, 11], [0, 11]], [x + 58, y, 424], [x + 90, y, 424], 6), 'satin'); }
    for (const [x, s] of [[-120, -1], [170, 1]]) { B.both(rod([[0, 0], [27, 1], [30, 6], [30, 58], [27, 63], [0, 64]], [x - 32, 246, 436], [x + 60, 246, 436], 28), 'rubber'); for (const k of [-1, 1]) B.both(ear(x + k * 39 - 3.5, 246, 436, 34, -60, 0, 7).rotateX(0), 'gloss'); B.both(roundBox(100, 110, 60, 10, 3).translate(x, 236, 386), 'gloss'); B.both(rod([[0, 0], [12, 0], [12, 10], [0, 10]], [x + s * 43, 246, 436], [x + s * 80, 246, 436], 6), 'satin'); }
  }
  void arm; B.both(sweep(roundPoly([[-15, -24, 7], [15, -24, 7], [19, 0, 9], [15, 24, 7], [-15, 24, 7], [-19, 0, 9]], 5, fewer(3, 1)), bend([V3(-120, 246, 440), V3(-52, 262, 640), V3(0, 252, 770), V3(70, 262, 640), V3(170, 246, 440)], 60, fewer(10, 5)), { up: [0, 1, 0], smooth: 0.2 }), 'forging'); 
  { const upright = [[-52, -92, 26], [44, -96, 26], [60, -50, 30], [92, -12, 30], [90, 40, 30], [52, 84, 40], [34, 150, 40], [30, 214, 20], [34, 256, 16], [-34, 256, 16], [-34, 214, 20], [-44, 150, 40], [-70, 84, 40], [-96, 36, 30], [-92, -20, 30], [-62, -52, 24]];
    B.both(plate(dense(roundPoly(upright, 20, 4).map(p => [...p, 0]), 40), 52, { e: 12, corner: 0, n: 4, back: true, holes: [Array.from({ length: 28 }, (_, i) => [46 * Math.cos(i / 28 * 2 * Math.PI), 46 * Math.sin(i / 28 * 2 * Math.PI), 0])] }).translate(0, 0, 742), 'forging');
    B.both(plate([[-16, 96, 10], [16, 96, 10], [12, 226, 10], [-12, 226, 10]], 14, { e: 6, corner: 8, n: 3 }).translate(0, 0, 790), 'forging'); B.both(rod([[62, 0], [66, 8], [66, 60], [58, 70], [30, 72]], [0, 0, 736], [0, 0, 900], 40), 'iron');
    for (const [y, r] of [[262, 24], [-104, 30]]) { B.both(rod([[0, 0], [r, 2], [r + 4, 12], [r + 1, 26], [r - 8, 34], [r - 12, 44]], [0, y - 26, 762], [0, y + 60, 762]), 'rubber'); B.both(bolt(13, 12, { sides: 6 }).rotateX(-Math.PI / 2).translate(0, y + 20, 762), 'satin'); }
    for (const [x, y] of [[-66, 22], [66, 22], [-30, -66], [30, -66]]) B.both(bolt(10, 8, { sides: 6 }).translate(x, y, 794), 'satin');
    B.both(tube([[-20, 330, 470], [-40, 310, 560], [-110, 250, 640], [-120, 180, 700], [-96, 120, 760]], 7, { r: 60, n: 10 }), 'rubber'); B.both(tube([[60, 340, 470], [90, 260, 590], [110, 150, 690], [70, 70, 760]], 4.5, { r: 60, n: 8 }), 'rubber');
    for (const [x, y, z] of [[-24, 326, 480], [-116, 222, 664]]) B.both(roundBox(26, 20, 26, 5, 2).translate(x, y, z), 'iron'); }
  for (let k = 0; k < 9; k++) B.both(rod([[34 - k * 1.8, 0], [40 - k * 2.1, 5], [40 - k * 2.1, 9], [32 - k * 1.8, 14]], [-190 + k * 0.7, 20 - k * 0.4, 300 + k * 14], [-170, 8, 720]), 'rubber'); B.both(rod([[17, 0], [17, 34]], [-182, 15, 470], [-170, 8, 720], 6), 'steel'); B.both(bar([0, 0, 330], [0, 0, 780], 24), 'under');
  // the shaft's two boots: ribbed rubber cones held by bands
  const boot = (z0, z1, r0, r1, n) => { const P = [[r0 - 6, 0], [r0, 1]], L = Math.abs(z1 - z0); for (let k = 0; k < n; k++) for (const [t, d] of [[0.12, 0], [0.38, 7], [0.62, 7], [0.9, 0]]) P.push([D.lerp(r0, r1, (k + t) / n) + d - 3, 3 + (L - 6) * (k + t) / n]); P.push([r1, L - 1], [r1 - 6, L]); B.both(rod(P, [0, 0, z0], [0, 0, z1], 26), 'rubber'); for (const [z, r] of [[z0, r0], [z1, r1]]) { const s = z === z0 ? Math.sign(z1 - z0) : -Math.sign(z1 - z0); B.both(rod([[r - 2, 0], [r + 1.5, 0.5], [r + 1.5, 8], [r - 2, 8.5]], [0, 0, z + s * 2], [0, 0, z + s * 20], 26), 'steel'); } };
  boot(722, 610, 60, 30, 5); boot(346, 462, 60, 30, 5); B.both(rod([[0, 0], [58, 1], [62, 6], [62, 30], [56, 36]], [0, 0, 720], [0, 0, 760], 40), 'iron');
  B.both(bar([-190, 20, 300], [-170, 8, 712], 13), 'forging');
  // the steering rod's joint: a ball in a cup, its boot, and the knuckle's own arm that it holds
  B.both(rod([[0, 0], [20, 1], [25, 6], [25, 26], [21, 31], [0, 32]], [-170, -8, 728], [-170, 24, 728], 28), 'forging'); B.both(rod([[23, 0], [22, 8], [15, 18], [13, 22]], [-170, 24, 728], [-170, 50, 728], 24), 'rubber'); B.both(sweep(roundPoly([[-17, -13, 6], [17, -13, 6], [17, 13, 6], [-17, 13, 6]], 6, 3), [V3(-196, 58, 728), V3(-160, 58, 730), V3(-116, 50, 738), V3(-70, 34, 752)], { up: [0, 1, 0], smooth: 0.2 }), 'forging'); B.both(rod([[0, 0], [13, 0], [13, 13], [0, 13]], [-170, 71, 728], [-170, 90, 728], 6), 'satin'); B.add(tube([[-330, 150, -700], [-330, 60, -420], [-330, 60, 420], [-330, 150, 700]], 17, { r: 80 }), 'under');
  shock(B, [30, -78, 690], [70, 430, 520], { res: [130, 30, 30] });
  // rear: axle tube, its differential, trailing arms, track bar, stabilizer, shocks
  const X = D.WHEELBASE; B.add(bar([X, 0, -800], [X, 0, 800], 47, 36), 'under'); B.both(bar([X, 0, 690], [X, 0, 780], 84, 36), 'under');
  { const o = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [138 * Math.cos(a), 152 * Math.sin(a), 24]; }); B.add(plate(o, 74, { e: 26, corner: 20, n: 5 }).rotateY(Math.PI / 2).translate(X + 46, 0, 20), 'silver'); B.add(plate(o.map(([x, y]) => [x * 1.12, y * 1.1, 24]), 18, { e: 4, corner: 20 }).rotateY(Math.PI / 2).translate(X + 36, 0, 20), 'silver'); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 2 * Math.PI; B.add(bolt(8, 6).rotateY(Math.PI / 2).translate(X + 53, 152 * Math.sin(a), 20 + 140 * Math.cos(a)), 'iron'); } for (const z of [-46, -23, 0, 23, 46]) B.add(roundBox(10, 190, 7, 3, 1).translate(X + 119, 0, 20 + z), 'silver'); B.add(roundBox(230, 230, 230, 70, 4).translate(X - 60, 0, 20), 'silver'); }
  B.both(sweep(roundPoly([[-22, -34], [22, -34], [22, 34], [-22, 34]], 10, 3), [V3(2260, -40, 560), V3(2600, -66, 590), V3(X, -70, 610)], { up: [0, 1, 0] }), 'under'); B.both(facing(lathe([[[0, 34], [26, 34], [46, 30], [50, 20], [50, -20], [46, -30], [26, -34], [0, -34]]], { segs: fewer(32, 12) }), 0, 0).translate(2240, -52, 580), 'under'); B.both(facing(lathe([[[0, 37], [24, 37], [24, 34]]], { segs: fewer(24, 12) }), 20, 0).translate(2240, -52, 580), 'steel');
  B.add(bar([X + 130, 92, 470], [X + 130, 4, -610], 16), 'under'); B.add(tube([[2620, 60, -560], [3120, 40, -560], [3150, 40, -500], [3150, 40, 500], [3120, 40, 560], [2620, 60, 560]], 14, { r: 60 }), 'under');
  shock(B, [X + 40, -50, 640], [X - 40, 460, 560], { res: [-110, 60, -10] });
  B.both(plate(dense(roundPoly([[X - 96, 40, 20], [X + 66, 66, 24], [X + 92, 10, 24], [X + 66, -112, 24], [X - 20, -128, 24], [X - 104, -84, 24]], 20, 4).map(p => [...p, 0]), 40), 12, { e: 4, corner: 0, n: 2, back: true }).translate(0, 0, 588), 'under'); B.both(plate(dense(roundPoly([[X - 96, 40, 20], [X + 66, 66, 24], [X + 92, 10, 24], [X + 66, -112, 24], [X - 20, -128, 24], [X - 104, -84, 24]], 20, 4).map(p => [...p, 0]), 40), 12, { e: 4, corner: 0, n: 2, back: true }).translate(0, 0, 672), 'under');
  for (const [x, y] of [[X + 40, -50], [X, -96], [X + 60, 20]]) { B.both(rod([[0, 0], [15, 0], [15, 11], [0, 11]], [x, y, 684], [x, y, 800], 6), 'steel'); B.both(rod([[0, 0], [14, 0], [14, 12], [0, 12]], [x, y, 588], [x, y, 500], 6), 'steel'); }
  B.both(tube([[X + 60, 190, 480], [X + 120, 170, 560], [X + 130, 90, 640], [X + 80, 60, 730]], 7, { r: 60, n: 10 }), 'rubber'); B.add(tube([[X + 70, 150, -40], [X + 130, 160, 60], [X + 110, 70, 240], [X + 20, 54, 420]], 5, { r: 50, n: 8 }), 'rubber'); B.add(tube([[X + 70, 150, 30], [X + 126, 150, -80], [X + 100, 66, -260], [X + 20, 54, -420]], 5, { r: 50, n: 8 }), 'rubber');
  B.add(rod([[0, 0], [17, 0], [17, 9], [12, 12], [0, 12]], [X + 118, -40, -46], [X + 200, -40, -46], 24), 'iron');
  // shafts, exhaust with its muffler
  B.add(bar([1500, 20, 40], [X - 170, 4, 20], 42, 28), 'under'); B.add(bar([200, -10, -150], [1200, 10, -180], 28), 'under');
  B.add(tube([[620, -10, 210], [1240, -16, 230], [1500, -20, 250]], 34, { r: 60 }), 'steel'); B.add(tube([[620, -10, -40], [1100, -16, 130], [1500, -20, 160]], 34, { r: 60 }), 'steel');
  B.add(roundBox(560, 150, 300, 60, 5).translate(1770, -4, 210), 'steel'); for (const [z, e] of [[300, 398], [200, 318]]) B.add(tube([[2040, 0, z], [2420, 40, z + 40], [2700, 215, 330 + (e - 318) * 0.8], [3180, 215, 300 + (e - 318)], [3440, 8, e]], 32, { r: 120, n: 16 }), 'steel');
  const G = B.done(); G.add(W.done()); return G;
}

// The suspension kits, each on the truck's own links (gear.js): Eibach's front springs, RPG's collars, King's coil-overs. [R] off the makers' pictures and
// fitting instructions. How much each raises the truck is in LIFTS.
import * as THREE from '../../../watch3d/vendor/three.module.js';
import { linked } from '../gear.js';
import { frontShock, FOX_FRONT } from '../gear-front.js';
import { rearShock, FOX_REAR } from '../gear-rear.js';
import { FRONT as F, REAR as B } from '../rig.js';
import { V3, len, along, rod, crisp, bar, boss, ringOf, hex, eye, spring, wrap, flatBand, limb, smoothed, lay, plain } from '../../turned.js';
import { plate, tube, bend, geometry, roundBox } from '../../shapes.js';
import { fewer } from '../../detail.js';
import { LIFTS } from '../lifts.js';
import { RPG, KING, KING_WIDE, EIBACH, EIBACH_WIDE, traced } from './kit-marks.js';

const UP = { front: 0.595, rear: 0.97 };                       // how far the shock moves for a wheel's millimetre (rig.js)

function built(M, { gear }, kit, front, rear) { const G = new THREE.Group(); G.add(linked(M, gear, `${kit}-front`, 'front', front), linked(M, gear, `${kit}-rear`, 'rear', rear)); return G; }
/** Lays flat shapes on a tube so that they read right on both sides of the truck. */
function sticker(L, link, make, a, b, r, o = {}, sides = [1, -1]) { for (const k of sides) for (const [g, m] of make()) { if (k < 0) { const p = g.attributes.position, n = g.attributes.normal, I = g.index.array; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } wrap(g, a, b, r, o); L.one(k < 0 ? flipZ(g) : g, m, link, k); } }
const flipZ = (g) => { const h = g.clone(), p = h.attributes.position, n = h.attributes.normal, I = h.index.array; for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return h; };

/** Eibach E30-35-063-01-20: a pair of silver springs for the front, the mark printed on the wire of each. */
export function eibach(M, o) {
  const s0 = { coil: 'springsilver', wire: 8.4, r0: 57, r1: 69, turns: 8.2 };
  return built(M, o, 'eibach', (L) => {
    frontShock(L, s0); const a = F.shockFoot, b = F.shockHead, A = along(a, b, FOX_FRONT.seat + 30), C = along(a, b, len(a, b) - 40), l = len(A, C), s = spring(A, C, { ...s0, segs: 28, round: 9 });
    // the mark is printed along the wire, on the coil in the middle, on the side that looks out of the arch
    const z = V3(...C).sub(V3(...A)).normalize(), x = V3(1, 0, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), z)), y = z.clone().cross(x), a0 = Math.atan2(y.z, x.z) / (2 * Math.PI), u = 4 + ((a0 % 1) + 1) % 1, h = s.up(u), r = s0.r0 + (s0.r1 - s0.r0) * h / l, rise = (s.up(u + 0.05) - s.up(u - 0.05)) / (0.1 * 2 * Math.PI * r), size = 9.5;
    for (const k of [1, -1]) for (const g of traced(EIBACH, EIBACH_WIDE, size, 0, -size / 2, 0.3)) {
      const p = g.attributes.position, n = g.attributes.normal, I = g.index.array; if (k < 0) { for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
      for (let i = 0; i < p.count; i++) { const v = p.getY(i); p.setZ(i, p.getZ(i) - s0.wire + Math.sqrt(s0.wire ** 2 - v * v)); p.setY(i, v + rise * p.getX(i)); } wrap(g, A, C, r + s0.wire + 0.15, { up: h, turn: u * 2 * Math.PI, toward: x.toArray() }); L.one(k < 0 ? flipZ(g) : g, 'dark', ['f-shockLow', 'f-shockTop'], k, () => h / l);
    }
  }, (L) => rearShock(L));
}
const FLAG = (x, y, h) => { const w = h * 1.72, s = h / 13, L = [[flatBand([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), 'white']]; for (let i = 0; i < 13; i += 2) { const from = i > 5 ? x + w * 0.4 : x; L.push([flatBand([[from, y + i * s], [x + w, y + i * s], [x + w, y + (i + 1) * s], [from, y + (i + 1) * s]]).translate(0, 0, 0.12), 'flagred']); } L.push([flatBand([[x, y + 6 * s], [x + w * 0.4, y + 6 * s], [x + w * 0.4, y + h], [x, y + h]]).translate(0, 0, 0.18), 'flagblue']); if (fewer(4, 2) > 2) for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const u = x + w * 0.4 * (i + 0.5 + (j % 2 ? 0.25 : -0.05)) / 6.2, v = y + 6 * s + (j + 0.6) / 5.2 * 7 * s, d = h * 0.02; L.push([flatBand([[u - d, v], [u, v - d], [u + d, v], [u, v + d]]).translate(0, 0, 0.5), 'white']); } return L; };
/** RPG BRCA0041, 2.0 in.: a clamped collar under each front spring and over each rear one, black, with RPG and the flag on it. */
export function rpg(M, o) {
  const [f, r] = [LIFTS.rpg[0] * UP.front, LIFTS.rpg[1] * UP.rear], words = (h) => () => [...traced(RPG, 4.35, h, -h * 0.95, 0).map(g => [g, 'white']), ...FLAG(h * 1.42, 0, h)];
  const mark = (tall) => (L, link, a, b, up, radius) => { const h = Math.min(17, tall * 0.56); for (const turn of [-0.35, Math.PI - 0.35]) sticker(L, link, words(h), a, b, radius, { up: up + (tall - h) / 2, turn }); const q = along(a, b, up + tall / 2), s = 0.78 * radius; L.both(hex([q[0] - s, q[1], q[2] + radius * 0.62], [q[0] - s - 10, q[1], q[2] + radius * 0.62], 6, 5, { washer: 0 }), 'zincbolt', link); };
  return built(M, o, 'rpg', (L) => frontShock(L, { ring: f, ringMat: 'gearblack', mark: mark(f) }), (L) => rearShock(L, { ring: r, ringMat: 'gearblack', mark: mark(r) }));
}

/** King's reservoir from A (the block with the hose and the red knob) to C (the coned end); `out` the way its label looks. */
function reservoir(L, link, A, C, out, { port }) {
  const l = len(A, C), r = 40, on = (g, m) => L.both(g, m, link), n = fewer(44, 20), z = V3(...C).sub(V3(...A)).normalize(), x = V3(...out).addScaledVector(z, -V3(...out).dot(z)).normalize(), y = z.clone().cross(x);
  // the finned body: ribs that run along it and die away towards its ends
  const pos = [], idx = [], rows = [[0, 0], [6, 0], [34, 1], [l - 34, 1], [l - 6, 0], [l, 0]], ring = 2 * n; for (const [h, k] of rows) for (let i = 0; i < ring; i++) { const a = i / ring * 2 * Math.PI, R = r - 3.4 + (i & 1 ? 3.4 : 3.4 * (1 - k)) * (1 - (h < 1 || h > l - 1 ? 0.4 : 0)); const q = V3(...A).addScaledVector(z, h).addScaledVector(x, R * Math.cos(a)).addScaledVector(y, R * Math.sin(a)); pos.push(q.x, q.y, q.z); } for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < ring; i++) { const a = j * ring + i, b = j * ring + (i + 1) % ring; idx.push(a, b, b + ring, a, b + ring, a + ring); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); const h = g.toNonIndexed(); h.computeVertexNormals(); on(plain(h), 'steel'); }
  on(rod([[0, 0], [r - 3, 0], [r - 1, 2], [r - 1, 24], [r - 4, 27], [0, 27]], A, along(A, C, -30), 36), 'kingblue'); on(rod([[0, 0], [r - 3, 0], [r - 2, 8], [22, 14], [20, 26], [12, 30], [10, 46], [6, 50], [0, 50]], C, along(C, A, -50), 32), 'kingblue'); on(hex(along(C, A, -13), along(C, A, -26), 22, 12, { washer: 0 }), 'kingblue');
  // the knob on a side of the block, and the port for the hose
  const k0 = along(A, C, -26), pin = (d) => along(A, C, -26 - d); on(bar(k0, pin(8), 15, 18), 'steel'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = [x.x * Math.cos(a) + y.x * Math.sin(a), x.y * Math.cos(a) + y.y * Math.sin(a), x.z * Math.cos(a) + y.z * Math.sin(a)].map(v => v * 15); on(bar(pin(7).map((v, j) => v + q[j]), pin(22).map((v, j) => v + q[j]), 5.5, 10), 'kingred'); } on(boss(pin(7), pin(23), 16, 2, 24), 'kingred');
  on(limb([[along(A, C, -13), 24, 13], [port.map((v, i) => v + (along(A, C, -13)[i] - v) * 0.25), 17, 13]], { up: z.toArray(), r: 6 }), 'kingblue');
  // the label: silver frame, blue ground, the letters bare
  const w = Math.min(l - 52, 186), h = w / KING_WIDE; const f = (g, m, d) => [g.rotateZ(Math.PI / 2).translate(0, 0, d), m], m = l / 2;
  sticker(L, link, () => [f(flatBand([[-w / 2 - 4, -h / 2 - 5], [w / 2 + 4, -h / 2 - 5], [w / 2 + 4, h / 2 + 5], [-w / 2 - 4, h / 2 + 5]], 6), 'chromed', 0), f(flatBand([[-w / 2 - 1, -h / 2 - 2], [w / 2 + 1, -h / 2 - 2], [w / 2 + 1, h / 2 + 2], [-w / 2 - 1, h / 2 + 2]], 6), 'kinglabel', 0.25), ...traced(KING, KING_WIDE, h, 0, -h / 2, 0.4).map(g => f(g, 'chromed', 0.6))], A, C, r + 0.4, { up: m, toward: out });
}
/** A braided hose with a crimped fitting at each end. */
function hose(L, link, way) { const P = way.map(v => (v.toArray ? v.toArray() : v)), n = P.length, T = (a, b, d) => along(a, b, d); L.both(tube(P, 9, { r: 40, n: fewer(12, 7) }), 'gearrubber', link); L.both(rod([[0, -6], [10, -6], [13, 2], [13, 30], [11, 40], [0, 40]], P[0], P[1], 18), 'chromed', link); L.both(rod([[0, -6], [10, -6], [13, 2], [13, 30], [11, 40], [0, 40]], P[n - 1], P[n - 2], 18), 'chromed', link); L.both(hex(P[0], T(P[0], P[1], 14), 15, 12, { washer: 0 }), 'chromed', link); L.both(hex(P[n - 1], T(P[n - 1], P[n - 2], 14), 15, 12, { washer: 0 }), 'chromed', link); }
/** A cut bracket of bright plate: outline and windows in its own plane, laid at `at` with its two directions. */
function bracket(L, link, P, holes, at, u, v, t = 5) { const g = plate(P.map(p => [...p, 4]), t, { e: 0.8, corner: 3, n: 1, back: true, holes: holes.map(h => h.map(p => [...p, 3])) }), U = V3(...u).normalize(), W = U.clone().cross(V3(...v)).normalize(), V = W.clone().cross(U); g.applyMatrix4(new THREE.Matrix4().makeBasis(U, V, W).setPosition(...at)); L.both(g, 'chromed', link); }

/** King 3.0 with internal bypass and adjusters: 33700-122A in front, 33700-123A behind. */
export function king(M, o) {
  return built(M, o, 'king', (L) => {
    const a = F.shockFoot, b = F.shockHead, H = len(a, b), P = (d) => along(a, b, d), low = (g, m) => L.both(g, m, 'f-shockLow'), top = (g, m) => L.both(g, m, 'f-shockTop'), x = a[0], lift = LIFTS.king[0] * UP.front;
    { const e = eye([x - 27, a[1], a[2]], [x + 27, a[1], a[2]], 27); low(e.ring, 'kingblue'); low(e.rubber, 'steel'); low(e.sleeve, 'zincbolt'); }
    // the long foot with its cup for the spring, the rod and the rubber on it
    low(rod([[17, 20], [27, 26], [28, 34], [28, 60], [25, 68], [25, 196], [30, 212], [44, 226], [64, 244], [70, 250], [70, 262], [66, 264], [60, 256], [24, 254]], a, b, 44), 'kingblue'); low(bar(P(250), P(H - 136), 11, 18), 'chromed'); low(rod([[12, 0], [24, 2], [28, 12], [22, 20], [26, 30], [20, 42], [12, 44]], P(256), b, 26), 'urethane');
    // the body: bright, threaded over its upper part, a blue cap below; the gold adjuster the spring stands under
    top(rod([[13, 0], [33, 1], [37, 5], [37, 26], [36, 28]], P(H - 244), b, 36), 'kingblue'); top(crisp([[36, 0], [36, 28]], P(H - 218), b, 36), 'chromed'); { const run = [], n = fewer(34, 8); for (let i = 0; i <= n; i++) { const h = 116 * i / n; run.push([36.9, h], [35.9, h + 58 / n]); } top(rod(run, P(H - 192), b, 30), 'chromed'); }
    const g = H - 92 - lift; top(crisp([[36, 0], [66, 0], [70, 3], [70, 19], [67, 22], [36, 22]], P(g), b, 48), 'kinggold'); for (let i = 0; i < 6; i++) { const d = i * Math.PI / 3, c = P(g + 11), q = V3(Math.cos(d), 0, Math.sin(d)); top(bar([c[0] + q.x * 69.4, c[1], c[2] + q.z * 69.4], [c[0] + q.x * 70.6, c[1], c[2] + q.z * 70.6], 4, 10), 'dark'); }
    const s = spring(P(262), P(g), { r0: 59, r1: 59, wire: 8.4, turns: 7.1, segs: 30, round: 10 }); L.both(s.g, 'kingspring', ['f-shockLow', 'f-shockTop'], s.at);
    // the cap: a blue drum under the tower's plate, King's name round it, three studs above
    top(rod([[36, 0], [41, 1], [43, 5], [43, 40], [56, 44], [58, 48], [58, 56], [0, 57]], P(H - 66), b, 40), 'kingblue'); for (const turn of [0, Math.PI]) sticker(L, 'f-shockTop', () => [[flatBand([[-30, 0], [30, 0], [30, 26], [-30, 26]]), 'kinglabel'], ...traced(KING.slice(0, 40).filter(p => p.o.every(q => q[1] > 0.45)), KING_WIDE, 28, 0, -9, 0.4).map(q => [q.translate(0, 0, 0.35), 'chromed'])], a, b, 43.1, { up: H - 58, turn });
    // the reservoir lies under the frame's end, ahead of the arm, on a bracket from the cross member's bolts [King's instructions, step 17]
    const A = [-318, 24, 500], C = [-318, 24, 262], q = P(H - 52); reservoir(L, 'frame', A, C, [-1, 0.12, 0], { port: [-284, 62, 512] });
    hose(L, 'frame', bend([[q[0] - 46, q[1] - 6, q[2] - 6, 0], [-196, 484, 530, 40], [-270, 452, 538, 40], [-292, 200, 530, 60], [-284, 74, 512, 0]], 40, 6));
    bracket(L, 'frame', [[0, 0], [200, 0], [200, 20], [150, 26], [120, 62], [60, 62], [20, 26], [0, 22]], [[[70, 22], [110, 22], [96, 48], [76, 48]], [[30, 10], [60, 10], [60, 30]]], [-292, 66, 480], [0, 0, -1], [1, 0, 0]); for (const z of [452, 312]) L.both(roundBox(34, 18, 26, 3, 1).translate(-300, 60, z), 'chromed', 'frame');
  }, (L) => {
    const a = B.shockFoot, b = B.shockHead, H = len(a, b), P = (d) => along(a, b, d), low = (g, m) => L.both(g, m, 'r-shockLow'), top = (g, m) => L.both(g, m, 'r-shockTop'), lift = LIFTS.king[1] * UP.rear;
    low(rod([[0, -26], [22, -24], [27, -14], [27, 14], [24, 28], [24, 44]], a, b, 26), 'kingblue'); low(crisp([[24, 38], [60, 40], [66, 44], [66, 54], [24, 54]], a, b, 44), 'kingblue'); low(bar(P(40), P(H - 190), 11, 18), 'chromed'); low(rod([[12, 0], [24, 2], [28, 12], [22, 20], [26, 30], [20, 42], [12, 44]], P(58), b, 26), 'urethane');
    // the black guard that shields the rod from stones, tied to the foot
    { const c = P(120), n = fewer(9, 5), Q = Array.from({ length: n }, (_, i) => { const w = (i / (n - 1) - 0.5) * 1.9; return [-78 * Math.cos(w), 78 * Math.sin(w)]; }), pos = [], idx = []; for (const [h, k] of [[-70, 0.7], [-40, 1], [120, 1], [180, 0.75]]) for (const [u, v] of Q) { const m = P(120 + h); pos.push(m[0] + u, m[1], m[2] + v * k); } for (let j = 0; j < 3; j++) for (let i = 0; i < n - 1; i++) { const A0 = j * n + i; idx.push(A0, A0 + n, A0 + 1, A0 + 1, A0 + n, A0 + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); const back = g.clone(), I = back.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } back.computeVertexNormals(); { const p = back.attributes.position, m = back.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + 4 * m.getX(i), p.getY(i), p.getZ(i) + 4 * m.getZ(i)); } low(plain(g), 'gearblack'); low(plain(back), 'gearblack'); void c; }
    // the body and its thread, the slider between the two springs, the gold adjuster
    const from = 224; top(rod([[13, 0], [33, 1], [37, 5], [37, 26], [36, 28]], P(from), b, 36), 'kingblue'); top(crisp([[36, 0], [36, 90]], P(from + 26), b, 36), 'chromed'); { const run = [], n = fewer(44, 10), t = H - 70 - from - 116; for (let i = 0; i <= n; i++) { const h = t * i / n; run.push([36.9, h], [35.9, h + t / 2 / n]); } top(rod(run, P(from + 116), b, 30), 'chromed'); }
    const mid = 350, g = H - 104 - lift; L.both(crisp([[37, 0], [67, 0], [69, 2], [69, 24], [67, 26], [37, 26], [37, 0]], P(mid), b, 44), 'gearblack', ['r-shockLow', 'r-shockTop'], () => 0.68); top(crisp([[36, 0], [66, 0], [70, 3], [70, 19], [67, 22], [36, 22]], P(g), b, 48), 'kinggold');
    for (const [p0, p1, turns, k0, k1] of [[54, mid, 7.4, 0, 0.68], [mid + 26, g, 3.4, 0.68, 1]]) { const s = spring(P(p0), P(p1), { r0: 58, r1: 58, wire: 8.2, turns, segs: 28, round: 9 }); L.both(s.g, 'kingspring', ['r-shockLow', 'r-shockTop'], (x, y, z, i) => k0 + (k1 - k0) * s.at(x, y, z, i)); }
    // the cap with its pin and two bolts; the reservoir on the rail ahead of it
    top(rod([[36, 0], [42, 1], [44, 5], [44, 44], [34, 54], [28, 66], [0, 68]], P(H - 76), b, 40), 'kingblue'); for (const turn of [0, Math.PI]) sticker(L, 'r-shockTop', () => [[flatBand([[-30, 0], [30, 0], [30, 26], [-30, 26]]), 'kinglabel'], ...traced(KING.filter(p => p.o.every(q => q[1] > 0.45)), KING_WIDE, 28, 0, -9, 0.4).map(q => [q.translate(0, 0, 0.35), 'chromed'])], a, b, 44.1, { up: H - 68, turn });
    top(boss([b[0] - 26, b[1], b[2]], [b[0] + 26, b[1], b[2]], 25, 3, 26), 'kingblue');
    const A = [b[0] - 124, 300, 566], C = [b[0] - 346, 300, 566], q = P(H - 48); reservoir(L, 'frame', A, C, [0, 0, 1], { port: [b[0] - 98, 344, 560] });
    hose(L, 'frame', bend([[q[0] - 44, q[1] + 2, q[2] + 14, 0], [q[0] - 74, q[1] + 30, q[2] + 30, 16], [b[0] - 96, 392, 562, 14], [b[0] - 98, 350, 560, 0]], 16, 5));
    bracket(L, 'frame', [[0, 0], [30, 0], [30, 40], [30, 150], [30, 190], [0, 190], [-26, 170], [-26, 20]], [[[-14, 34], [14, 34], [14, 84], [-14, 84]], [[-14, 104], [14, 104], [14, 156], [-14, 156]]], [b[0] - 306, 300, 516], [0, -1, 0], [1, 0, 0]); for (const d of [140, 280]) L.both(roundBox(24, 30, 14, 3, 1).translate(b[0] - d, 300, 522), 'chromed', 'frame');
  });
}

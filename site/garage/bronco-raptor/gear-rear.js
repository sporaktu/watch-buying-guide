// The rear axle and what holds it, drawn at ride height and tied to the links of rig.js. [R] read off photographs of a Raptor on a lift, with its
// wheel off, and of Ford's display chassis.
import { plate, tube, sweep, roundBox, loft } from '../shapes.js';
import { roundPoly } from '../../watch3d/kit/geo.js';
import { dense, circle } from '../bag.js';
import { fewer } from '../detail.js';
import { V3, len, along, rod, crisp, bar, boss, ringOf, hex, eye, bellows, spring, limb, smoothed, plain, flatMark, flatWord, flatBand, decals } from '../turned.js';
import { REAR as R } from './rig.js';
import { liveValve } from './gear-front.js';
import { brake } from './brakes.js';
import * as D from './dims.js';

const X = D.WHEELBASE, ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** A flat sheet part in the xy plane of the truck, its middle at z. */
const sheet = (P, t, z, o = {}) => plate(dense(roundPoly(P, 10, fewer(4, 2)).map(p => [...p, 0]), 70), t, { e: Math.min(3, t * 0.3), corner: 0, n: 1, back: true, ...o }).translate(0, 0, z - t / 2);
export function rearAxle(L) {
  const ax = (g, m) => L.add(g, m, 'r-axle'), two = (g, m, l = 'r-axle', s) => L.both(g, m, l, s), C = 14;       // C: the housing's middle, a little to the driver's side
  // tubes: thick, a step where the arms' brackets are welded on, a flange before the brake
  two(crisp([[52, 0], [52, 60], [47, 74], [47, 520], [45, 524], [45, 726], [60, 730], [60, 742]], [X, 0, C + 122], [X, 0, 900], 36), 'gearblack'); two(plate(roundPoly([[-66, -62, 14], [66, -62, 14], [66, 62, 14], [-66, 62, 14]], 14, fewer(4, 2)).map(p => [...p, 0]), 12, { e: 2, corner: 0, n: 1, back: true }).translate(X, 0, 858), 'gearblack'); two(bar([X, 0, 862], [X, 0, 906], 58, 30), 'gearblack');
  for (const [a, b] of [[48, 40], [-48, 40], [48, -40], [-48, -40]]) two(hex([X + a, b, 858], [X + a, b, 840], 8, 8, { stud: 8 }), 'zincbolt');
  // the housing: a black casting, its nose ahead with the shaft's flange, ribs along it
  { const O = (k, q = 1) => Array.from({ length: fewer(28, 14) }, (_, i) => { const a = i / fewer(28, 14) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), n = 3.2, r = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n); return [c * r * 128 * k, s * r * 140 * k * q]; });
    const S = [[36, 1, 1], [-16, 1, 1], [-58, 0.92, 0.94], [-110, 0.72, 0.7], [-160, 0.5, 0.46], [-214, 0.41, 0.37]], pos = S.map(([x, k, q]) => O(k, q).map(([z, y]) => [X + x, y + (1 - q) * 6, C + z * 1])), g = loft(pos, { r: 0, steps: 1 }); ax(g, 'iron2');
    two(rod([[86, 0], [78, 16], [64, 40], [56, 62], [54, 78]], [X, 0, C + 92], [X, 0, C + 300], 32), 'iron2'); const p = R.pinion; ax(crisp([[46, 0], [46, 26], [52, 28], [52, 40], [38, 42], [38, 60]], [X - 212, p[1] - 4, p[2]], [X - 400, p[1], p[2]], 32), 'iron2');
    for (const a of [40, 140, 220, 320]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); ax(limb([[[X - 206, 8 + 48 * s, C + 50 * c], 5, 6], [[X - 120, 4 + 88 * s, C + 84 * c], 5, 10], [[X - 40, 128 * s, C + 116 * c], 5, 8]], { up: [0, c, -s], r: 3 }), 'iron2'); } }
  // the cover: eight-sided cast aluminium, bolts round it, fins on the driver's half, a bulge down the middle, a box with a plug and the round R mark [R]
  { const o = (k, r) => [[-70, -148, r], [70, -148, r], [122, -92, r], [122, 92, r], [70, 148, r], [-70, 148, r], [-122, 92, r], [-122, -92, r]].map(([z, y, q]) => [-z * k, y * k, q]).reverse().map(([a, b, q]) => [a, b, q]), face = (g, x) => g.rotateY(Math.PI / 2).translate(X + x, 0, C);
    ax(face(plate(dense(roundPoly(o(1, 16), 14, fewer(4, 2)).map(p => [...p, 0]), 40), 15, { e: 3, corner: 0, n: 2 }), 38), 'castalu'); ax(face(plate(dense(roundPoly(o(0.83, 20), 14, fewer(4, 2)).map(p => [...p, 0]), 40), 26, { e: 12, corner: 0, n: 4 }), 52), 'castalu');
    // z on the cover: + is the driver's side; in the plate's frame x = -z
    ax(face(plate(roundPoly([[-22, -104, 20], [22, -104, 20], [26, 0, 40], [22, 104, 20], [-22, 104, 20], [-26, 0, 40]], 16, fewer(5, 3)).map(p => [...p, 0]), 22, { e: 11, corner: 0, n: 3 }), 72), 'castalu');
    for (let i = 0; i < 6; i++) ax(face(plate([[-88, -76 + i * 27, 4], [-22, -76 + i * 27, 4], [-22, -64 + i * 27, 4], [-88, -64 + i * 27, 4]], 17, { e: 4, corner: 5, n: 2 }), 74), 'castalu');
    ax(face(plate([[30, -78, 8], [86, -78, 8], [92, -60, 8], [92, 62, 8], [86, 78, 8], [30, 78, 8]], 8, { e: 3, corner: 8, n: 2 }), 76), 'castalu'); ax(face(plate([[44, 28, 3], [74, 28, 3], [74, 58, 3], [44, 58, 3]], 3, { e: 1, corner: 3, n: 1 }), 84), 'castalu');
    { const q = [60, -28]; ax(face(plate(circle(q[0], q[1], 24, 30), 2.4, { e: 0.8, corner: 0, n: 1, holes: [circle(q[0], q[1], 20.5, 30)] }), 84), 'castalu'); ax(face(plain(flatWord('R', 24, q[0], q[1] - 12, { weight: 0.22 })).translate(0, 0, 1.4), 84), 'castalu'); }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = 0.90 / Math.max(Math.abs(c) / 122, Math.abs(s) / 148, (Math.abs(c) * 56 + Math.abs(s) * 52) / (122 * 56 + 92 * 52)); ax(hex([X + 53, k * s, C + k * c], [X + 80, k * s, C + k * c], 7.5, 8, { washer: 1.35 }), 'zincbolt'); }
    ax(crisp([[13, 0], [13, 8], [9, 10], [0, 10]], [X + 90, -92, C + 4], [X + 130, -92, C + 4], 16), 'steel'); }
  // what the arms are bolted to: tall forked brackets for the upper ones beside the housing, ears under the tube for the lower ones
  { const [x, y, z] = R.upperOut; for (const s of [-1, 1]) two(sheet([[x - 34, -34, 10], [x + 44, -46, 14], [x + 92, -6, 14], [x + 62, 60, 30], [x + 34, y + 20, 22], [x - 4, y + 34, 26], [x - 36, y + 12, 22], [x - 30, 50, 30]], 6, z + s * 35), 'gearblack'); two(roundBox(8, 104, 64, 3, 1).rotateZ(0.16).translate(x + 58, 84, z), 'gearblack'); two(hex([x, y, z + 38], [x, y, z + 60], 12, 11), 'zincbolt'); two(hex([x, y, z - 38], [x, y, z - 60], 12, 11, { stud: 8 }), 'zincbolt'); }
  { const [x, y, z] = R.lowerOut; for (const s of [-1, 1]) two(sheet([[x - 30, y - 10, 20], [x + 2, y - 36, 26], [x + 34, y - 14, 20], [x + 100, -36, 12], [x + 112, 8, 12], [x + 30, 40, 12], [x + 24, 6, 10]], 7, z + s * 42), 'gearblack'); two(hex([x, y, z + 46], [x, y, z + 70], 15, 13), 'zincbolt'); two(hex([x, y, z - 46], [x, y, z - 70], 15, 13, { stud: 8 }), 'zincbolt'); }
  // the shocks' feet: a three-cornered bracket under the tube's end, a cross piece ahead of it that takes the bolts [R]
  { const [x, y, z] = R.shockFoot; for (const s of [-1, 1]) two(sheet([[x + 38, y - 40, 12], [x + 74, y - 44, 14], [x + 148, -44, 14], [x + 162, 26, 14], [x + 92, 48, 14], [x + 66, 6, 20], [x + 46, y + 20, 14]], 7, z + (s < 0 ? -58 : 66)), 'gearblack'); two(plate(roundPoly([[-66, -46, 12], [58, -46, 12], [58, 28, 14], [-66, 28, 14]], 12, fewer(4, 2)).map(p => [...p, 0]), 9, { e: 2, corner: 0, n: 1, back: true }).rotateY(-Math.PI / 2).translate(x + 45, y, z + 4), 'gearblack');
    for (const s of [-1, 1]) { two(hex([x + 46, y + s * 0 - 4, z + s * 37], [x + 80, y - 4, z + s * 37], 12, 13, { stud: 20 }), 'zincbolt'); two(hex([x - 8, y - 4, z + s * 37], [x - 30, y - 4, z + s * 37], 12, 11), 'zincbolt'); } two(plate(roundPoly([[-50, -13, 10], [50, -13, 10], [50, 13, 10], [-50, 13, 10]], 8, fewer(3, 1)).map(p => [...p, 0]), 34, { e: 3, corner: 0, n: 2, back: true }).rotateY(Math.PI / 2).translate(x - 9, y - 4, z), 'gearblack'); }
  // the bump stop under the frame's bracket: bellows of orange rubber that fold up when the axle's pad comes to them [R]
  { const x = X + 6, z = 566, s = (a, y) => (219 - y) / 68; two(bellows([x, 219, z], [x, 154, z], 26, 27, 3, 9, 28), 'urethane', ['frame', 'r-stop'], s); two(rod([[0, 0], [22, 0], [26, -4]], [x, 155, z], [x, 100, z], 28), 'urethane', ['frame', 'r-stop'], s); }
  // where it lands
  two(roundBox(92, 12, 74, 5, 2).translate(X + 6, 54, 566), 'gearblack'); two(roundBox(70, 20, 60, 5, 2).translate(X + 4, 42, 566), 'gearblack');
  brake(L, 'r-axle', X, D.TIRE.rear, 168, 20, false);
  // hoses and wires along the tube, a breather, and the foil sleeve over the housing [R]
  ax(tube([[X + 40, 56, -760], [X + 52, 50, -600], [X + 46, 56, -420], [X + 48, 80, -240], [X + 66, 150, -120], [X + 76, 158, 40], [X + 50, 96, 200], [X + 46, 56, 380], [X + 50, 52, 620], [X + 40, 56, 760]], 4.2, { r: 40, n: 7 }), 'gearblack'); ax(tube([[X + 60, 150, -140], [X + 88, 160, -30], [X + 90, 150, 90], [X + 60, 100, 190]], 9, { r: 60, n: 10 }), 'foil');
  L.add(tube([[X + 40, 150, 30], [X + 20, 240, 60], [X - 40, 330, 90]], 8, { r: 60, n: 9 }), 'foil', ['r-axle', 'frame'], (x, y) => ease((y - 150) / 180));
  for (const s of [1, -1]) { const K = [[X + 84, 372, 566], [X + 118, 300, 590], [X + 120, 180, 660], [X + 96, 80, 740], [X + 70, 70, 800]]; L.one(tube(K.map(([x, y, z]) => [x, y, s * z]), 6.5, { r: 70, n: 9 }), 'gearrubber', ['frame', 'r-axle'], s, (x, y) => ease((372 - y) / 300)); }
  // ---- track bar: a round rod with an eye at each end; the axle's end in a fork that is a bolted block [R]
  { const [a, b] = R.track, e = (p, l) => { const q = eye([p[0] - 30, p[1], p[2]], [p[0] + 30, p[1], p[2]], 30); L.add(q.ring, 'gearblack', 'r-track'); L.add(q.rubber, 'gearrubber', 'r-track'); L.add(q.sleeve, 'zincbolt', 'r-track'); for (const s of [-1, 1]) L.add(hex([p[0] + s * 38, p[1], p[2]], [p[0] + s * 60, p[1], p[2]], 13, 12), 'zincbolt', l); }; e(a, 'frame'); e(b, 'r-axle'); L.add(crisp([[21, 0], [15.5, 26], [15.5, len(a, b) - 80], [21, len(a, b) - 54]], along(a, b, 27), b, 22), 'gearblack', 'r-track');
    for (const s of [-1, 1]) ax(plate(roundPoly([[b[2] - 40, -40, 10], [b[2] + 36, -44, 10], [b[2] + 38, b[1] + 30, 16], [b[2] - 40, b[1] + 34, 16]].map(([z, y, r]) => [-z, y, r]).reverse(), 10, fewer(4, 2)).map(p => [...p, 0]), 6, { e: 1.5, corner: 0, n: 1, back: true }).rotateY(Math.PI / 2).translate(b[0] - 3 + s * 35, 0, 0), 'gearblack'); ax(roundBox(66, 8, 72, 3, 1).translate(b[0], -40, b[2]), 'gearblack'); ax(roundBox(110, 60, 70, 8, 2).translate(X + 60, -16, b[2]), 'gearblack'); }
}
/** The four links: the lower ones boxed stampings with three windows, the upper ones tubes with an eye at each end. */
export function rearLinks(L) {
  const two = (g, m, l, s) => L.both(g, m, l, s);
  { const a = R.lowerIn, b = R.lowerOut, D0 = len(a, b), u = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), P = (d, k = 0) => [a[0] + u.x * d, a[1] + u.y * d + k, a[2] + u.z * d], turn = Math.atan2(u.y, u.x), yaw = Math.atan2(-u.z, u.x);
    const up = (d) => 46 - 20 * ease((d - 80) / (D0 - 240)), low = (d) => -48 + 20 * ease((d - 80) / (D0 - 240)), W = [[230, 420], [470, 560], [600, 664]], side = [[30, low(30)], [120, low(120) - 4], [D0 * 0.6, low(D0 * 0.6) - 6], [D0 - 60, low(D0 - 60)], [D0 - 24, -18], [D0 - 24, 18], [D0 - 60, up(D0 - 60)], [D0 * 0.6, up(D0 * 0.6)], [120, up(120)], [30, up(30)]], hole = W.map(([p, q]) => [[p, low(p) + 18], [q, low(q) + 18], [q, up(q) - 16], [p + 8, up(p) - 16]]);
    const put = (g) => g.rotateZ(turn).rotateY(yaw).translate(...a); for (const z of [-24, 24]) two(put(plate(dense(roundPoly(side.map(p => [...p, 8]), 8, fewer(3, 1)).map(p => [...p, 0]), 90), 6, { e: 1.5, corner: 0, n: 1, back: true, holes: hole.map(H => roundPoly([...H].reverse().map(p => [...p, 8]), 8, fewer(3, 1)).map(p => [...p, 0])) }).translate(0, 0, z - 3)), 'gearblack', 'r-lower');
    for (const f of [up, low]) { const S = [30, 80, 160, 260, 360, 470, 590, D0 - 60, D0 - 34], k = f === up ? 1 : -1, g = sweep([[-26, -2.5], [26, -2.5], [26, 2.5], [-26, 2.5]], S.map((d) => V3(d, f(d) - 3 * k - (k < 0 && d > 90 ? 4 : 0), 0)), { up: [0, 1, 0], smooth: 0.3 }); two(put(g), 'gearblack', 'r-lower'); }
    for (const [p, w, r] of [[a, 29, 50], [b, 28, 31]]) { const e = eye([p[0], p[1], p[2] - w], [p[0], p[1], p[2] + w], r); two(e.ring, 'gearblack', 'r-lower'); two(e.rubber, 'gearrubber', 'r-lower'); two(e.sleeve, 'zincbolt', 'r-lower'); } }
  { const a = R.upperIn, b = R.upperOut, l = len(a, b); two(crisp([[20, 0], [16, 24], [16, l - 74], [20, l - 50]], along(a, b, 25), b, 22), 'gearblack', 'r-upper'); for (const [p, r] of [[a, 33], [b, 29]]) { const e = eye([p[0], p[1], p[2] - 22], [p[0], p[1], p[2] + 22], r); two(e.ring, 'gearblack', 'r-upper'); two(e.rubber, 'gearrubber', 'r-upper'); two(e.sleeve, 'zincbolt', 'r-upper'); } }
}
export const FOX_REAR = { coil: 'gearblack', wire: 8.5, r0: 58, r1: 62, turns: 9.5, collar: 402, ring: 0 };
/** The rear coil-over: FOX 3.1, its rod down, an orange head with the reservoir on it [R]. o: the spring and its upper seat, which a kit may change. */
export function rearShock(L, o = {}) {
  const { coil, wire, r0, r1, turns, collar, ring, ringMat = 'fox', mark: extra } = { ...FOX_REAR, ...o }, a = R.shockFoot, b = R.shockHead, H = len(a, b), P = (d) => along(a, b, d), low = (g, m) => L.both(g, m, 'r-shockLow'), top = (g, m) => L.both(g, m, 'r-shockTop'), body = 214;
  // foot: the eye's body, the cup under the spring, a stone guard before it
  low(rod([[0, -26], [22, -24], [27, -14], [27, 14], [24, 28], [24, 44]], a, b, 26), 'gearblack'); low(crisp([[24, 38], [r0 + 10, 40], [r0 + 13, 44], [r0 + 13, 62], [r0 + 9, 64], [r0 + 9, 52], [24, 50]], a, b, 40), 'gearblack'); { const q = P(8), g = plate(dense(roundPoly([[-52, -34, 20], [52, -34, 20], [60, 46, 12], [-60, 46, 12]], 14, fewer(4, 2)).map(p => [...p, 0]), 26), 5, { e: 1.5, corner: 0, n: 1, back: true }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.006 * p.getX(i) ** 2); g.computeVertexNormals(); low(g.rotateY(-Math.PI / 2).translate(q[0] - 62, q[1], q[2]), 'gearblack'); }
  low(bar(P(40), P(H - 236), 14, 16), 'steel');
  // the boot over the rod, folded; the body, its thread and the collar the spring stands under
  { const A = P(62), B = P(body); L.both(bellows(A, B, 41, 41, 12, 6, 28), 'gearrubber', ['r-shockLow', 'r-shockTop'], (x, y, z) => ease2(((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1]) + (z - A[2]) * (B[2] - A[2])) / len(A, B) ** 2)); }
  top(crisp([[0, 0], [41, 0], [43, 3], [43, 14], [40, 16], [40, 330]], P(body - 4), b, 36), 'gearblack');
  const c = collar - ring; top(rod([[41, 0], [r1 + 12, 0], [r1 + 14, 3], [r1 + 14, 17], [r1 + 8, 20], [r1 + 8, 30], [r1 + 3, 33], [41, 33]], P(c), b, 44), ring ? ringMat : 'gearblack'); extra?.(L, 'r-shockTop', a, b, c + 8, r1 + 14.1); top(crisp([[41, 0], [55, 0], [55, 11], [41, 11]], P(c + 36), b, 32), 'gearblack');
  { const s = spring(P(54), P(c), { r0, r1, wire, turns, segs: 26, round: 9 }); L.both(s.g, coil, ['r-shockLow', 'r-shockTop'], s.at); }
  // the head: orange, a neck to the reservoir, the valve that points forward, the pin with its two bolts through the frame's bracket
  const N = [-104, -10, 6], Q = (d) => P(d).map((v, i) => v + N[i]); top(rod([[42, 0], [49, 2], [50, 6], [50, 52], [44, 66], [30, 76], [24, 84]], P(H - 98), b, 36), 'foxmetal'); top(boss([b[0] - 24, b[1], b[2]], [b[0] + 24, b[1], b[2]], 27, 3, 26), 'foxmetal'); top(ringOf([b[0] - 26, b[1], b[2]], [b[0] + 26, b[1], b[2]], 9, 17, 20), 'gearrubber');
  top(limb(smoothed([[P(H - 62), 30, 30], [P(H - 74).map((v, i) => v + N[i] * 0.45), 27, 27], [Q(H - 96), 26, 24]], 4), { up: [0, 0, 1], r: 14 }), 'foxmetal'); top(rod([[30, 0], [35, 2], [36, 6], [36, 34], [30, 44], [0, 46]], Q(H - 128), Q(H), 32), 'foxmetal');
  { const s = Q(H - 100), t = [s[0] - 60, s[1] + 16, s[2] - 4]; top(rod([[22, 10], [22, 52], [20, 56]], s, t, 24), 'foxmetal'); top(crisp([[19, 54], [19, 100], [18, 102]], s, t, 24), 'gearblack'); top(hex(along(s, t, 100), along(s, t, 120), 19, 16, { washer: 0 }), 'gearblack'); top(tube([along(s, t, 80).map((v, i) => v + [0, 16, 0][i]), [s[0] - 30, s[1] + 60, s[2] - 10], [P(H - 40)[0] - 10, P(H - 40)[1] + 26, P(H - 40)[2] + 30]], 3.2, { r: 24, n: 7 }), 'gearrubber'); }
  const lo = Q(H - 352), hi = Q(H - 126), l = len(lo, hi); top(rod([[0, 0], [28, 1], [33, 5], [34, 10], [34, l]], lo, hi, 36), 'gearblack');
  for (const t of [Math.PI * 0.5, Math.PI * 1.5]) { const w = 34 * Math.PI * 0.96; decals(L, 'r-shockTop', () => [[flatBand([[-w / 2, 190], [w / 2, 190], [w / 2, 216], [-w / 2, 216]]), 'grey'], [flatBand([[-w / 2, 34], [w / 2, 34], [w / 2, 40], [-w / 2, 40]]), 'grey'], ...flatMark('RAPTOR', 8, 0, 199).map(g => [g.translate(0, 0, 0.35), 'dark']), ...liveValve(11, 21).map(([g, m]) => [g, m]), [flatWord('INTERNAL BYPASS', 3.8, 0, 43, { weight: 0.16, gap: 0.22 }), 'print']], lo, hi, 34.1, { turn: t, toward: [1, 0, 0] }); decals(L, 'r-shockTop', () => flatMark('FOX', 62, 0, -30).map(g => [g, 'fox']), lo, hi, 34.2, { up: 118, turn: t, toward: [1, 0, 0], quarter: true }); }
}
const ease2 = (t) => Math.max(0, Math.min(1, t));
/** The driveshaft to the rear axle: a tube with a joint at each end; the stub behind slides in it as the axle moves. */
export function rearShaft(L) {
  const a = R.out, b = R.pinion, l = len(a, b), P = (d) => along(a, b, d), T = (g, m) => L.add(g, m, 'r-shaft'), S = (g, m) => L.add(g, m, 'r-stub');
  T(crisp([[32, 44], [32, 60], [44, 76], [44, l - 210], [38, l - 200], [38, l - 176]], a, b, 32), 'gearblack'); S(crisp([[27, l - 260], [27, l - 90], [34, l - 80], [34, l - 60]], a, b, 26), 'iron2'); L.add(bellows(P(l - 178), P(l - 104), 36, 31, 5, 5, 24), 'gearrubber', ['r-shaft', 'r-stub'], (x) => ease2((x - P(l - 178)[0]) / 74));
  for (const [d, f, k] of [[0, T, 'frame'], [l, S, 'r-axle']]) { const p = P(d), q = P(d ? l - 60 : 60), o = d ? along(b, a, -50) : along(a, b, -50); for (const s of [-1, 1]) { f(limb([[[p[0], p[1] + s * 32, p[2]], 17, 7], [[(p[0] + q[0]) / 2, p[1] + s * 32, p[2]], 17, 8], [[q[0], q[1] + s * 20, q[2]], 20, 12]], { r: 4 }), 'iron2'); L.add(limb([[[p[0], p[1], p[2] + s * 32], 17, 7], [[(p[0] + o[0]) / 2, p[1], p[2] + s * 32], 17, 8], [[o[0], o[1], o[2] + s * 20], 20, 12]], { up: [0, 0, 1], r: 4 }), 'iron2', k); } f(bar([p[0], p[1] - 38, p[2]], [p[0], p[1] + 38, p[2]], 11, 14), 'steel'); f(bar([p[0], p[1], p[2] - 38], [p[0], p[1], p[2] + 38], 11, 14), 'steel'); L.add(crisp([[0, 0], [44, 0], [44, 12], [0, 12]], o, d ? along(b, a, -64) : along(a, b, -64), 28), 'iron2', k); }
}

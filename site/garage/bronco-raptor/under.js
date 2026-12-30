// What closes the body from below: floor, engine bay, the wheel arches' liners, the flaps behind the tires. The frame is in chassis.js, what moves in gear.js.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, bolt, roundBox, geometry, loft, twoFaced } from '../shapes.js';
import { fair } from './body.js';
import { Bag } from '../bag.js';
import { buildChassis } from './chassis.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function buildUnder(M) {
  // what hangs between the frame rails, below the floor: from above nobody sees it
  const B = new Bag(M, 'under', { name: 'under-middle', holds: (b, z) => z < 480 && b.max.y < (b.min.x > 2450 || b.max.x < 620 ? 325 : 92), seen: (p) => p.y - 300 < 0.30 * Math.hypot(p.x - 1500, p.z) }), W = new Bag(M, 'splash');      // W: the wall before each front tire, which goes with Ford's own bumper
  if (detail.k < 0.4) B.least = 26;               // the small bolts
  buildChassis(B);
  // closed off above: engine bay, floor, wheel wells
  B.add(roundBox(1060, 8, 830, 3, 1).translate(140, 330, 0), 'dark'); B.add(roundBox(1060, 10, 1700, 3, 1).translate(1230, 98, 0), 'dark'); B.both(roundBox(470, 10, 720, 3, 1).translate(1990, 98, 490), 'dark'); B.add(roundBox(470, 8, 276, 3, 1).translate(1990, 214, 0), 'dark'); B.both(roundBox(470, 122, 8, 3, 1).translate(1990, 156, 134), 'dark'); B.add(roundBox(8, 122, 276, 3, 1).translate(1760, 156, 0), 'dark'); B.add(roundBox(1172, 8, 1240, 3, 1).translate(3024, 468, 0), 'dark');
  B.add(roundBox(10, 560, 1600, 3, 1).translate(640, 370, 0), 'dark'); // the well under the bench rises to the floor over the axle; the shaft's tunnel runs into it
  const rise = ([x0, y0], [x1, y1], w) => roundBox(Math.hypot(x1 - x0, y1 - y0) + 4, 8, w, 3, 1).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), well = [[2218, 98], [2306, 150], [2382, 286], [2440, 458]], over = [[2218, 214], [2340, 214], [2382, 286], [2440, 458]];
  for (let i = 0; i < 3; i++) { B.both(rise(well[i], well[i + 1], 666).translate(0, 0, 467), 'dark'); B.add(rise(over[i], over[i + 1], 276), 'dark'); } B.both(plate([[2214, 94, 0], [2302, 152, 0], [2336, 218, 0], [2214, 218, 0]], 8, { e: 1, n: 1, back: true }).translate(0, 0, 130), 'dark'); B.add(roundBox(10, 300, 1360, 3, 1).translate(3590, 440, 0), 'dark');
  // the wheel arches' liners: from the flare's lip in over the wheel to the frame, so that a flare is closed behind and an arch has a roof
  for (const [F, before, after, mid] of [[D.FLARE_F, [[-522, 60], [-512, 240], [-466, 400]], [[568, 140], [574, 120]], -10], [D.FLARE_R, [[2392, -20], [2394, 60]], [[3560, 300]], D.WHEELBASE - 8]]) {
    const P = fair([...before, ...F.lip, ...after], fewer(90, 40)), n = P.length - 1, out = (x) => F.out(Math.max(F.out.from ?? -430, Math.min(x, 3540))), pos = [], nor = [], idx = [];
    const near = (x) => F === D.FLARE_R ? 0.35 + 0.65 * D.smooth(2420, 2620, x) : 1, S = [[-9, -5], [-12, 14], [-58, 27], [-130, 40], [-250, 46], [-470, 46], [-560, 30], [-575, -40]], m = S.length;       // [in from the lip, away from the wheel]
    for (let i = 0; i <= n; i++) { const p = P[i], q = P[Math.max(0, i - 1)], r = P[Math.min(n, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1, N = [-dy / l, dx / l], end = D.smooth(0, 60, Math.min(p[1] - 60, 200)); for (const [w, h] of S) { const k = w < -200 ? 1 : 0.35 + 0.65 * end; pos.push(p[0] + N[0] * h * k * near(p[0]), p[1] + N[1] * h * k * near(p[0]), Math.max(F === D.FLARE_F ? 490 : 555, (F === D.FLARE_F && p[0] < -380 ? D.lerp(872, out(p[0]), D.smooth(405, 452, p[1])) : out(p[0])) + w - (1 - end) * 60 - (F === D.FLARE_F ? 0.0034 * Math.max(0, 105 - Math.hypot(p[0] - F.lip[0][0], p[1] - F.lip[0][1])) ** 2 + 20 * D.smooth(190, 120, Math.hypot(p[0] - F.lip[0][0], p[1] - F.lip[0][1])) : 0))); nor.push(0, 0, 0); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + 1, a + m + 1, a, a + m + 1, a + m); }
    const g = geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); const low = (i) => F === D.FLARE_F && pos[3 * i] < -380 && P[Math.floor(i / m)][1] < 372, some = (is) => { const h = g.clone(), L = []; for (let i = 0; i < idx.length; i += 3) if (is === [0, 1, 2].every(k => low(idx[i + k]))) L.push(idx[i], idx[i + 1], idx[i + 2]); h.setIndex(L); return h; };
    B.both(twoFaced(some(false)), 'liner'); if (F === D.FLARE_F) W.both(twoFaced(some(true)), 'liner');
    // the wall inside it: in front it leaves the spring's tower a recess, behind it stands on the floor over the frame
    const front = F === D.FLARE_F, wall = P.filter(p => p[1] > (front ? 150 : 425)).map(p => { const d = Math.hypot(p[0] - mid, p[1]) || 1; return [p[0] + (p[0] - mid) / d * 40, p[1] + p[1] / d * 40, 0]; }), hole = [[-268, 205], [126, 205], [126, 590], [-268, 590]];
    B.both(plate(wall, 6, { e: 0.5, corner: 0, n: 1, back: true, holes: front ? [hole.map(([x, y]) => [x, y, 0])] : [] }).translate(0, 0, front ? 486 : 552), 'liner');
    if (front) { B.both(roundBox(402, 393, 6, 2, 1).translate(-71, 397, 415), 'dark'); for (const [w, h, x, y] of [[6, 393, -271, 397], [6, 393, 129, 397], [402, 6, -71, 593]]) B.both(roundBox(w, h, 74, 2, 1).translate(x, y, 452), 'dark'); }
    // behind the axle it comes down to the frame, clear of the shock before it
    if (!front) B.both(plate([[2985, 440, 0], [2985, 340, 20], [3040, 286, 20], [3560, 286, 0], [3560, 440, 0]], 6, { e: 0.5, n: 1, back: true }).translate(0, 0, 552), 'liner');
    // push pins that hold it
    if (detail.k >= 0.4) for (let i = 14; i < n - 8; i += 11) { const p = P[i], q = P[i - 1], r = P[i + 1], l = Math.hypot(r[0] - q[0], r[1] - q[1]), N = new THREE.Vector3((r[1] - q[1]) / l, -(r[0] - q[0]) / l, 0); for (const w of [-96, -330]) { const h = w < -200 ? 45 : 34, g = bolt(10, 3, { sides: 16, socket: 3 }).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), N)); (F === D.FLARE_F && p[0] < -380 && p[1] < 372 ? W : B).both(g.translate(p[0] - N.x * h, p[1] - N.y * h, out(p[0]) + w), 'under'); } }
  }
  // the flaps: mouldings that grow out of the flare's inner edge and hang behind the tire
  const flap = (L) => B.both(loft(L.map(([y, xf, xb, zi, zo, dy = 0]) => [[xf, y, zi], [xf, y + dy, zo], [xb, y + dy, zo], [xb, y, zi]]), { r: 9 }), 'trim');
  // front: a sheet that hangs behind the tire, its outer corner cut away; rear: a thicker moulding that follows the tire, and turns in at its foot [R]
  B.both(roundBox(170, 190, 6, 2, 1).translate(692, 96, 792), 'dark');            // closes the gap between flap, flare and rocker, seen from low beside the wheel
  flap([[470, 396, 412, 900, 1040], [400, 440, 456, 860, 1036], [300, 504, 520, 780, 1030], [200, 560, 578, 720, 1016], [150, 586, 604, 706, 990], [100, 604, 620, 700, 958], [50, 616, 630, 698, 926], [0, 624, 637, 698, 894], [-28, 628, 640, 700, 872]]);
  flap([[560, 3230, 3250, 1030, 1066], [520, 3240, 3264, 1010, 1068], [460, 3300, 3322, 990, 1068], [398, 3350, 3372, 968, 1066, 0], [330, 3392, 3422, 948, 1070, 4], [245, 3436, 3474, 926, 1076, 8], [175, 3458, 3508, 912, 1062, 10], [139, 3486, 3526, 906, 1024, 12], [118, 3504, 3532, 908, 968, 14]]);
  const G = B.done(); G.add(W.done()); return G;
}

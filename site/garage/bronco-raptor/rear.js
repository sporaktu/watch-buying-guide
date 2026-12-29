// The back of the truck: tail lamps, gate handle and badge, hinge plate with the horse, spare's carrier, high brake light, rear glass
// hinges, bumper with plate, hitch and tow loop, exhaust tips. Seen from behind: u = -z runs to the right, v up. [R] off Ford's rear picture.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, tube, bolt, roundBox, geometry, merge } from '../shapes.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { panel, knots } from '../panel.js';
import { Bag, TAIL, drape, dense, box, circle, facing, stand, hatch, slab, turnOver } from '../bag.js';
import { mark } from '../marks.js';
import { word } from '../letters.js';
import { pod } from './side.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), { smooth, lerp } = D;
/** The lamps' flat face, d in front of it; it slants a little forward to the outside. */
const face = (d) => (u, v, o) => { o[0] = 3663 + d - 0.2 * (Math.abs(u) - 717); o[1] = v; o[2] = -u; return o; };
/** The lamp frame's surface: the lamps' flat face, and outside them it falls away with the body's corner, on which it lies. */
const cornerU = (y) => { const o = [0, 0, 0]; let a = 690, b = 900; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; D.shell(D.uOfZ(m), y, o); if (o[2] < 840) a = m; else b = m; } return D.uOfZ(a); };
/** From 806 mm out it goes over onto the body's skin; beyond 840 mm u counts along that skin, forward round the corner. */
const round = (d) => { const known = new Map(), q = [0, 0, 0]; return (u, v, o) => { const a = Math.abs(u); face(d)(u, v, o); if (a > 806) { const k = Math.round(v * 4); if (!known.has(k)) known.set(k, cornerU(v)); D.shell(known.get(k) + 840 - a, v, q); const t = smooth(806, 848, a); for (let i = 0; i < 3; i++) o[i] = lerp(o[i], i === 2 && u > 0 ? -q[2] : q[i], t); } return o; }; };
const U = (P) => P.map(([z, y, r]) => [-z, y, r]);          // the lists give z first

/** A field of small four-sided prisms on a backing, as in a reflector: middle, width and height in mm. */
function studs(B, surf, u0, v0, w, h, pitch = 3.3, mat = 'prism') {
  const p = Math.max(pitch, pitch / Math.min(1, detail.k * 1.6)), nx = Math.max(1, Math.floor(w / p + 1e-6)), ny = Math.max(1, Math.floor(h / p + 1e-6)), pos = [], idx = []; B.both(drape(plate(dense(box(u0 - w / 2, u0 + w / 2, v0 - h / 2, v0 + h / 2, 0), 20), 1.6, { e: 0.4, corner: 0, n: 1 }), surf), mat);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = u0 + (i - (nx - 1) / 2) * p, v = v0 + (j - (ny - 1) / 2) * p, r = p * 0.48, T = [u, v, 1.6 + p * 0.42], C = [[u - r, v - r, 1.5], [u + r, v - r, 1.5], [u + r, v + r, 1.5], [u - r, v + r, 1.5]]; for (let k = 0; k < 4; k++) { const b = pos.length / 3; pos.push(...C[k], ...C[(k + 1) % 4], ...T); idx.push(b, b + 1, b + 2); } }
  const g = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); B.both(drape(g, surf), mat);
}

function buildLamps(B, note) {
  const house = U([[826, 790, 14], [690, 798, 6], [690, 474, 6], [826, 474, 14]]), wide = U([[842, 803, 24], [862, 727, 50], [873, 630, 90], [873, 508, 40], [866, 461, 26], [685, 461, 6], [690, 804, 6]]);
  const up = U([[822, 768, 5], [742, 773, 6], [717, 748, 8], [717, 688, 6], [738, 672, 6], [786, 680, 10], [823, 712, 8]]), low = U([[823, 550, 6], [800, 574, 8], [728, 574, 6], [718, 558, 6], [719, 510, 6], [742, 482, 8], [808, 478, 8], [824, 491, 6]]), mid = U([[815, 649, 4], [718, 649, 4], [718, 602, 4], [815, 602, 4]]);
  const shrink = (P, k) => { const c = [0, 1].map(i => (Math.min(...P.map(p => p[i])) + Math.max(...P.map(p => p[i]))) / 2); return P.map(([x, y, r]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, r]); };
  // an open frame: the three lamps stand in it as boxes of their own [R]
  const open = U([[829, 787, 18], [845, 722, 50], [855, 630, 90], [855, 512, 34], [848, 477, 20], [697, 477, 8], [700, 790, 8]]);
  B.both(drape(plate(dense(roundPoly(wide, 6, 5).map(p => [p[0], p[1], 0]), 24), 26, { e: 4.5, corner: 0, n: 4, holes: [dense(roundPoly(open, 6, 5).map(p => [p[0], p[1], 0]), 24)] }).translate(0, 0, -19), round(-5)), 'trim');
  B.both(drape(plate(dense(roundPoly(wide, 6, 3).map(p => [p[0] * 0.995, p[1], 0]), 30), 2, { e: 0.5, corner: 0, n: 1 }).translate(0, 0, -30), round(-5)), 'dark');
  B.both(drape(plate(dense(house, 40), 3, { e: 0.5, corner: 4, n: 1, holes: [shrink(up, 0.93), shrink(low, 0.93)] }), face(-17)), 'trim');
  for (const [P, c] of [[up, [768, 725]], [low, [768, 526]]]) {
    // a box of red plastic that stands out of the frame, its window set back, and three ribbed bars of light behind it [R]
    const win = shrink(P, 0.78);
    B.both(drape(plate(P, 4, { e: 1.2, corner: 4, n: 1 }), face(-22)), 'field');
    B.both(drape(plate(shrink(P, 0.985), 42, { e: 1.4, corner: 4, n: 2, holes: [shrink(P, 0.87)] }), face(-20)), 'rim');
    // from the lip the plastic slopes down to the window, 26 mm deep: that is where the lamp gets its depth
    { const a = roundPoly(shrink(P, 0.875), 4, 4), b = roundPoly(shrink(P, 0.75), 4, 4), n = a.length, pos = [], idx = []; for (const [Q, z] of [[a, 20], [b, -6]]) for (const p of Q) pos.push(p[0], p[1], z); for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, n + j, j, i, n + i, n + j); } const g = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); { const q = g.attributes.normal; let up = 0; for (let i = 0; i < q.count; i++) up += q.getZ(i); if (up < 0) turnOver(g); } B.both(drape(g, face(0)), 'rim'); }
    // nine round optics in three rows, seen as rings with fine upright lines, and before them two broad bars of small bright prisms; both
    // stand towards the outside and leave a dark strip on the gate's side [R]
    { const m = -(c[0] + 3), ring = plate(circle(0, 0, 8.4, fewer(28, 10)), 1.2, { e: 0.35, corner: 0, n: 1, holes: [circle(0, 0, 7.5, fewer(28, 10))] }), dome = plate(circle(0, 0, 7.4, fewer(24, 10)), 4, { e: 3.4, corner: 0, n: 3 });
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = m + i * 20.5, v = c[1] + j * 21.5; B.both(drape(dome.clone().translate(u, v, 0), face(-17)), 'inred'); B.both(drape(ring.clone().translate(u, v, 0), face(-13.6)), 'prism'); if (detail.k >= 1) for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) { const h = Math.sqrt(7.2 ** 2 - x * x); B.both(drape(plate(box(u + x - 0.3, u + x + 0.3, v - h, v + h, 0), 0.8, { e: 0.25, corner: 0, n: 1 }), face(-13.4)), 'ledoff'); } }
      for (const s of [-1, 1]) studs(B, face(-10.5), m, c[1] + s * 10.75, 62, 11, 2.9); }
    B.both(drape(plate(win, 2, { e: 0.8, corner: 4, n: 2 }), face(-4.5)), 'redlens');
    // the same plastic goes on round the corner, with a reflector in it
    { const up = c[1] > 600, y0 = up ? 684 : 484, y1 = up ? 768 : 568, side = (d) => (u, v, o) => { o[0] = 3654 + 0.85 * u + 0.53 * d; o[1] = v; o[2] = 820 - 0.53 * u + 0.85 * d; return o; }, S = (k) => [[-45 + k, y0 + k, 8], [-k, y0 + k, 5], [-k, y1 - k, 5], [-45 + k, y1 - k, 14]];
      B.both(drape(plate(S(0), 16, { e: 3.2, corner: 6, n: 4, holes: [S(8)] }), side(-13)), 'rim'); studs(B, side(-6), -22.5, (y0 + y1) / 2, 28, 62, 4.4); B.both(drape(plate(S(7), 2, { e: 0.8, corner: 5, n: 2 }), side(-0.6)), 'redlens'); }
  }
  // reversing lamp: a clear box with upright ribs
  B.both(drape(plate(shrink(mid, 1.03), 26, { e: 2, corner: 4, n: 2 }), face(-23)), 'lamp');
  { const n = fewer(30, 14), w = 94 / n; for (let k = 0; k < n; k++) { const u = -813.5 + (k + 0.5) * w; B.both(drape(plate(box(u - w * 0.44, u + w * 0.44, 604, 647, 0), 6, { e: w * 0.4, corner: 0, n: 2 }), face(4)), 'clearprism'); } }
  B.both(drape(plate(mid, 36, { e: 4, corner: 4, n: 4 }), face(-20)), 'lens');
  B.both(roundBox(40, 366, 196, 6, 1).translate(3548, 630, 751), 'dark'); 
  // the ribbed cover between them, wrapped round to the side
  // u here runs along its skin: 24 mm flat beside the reversing lamp, round a bend of 34 mm, and forward over the body's side [R]
  const over = (d) => (u, v, o) => { const q = -u - 815, E = 1.24, a = Math.min(E, Math.max(0, (q - 24) / 34)), l = Math.max(0, q - 24 - 34 * E), R = 34 + d; o[0] = 3647 + R * Math.cos(a) - l * Math.sin(E); o[1] = v; o[2] = 815 + Math.min(q, 24) + R * Math.sin(a) + l * Math.cos(E); return o; };
  const cover = U([[815, 568, 8], [815, 678, 12], [838, 706, 20], [872, 724, 20], [966, 724, 22], [980, 706, 18], [980, 566, 18], [964, 546, 22], [866, 546, 20], [836, 556, 16]]);
  B.both(panel({ surf: over(0), outline: cover, ku: knots(-984, -811, 6), kv: knots(542, 728, 60), gap: 0, roll: 8, flange: 46, corner: 0, rollSteps: 5, note }), 'trim');
  for (const r of hatch(U([[824, 574], [824, 676], [842, 696], [874, 713], [962, 713], [969, 702], [969, 568], [960, 556], [868, 556], [840, 566]]), { pitch: detail.k < 0.5 ? 11 : 4.6, wide: detail.k < 0.5 ? 5.2 : 2.2, turn: -32 })) B.both(drape(plate(dense(r, detail.k < 0.5 ? 16 : 8), 1.5, { e: 0.8, corner: 0, n: 1 }), over(0)), 'trim');
}

function buildGate(B, note, T, H2) {                    // T: what belongs to the hard top, H2: the gate's hinges
  const tail = (u, v, o) => D.shell(D.uOfZ(-u), v, o), flat = (d) => (u, v, o) => { o[0] = 3634 + d; o[1] = v; o[2] = -u; return o; };
  // pull handle: a grip between two feet [R]
  B.add(slab([[-6, 508, 4], [30, 508, 12], [47, 530, 14], [48, 752, 14], [31, 774, 12], [-6, 774, 4], [-6, 738, 4], [18, 728, 10], [23, 712, 10], [22, 566, 10], [16, 552, 10], [-6, 543, 4]], 44, { e: 8, corner: 6, n: 5 }).translate(3636, 0, 513), 'trim');
  B.add(plate(circle(0, 0, 6.5, 24), 1.4, { e: 0.6, corner: 0, n: 1 }).rotateY(Math.PI / 2).translate(3683.4, 735, 513), 'satin');
  // the badge, layer on layer [R]
  { const S = 17.5, at = { size: S, x: -527, y: 417 - S / 2 }, put = (name, o, m) => { for (const g of mark(name, { ...at, ...o })) B.add(drape(g, tail), m); };
    put('PLATE', { t: 4, e: 1.4, like: 'RAPTOR' }, 'trim'); put('PANEL', { t: 1.2, e: 0.4, z: 3.8, like: 'RAPTOR' }, 'grey'); put('CLAWS', { t: 0.7, e: 0.2, z: 4.8, n: 1, like: 'RAPTOR' }, 'trim'); put('BORDER', { t: 4, e: 0.9, z: 3.6, like: 'RAPTOR' }, 'trim'); put('RAPTOR', { t: 2, e: 0.7, z: 7 }, 'grey'); }
  // hinge plate on the passenger's side: a rolled border, slanting ribs, two bolts and a plug in each end [R]
  const H = [[380, 864, 4], [562, 864, 16], [588, 842, 12], [588, 786, 14], [570, 764, 14], [511, 723, 30], [497, 681, 24], [498, 543, 24], [513, 513, 30], [579, 464, 14], [590, 449, 10], [590, 396, 14], [565, 381, 10], [380, 381, 4], [150, 470, 30], [150, 770, 30]];
  H2.add(drape(plate(H, 26, { e: 10, corner: 6, n: 5, note }), flat(-2)), 'trim');
  const ends = [[809, 1], [420, -1]], off = ends.flatMap(([y]) => [456, 474, 492, 510, 529].map(z => [z, y, 23]));
  for (const r of hatch([[300, 836], [548, 836], [566, 824], [566, 796], [552, 782], [486, 734], [470, 690], [470, 636], [300, 636]], { pitch: 5.4, wide: 2.6, turn: -34, off })) H2.add(drape(plate(r, 1.8, { e: 0.9, corner: 0, n: 1 }), flat(23.6)), 'trim');
  for (const r of hatch([[300, 600], [470, 600], [470, 540], [486, 502], [556, 456], [568, 444], [568, 404], [552, 398], [300, 398]], { pitch: 5.4, wide: 2.6, turn: 34, off })) H2.add(drape(plate(r, 1.8, { e: 0.9, corner: 0, n: 1 }), flat(23.6)), 'trim');
  for (const [y] of ends) { H2.add(drape(plate([[438, y - 19, 19], [547, y - 19, 19], [547, y + 19, 19], [438, y + 19, 19]], 1.6, { e: 0.7, corner: 0, n: 1, steps: 8, holes: [[[441, y - 16, 16], [544, y - 16, 16], [544, y + 16, 16], [441, y + 16, 16]]] }), flat(23.8)), 'trim'); for (const z of [458, 528]) H2.add(stand(bolt(10, 5, { sides: 28, socket: 4.4 }), flat(24), z, y), 'gloss'); H2.add(drape(plate(circle(493, y, 10.5, 24), 1.4, { e: 0.6, corner: 0, n: 2 }), flat(23.8)), 'satin'); }
  for (const [a, b] of [[779, 846], [389, 457]]) {
    H2.add(drape(plate([[592, a, 8], [640, a, 4], [640, b, 4], [592, b, 12]], 22, { e: 5, corner: 6, n: 3 }), flat(0)), 'paint'); H2.add(drape(plate([[656, a, 4], [700, a, 6], [700, b, 6], [656, b, 4]], 20, { e: 5, corner: 5, n: 3 }), flat(-4)), 'paint');
    H2.add(tube([[3648, a - 3, -648], [3648, b + 3, -648]], 11, { n: 20, caps: true }), 'paint'); H2.add(roundBox(4, b - a - 22, 20, 1.5, 2).translate(3657, (a + b) / 2, -620), 'dark');
  }
  for (const g of mark('HORSE', { size: 119, t: 6, e: 2, n: 3, x: 565, y: 591 })) B.add(drape(g, tail), 'gloss');
  // strip under the glass, glass hinges, washer
  B.add(sweep(roundPoly([[-5, -7], [5, -7], [5, 7], [-5, 7]], 2, 2), Array.from({ length: 11 }, (_, i) => { const z = 650 - 130 * i; return V3(3604 + 8 * (1 - (z / 650) ** 2), 935, z); }), { up: [0, 1, 0] }), 'trim');
  const top = (u, v, o) => D.topShell(D.uOfZ2(-u), v, o);
  for (const s of [1, -1]) { const g = merge([roundBox(38, 104, 66, 9, 4), roundBox(26, 40, 50, 6, 3).translate(-4, -46, 0)]).rotateZ(0.13); T.add(g.translate(3566, 1302, s * 410), 'trim'); T.add(roundBox(6, 30, 52, 2, 2).rotateZ(0.13).translate(3584, 1310, s * 410), 'gloss'); }
  T.add(drape(plate(box(158, 178, 1296, 1314, 4), 12, { e: 4, corner: 4 }), top), 'trim');
}

/** Bands between the rows of a loft: rows[i][j] = [x, y, z]; each band has its own normals, so the folds between them stay sharp. */
export function bands(rows, flip = false) {
  const pos = [], nor = [], uv = [], idx = [], n = rows.length, m = rows[0].length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (let j = 0; j < m - 1; j++) { const base = pos.length / 3; for (let i = 0; i < n; i++) for (const e of [0, 1]) { const p = rows[i][j + e], a = sub(rows[Math.min(n - 1, i + 1)][j + e], rows[Math.max(0, i - 1)][j + e]), b = sub(rows[i][j + 1], rows[i][j]), s = flip ? -1 : 1, q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...q) * s || 1; pos.push(...p); nor.push(q[0] / l, q[1] / l, q[2] / l); uv.push(0, 0); }
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2; if (flip) idx.push(a, a + 3, a + 2, a, a + 1, a + 3); else idx.push(a, a + 2, a + 3, a, a + 3, a + 1); } }
  return geometry(pos, nor, uv, idx);
}
function buildBumper(B, K, note) {
  // Seen from above it runs across the tail, round the corner and forward beside the flap. Stations [x, z] with the heights of its top, its crease and its foot there [R]
  const mid = D.spline([[-885, 153], [-747, 70], [-690, 65], [-636, 63], [-470, 60], [-320, 57], [-276, 59], [-213, 84], [-150, 86], [-66, 85], [90, 83], [205, 80], [262, 60], [300, 57], [420, 56], [560, 56], [680, 56], [740, 69], [885, 152]]);
  const E = [[3722, 0], [3721, 200], [3718, 400], [3713, 600], [3706, 740], [3692, 820], [3668, 876], [3630, 922], [3580, 952], [3520, 966], [3460, 970], [3424, 970]], S = [0]; for (let i = 1; i < E.length; i++) S.push(S[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]));
  const L = S[S.length - 1], px = D.spline(S.map((s, i) => [s, E[i][0]])), pz = D.spline(S.map((s, i) => [s, E[i][1]])), sp = (V) => D.spline(S.map((s, i) => [s, V[i]])), top = sp([300, 294, 287, 299, 317, 322, 322, 321, 318, 312, 304, 298]), crease = sp([225, 226, 229, 234, 236, 238, 239, 238, 235, 231, 228, 226]), foot = sp([80, 80, 60, 57, 69, 110, 148, 152, 150, 146, 160, 196]);
  const T = (z) => top(sOf(Math.abs(z))), C = (z) => crease(sOf(Math.abs(z))), sOf = (z) => { let a = 0, b = S[7]; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (pz(m) < z) a = m; else b = m; } return a; }, X = (z) => px(sOf(Math.min(920, Math.abs(z))));
  const at = (d) => (u, v, o) => { const z = -u, c = C(z); o[0] = X(z) - 0.10 * Math.max(0, c - v) - 0.35 * Math.max(0, v - c - 4) + d; o[1] = v; o[2] = z; return o; };
  const ring = (s, sign, shrink = 0) => {
    const x = px(s), z = pz(s) * sign, dx = px(s + 1) - px(s - 1), dz = (pz(s + 1) - pz(s - 1)) * sign, l = Math.hypot(dx, dz) || 1, N = [dz / l * sign, -dx / l * sign], t = top(s) - shrink, c = crease(s) - shrink * 0.2, f = (Math.abs(z) < 885 ? Math.min(mid(z), c - 40) : foot(s)) + shrink * 1.2, in1 = D.lerp(170, 84, smooth(820, 960, Math.abs(z)));
    return [[-in1, t - 5], [-58, t], [-48, t - 0.8], [-40, t - 3], [-9, c + 12], [-4, c + 6], [-1, c], [0, c - 6], [-10, lerp(c, f, 0.5)], [-20, f + 14], [-25, f + 5], [-33, f], [-in1, f + 4]].map(([a, y]) => [x + N[0] * (a - shrink), y, z + N[1] * (a - shrink)]);
  };
  const st = []; for (let s = 0; s < L; s += pz(s) > 800 ? 9 : 16) st.push(s);
  for (const sign of [1, -1]) {
    const rows = [...st.map(s => ring(Math.max(1, s), sign)), ring(L - 6, sign, 1.5), ring(L - 1, sign, 5), ring(L - 0.5, sign, 11)]; if (sign > 0) rows[0] = rows[0].map(p => [p[0], p[1], 0]); else rows[0] = rows[0].map(p => [p[0], p[1], 0]);
    let g = bands(rows); const n = g.attributes.normal, q = g.attributes.position; let up = 0; for (let i = 0; i < n.count; i++) if (Math.abs(q.getY(i) - 300) < 30) up += n.getY(i); if (up < 0) g = bands(rows, true); B.add(g, 'trim');
    const P = rows[rows.length - 1], c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), pos = [...c], idx = []; for (const p of P) pos.push(...p); for (let j = 1; j <= P.length; j++) idx.push(0, j, j % P.length + 1); const cap = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); cap.computeVertexNormals(); if (cap.attributes.normal.getX(0) > 0) turnOver(cap); B.add(cap, 'trim');
    // the seam where the corner piece begins
    B.add(tube(ring(S[7] + 30, sign, -0.2).slice(1, 12), 1.1, { n: 6, r: 3 }), 'dark');
  }
  // plate, its housing, sensors, bolts, step grip
  B.add(drape(plate(dense(U([[727, 70, 8], [319, 70, 8], [319, 250, 8], [727, 250, 8]]), 40), 18, { e: 4, corner: 4, n: 2, holes: [U([[704, 82, 8], [390, 82, 8], [390, 238, 8], [704, 238, 8]])] }), at(-6)), 'trim'); B.add(drape(plate(U([[704, 82, 8], [390, 82, 8], [390, 238, 8], [704, 238, 8]]), 3, { e: 1, corner: 8 }), at(-4)), 'dark');
  // no plate on it: the flat bracket with its four screws
  B.add(drape(plate(dense(U([[700, 84, 10], [394, 84, 10], [394, 236, 10], [700, 236, 10]]), 40), 6, { e: 1.6, corner: 8, n: 2 }), at(-3)), 'trim');
  for (const [z, y] of [[636, 220], [458, 220], [636, 100], [458, 100]]) { B.add(stand(plate(circle(0, 0, 8, 24), 1.4, { e: 0.6, corner: 0, n: 1 }), at(3), -z, y), 'satin'); B.add(stand(bolt(5, 3, { sides: 6 }), at(4), -z, y), 'bolt'); }
  for (const z of [715, 379]) B.add(stand(plate(box(-6, 6, -20, 20, 3), 6, { e: 2, corner: 3, n: 2 }), at(8), -z, 160), 'lamp');
  for (const z of [812, 300, -290, -800]) { B.add(stand(plate(circle(0, 0, 15, 26), 2, { e: 0.8, corner: 0, n: 1, holes: [circle(0, 0, 12.5, 26)] }), at(0), -z, 160), 'grey'); B.add(stand(plate(circle(0, 0, 12.2, 26), 1.4, { e: 0.6, corner: 0, n: 1 }), at(0), -z, 160), 'trim'); }
  // the step: ribs in rows over both ends, and a plain ribbed strip between [R]
  for (const s of [1, -1]) for (let i = 0; i < 26; i++) for (let k = 0; k < 4; k++) { const z = s * (470 + i * 15.5 + k * 3), x = X(z) - 76 - k * 26; if (Math.abs(z) < 880 && !(i === 12 || i === 13)) B.add(plate([[-10.5, -4], [10.5, -4], [10.5, 4], [-10.5, 4]], 4, { e: 1.4, corner: 0, n: 1 }).rotateX(-Math.PI / 2).translate(x, T(z) - 1.6, z), 'trim'); }
  void note;
  // under it, and there whatever bumper is on: tow loop, hitch, socket, exhaust tips
  K.add(tube([[3560, 66, 504], [3640, 40, 504], [3700, -22, 512], [3706, -36, 557], [3700, -22, 603], [3640, 40, 611], [3560, 66, 611]].map(([x, y, z]) => [x, y, -z]), 10, { r: 34, n: 12 }), 'under');
  { const sq = (a) => [[-a, -a], [a, -a], [a, a], [-a, a]], h = plate(sq(33).map(p => [...p, 6]), 150, { e: 2, corner: 6, holes: [sq(25).map(p => [...p, 3])] }).rotateY(Math.PI / 2).translate(3556, 38, 4); K.add(h, 'under'); K.add(plate(sq(27), 2, { corner: 0, n: 1 }).rotateY(Math.PI / 2).translate(3620, 38, 4), 'dark'); }
  // trailer plug with its lid and hinge ears, on the bracket that also holds the hitch [R]
  K.add(roundBox(58, 54, 92, 9, 3).translate(3652, 40, 170), 'trim'); K.add(roundBox(10, 44, 42, 4, 2).translate(3683, 42, 192), 'grey'); K.add(roundBox(10, 44, 40, 4, 2).translate(3683, 42, 147), 'grey'); for (const z of [118, 222]) K.add(roundBox(26, 30, 16, 5, 2).translate(3664, 42, z), 'trim');
  K.add(plate([[-118, -26, 12], [-70, -26, 12], [-52, -44, 10], [52, -44, 10], [70, -26, 12], [250, -26, 12], [250, 34, 8], [-118, 34, 8]], 7, { e: 1.5, corner: 6, back: true, holes: [circle(-88, 2, 11, 20), circle(88, 0, 12, 20)] }).rotateY(-Math.PI / 2).translate(3632, 22, 4), 'gloss'); K.add(bolt(11, 8, { sides: 6 }).rotateY(Math.PI / 2).translate(3634, 30, 244), 'satin'); K.add(roundBox(130, 40, 900, 8, 2).translate(3500, 92, 0), 'under');
  // two tips side by side: each widens from its pipe and is cut a little aslant, longer at the top [R]
  for (const z of [398, 318]) {
    const all = merge([facing(lathe([[[31, 0], [31, 60], [33, 78], [38, 110], [39.5, 150], [39.5, 186]]], { segs: fewer(40, 12) }), 100, 0), facing(lathe([[[36.5, 186], [36.5, 150], [35, 110], [29, 78], [28, 0]]], { segs: fewer(40, 12) }), 100, 90), facing(lathe([[[39.5, 186], [38, 188.5], [36.5, 186]]], { segs: fewer(40, 12) }), 100, 0), plate(circle(0, 0, 29, 32), 2, { e: 0.5, corner: 0, n: 1 }).translate(0, 0, 40)]);
    const p = all.attributes.position; for (let k = 0; k < p.count; k++) { const t = Math.max(0, p.getZ(k) - 78) / 110; p.setZ(k, p.getZ(k) + p.getY(k) * 0.42 * t); }
    K.add(all.rotateY(Math.PI / 2).rotateZ(-0.05).translate(3405, 6, z), 'steel');
  }
}
function buildSpare(B) {
  const S = D.SPARE;
  B.add(plate(circle(0, 0, 212, 64), 4, { e: 1, corner: 0, n: 1 }).rotateY(Math.PI / 2).translate(3722, S.y, 0), 'dark');
  // the carrier behind the wheel, the hub cap in front, the high brake light on its bracket
  B.add(plate([[-150, -120, 40], [150, -120, 40], [150, 120, 40], [-150, 120, 40]], 90, { e: 12, corner: 30 }).rotateY(Math.PI / 2).translate(3650, S.y, 0), 'trim'); B.add(facing(lathe([[[88, 0], [88, 150], [70, 170], [0, 170]]], { segs: fewer(40, 12) }), 80, 0).rotateY(Math.PI / 2).translate(3700, S.y, 0), 'trim');
  B.add(plate([[-110, 0, 10], [110, 0, 10], [80, 330, 10], [-80, 330, 10]], 16, { e: 4, corner: 8 }).rotateY(Math.PI / 2).translate(3668, 780, 0), 'trim');
  const lens = [[-178, 1112, 8], [172, 1112, 8], [184, 1160, 8], [-190, 1160, 8]].map(([z, y, r]) => [-z, y, r]), house = [[-150, 1086, 14], [150, 1086, 14], [202, 1112, 6], [206, 1158, 12], [190, 1169, 10], [-190, 1169, 10], [-206, 1158, 12], [-202, 1112, 6]].map(([u, y, r]) => [u - 6, y, r]);
  const f = (d) => (u, v, o) => { o[0] = 3762 + d - 0.00012 * u * u; o[1] = v; o[2] = -u; return o; };
  B.add(drape(plate(dense(house, 40), 92, { e: 8, corner: 4, n: 3 }), f(-92)), 'trim'); { // one smooth lens with rounded ends; inside it a mirrored floor in five fields with fine lying ribs [R]
    const L = [[-189, 1139, 26], [-172, 1113, 18], [160, 1113, 18], [177, 1139, 26], [170, 1160, 14], [-182, 1160, 14]], S = (k, q = k) => L.map(([u, y, r]) => [-6 + (u + 6) * k, 1137 + (y - 1137) * q, r]);
    B.add(drape(plate(dense(roundPoly(S(1), 14, fewer(8, 3)).map(p => [...p, 0]), 24), 4, { e: 1.2, corner: 0, n: 1 }), f(-1)), 'inred');
    for (const [u, w] of [[-139, 58], [-73, 58], [-6, 60], [61, 58], [127, 58]]) B.add(drape(plate(dense(box(u - w / 2, u + w / 2, 1119, 1154, 9), 20), 4, { e: 3.2, corner: 0, n: 3 }), f(2.6)), 'ledoff');
    B.add(drape(plate(dense(roundPoly(S(1.01, 1.04), 14, fewer(8, 3)).map(p => [...p, 0]), 24), 19, { e: 13, corner: 0, n: 8 }), f(0)), 'redglass'); }
}
export function buildRear(M, { note = () => {} } = {}) { const B = new Bag(M, 'rear', TAIL('rear-middle')), C = new Bag(M, 'bumper-rear', TAIL('bumper-rear-middle')), T = new Bag(M, 'top-rear'), H = new Bag(M, 'gate-hinge'), say = (s) => note('rear: ' + s); buildLamps(B, say); buildGate(B, say, T, H); buildBumper(C, B, say); buildSpare(B); const G = B.done(); G.add(C.done(), T.done(), H.done()); return G; }

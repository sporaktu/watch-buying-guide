// Wheels and tires: 37 x 12.50 R17 all-terrain tires with real tread blocks, on the six-pair spoked wheel of Ford's own pictures.
// Worked out with the axle along z, z pointing out of the truck.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { geometry, plate, merge } from '../shapes.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { ringWord, word } from '../letters.js';
import { PITCH, ACROSS } from '../materials.js';
import * as D from './dims.js';

const R = D.TIRE.r, ROUNDS = 26;            // the pattern comes 26 times round
// the groove floor from the middle of the tread out and down the side: [z, r]
const LINE = [[0, R - 19], [40, R - 19.3], [80, R - 20.4], [110, R - 22.5], [126, R - 25], [136, R - 30], [143, R - 39], [148, R - 51], [152.5, R - 65], [156, R - 82], [157, R - 98]];
const LEN = [0]; for (let i = 1; i < LINE.length; i++) LEN.push(LEN[i - 1] + Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]));
const sz = D.spline(LEN.map((l, i) => [l, LINE[i][0]])), sr = D.spline(LEN.map((l, i) => [l, LINE[i][1]])), END = LEN[LEN.length - 1];
/** The place t across the tread (from the middle), and which way is up there. */
function across(t) { const a = Math.min(END, Math.abs(t)), s = t < 0 ? -1 : 1, e = 0.5, dz = sz(Math.min(END, a + e)) - sz(Math.max(0, a - e)), dr = sr(Math.min(END, a + e)) - sr(Math.max(0, a - e)), l = Math.hypot(dz, dr); return { z: s * sz(a), r: sr(a), nz: -dr / l * s, nr: dz / l }; }

/** A block drawn flat (x along the tire, y across it, z up), wrapped on. */
function wrap(g, s0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, k = 2 * Math.PI / (ROUNDS * PITCH);
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) + s0, t = p.getY(i), h = p.getZ(i), a = across(t), w = s * k, c = Math.cos(w), q = Math.sin(w), r = a.r + a.nr * h, N = [n.getX(i), n.getY(i), n.getZ(i)];
    p.setXYZ(i, r * c, r * q, a.z + a.nz * h);
    const rr = -a.nz * N[1] + a.nr * N[2], zz = a.nr * N[1] + a.nz * N[2]; n.setXYZ(i, rr * c - N[0] * q, rr * q + N[0] * c, zz); if (h < 1) uv.setXY(i, 0.5, 0.94); else uv.setXY(i, s / PITCH, 0.5 + t / ACROSS);
  }
  return g;
}
/** A lug that runs over the shoulder: rows [t, s0, s1, height]. */
function lug(rows, m = 1) {
  const pos = [], nor = [], uv = [], idx = [], put = (s, t, h, n) => { pos.push(m * s, m * t, h); nor.push(m * n[0], m * n[1], n[2]); uv.push(0, 0); return pos.length / 3 - 1; }, quad = (a, b, c, d) => idx.push(a, b, c, a, c, d), n = rows.length, e = 1.6;
  const strip = (L, f) => { const I = L.map(f); for (let i = 0; i < I.length - 1; i++) quad(I[i][0], I[i][1], I[i + 1][1], I[i + 1][0]); };
  strip(rows, ([t, a, b, h]) => [put(a + e, t, h, [0, 0, 1]), put(b - e, t, h, [0, 0, 1])]);
  for (const k of [0, 1]) { const s = k ? 1 : -1, o = (r) => r[1 + k], f = ([t, , , h], i) => { const x = o(rows[i]), u = [put(x - s * e, t, h, [s * 0.6, 0, 0.8]), put(x, t, h - e, [s * 0.9, 0, 0.4])]; return k ? u : u.reverse(); }, g = (r) => { const x = o(r), u = [put(x, r[0], r[3] - e, [s, 0, 0]), put(x + s * 1.2, r[0], -1, [s, 0, 0])]; return k ? u : u.reverse(); }; strip(rows, f); strip(rows, g); }
  for (const i of [0, n - 1]) { const [t, a, b, h] = rows[i], s = i ? 1 : -1, y = t + s * (i ? 2.5 : 1), v = [put(a, t, h - (i ? 0 : e), [0, s, 0.3]), put(b, t, h - (i ? 0 : e), [0, s, 0.3]), put(b, y, -1, [0, s, 0]), put(a, y, -1, [0, s, 0])]; if (i) quad(v[0], v[1], v[2], v[3]); else quad(v[1], v[0], v[3], v[2]); }
  return geometry(pos, nor, uv, idx);
}
// one repeat of the tread for t > 0; the other side is the same turned half round
const LUGS = [
  [[90, 14, 36, 19], [98, 5, 43, 19], [112, 3, 44, 19.2], [130, 3, 44, 19], [140, 3, 44, 17], [150, 4, 44, 14.5], [163, 6, 42, 11], [178, 9, 41, 8], [192, 11, 36, 6], [204, 17, 31, 4.6]],
  [[96, 68, 93, 19], [105, 61, 99, 19], [118, 60, 100, 19.2], [130, 60, 100, 19], [140, 60, 100, 15], [150, 61, 100, 11.5], [163, 62, 98, 9], [178, 65, 97, 7], [189, 70, 92, 5]],
];
// interlocking blocks with broken edges, two rows on each side of the middle
const BLOCKS = [
  [[2, 53], [17, 44], [27, 52], [40, 45], [53, 57], [47, 67], [50, 77], [35, 80], [27, 72], [17, 84], [3, 80], [6, 68], [-5, 63]],
  [[59, 48], [74, 40], [83, 49], [96, 43], [107, 55], [100, 66], [104, 76], [89, 84], [80, 74], [70, 83], [58, 78], [62, 66], [53, 58]],
  [[6, 3], [21, 1], [26, 9], [41, 5], [49, 17], [41, 26], [45, 35], [30, 40], [23, 31], [10, 40], [-2, 33], [3, 22], [-6, 13]],
  [[61, 4], [77, -1], [84, 7], [98, 4], [105, 16], [97, 25], [99, 33], [86, 36], [79, 28], [66, 37], [54, 31], [59, 20], [51, 13]],
];
const SIDE = [[157, 365], [158, 366.5], [158.6, 364], [158.4, 350], [156.5, 325], [152, 300], [145.5, 278], [137, 258], [131, 246], [126, 238], [118, 234]];      // the smooth side down to the rim: [z, r]
const sideZ = D.spline([...SIDE].slice(2).reverse().map(([z, r]) => [r, z]));

function tire(fine) {
  const L = [], turn = (g) => g;
  for (let k = 0; k < ROUNDS; k++) for (const m of [1, -1]) {
    const s0 = k * PITCH + (m < 0 ? 40 : 0), c = [28, 80, 21, 78];
    for (const l of LUGS) L.push(wrap(lug(l, m), s0));
    BLOCKS.forEach((b, i) => L.push(wrap(plate((k & 1 ? b.map(([x, y]) => [2 * c[i] - x - 3, y]) : b).map(([x, y]) => [m * x, m * y]), 19, { e: 1.6, corner: 0, n: 1 }), s0)));      // every other round turned about, so that no row repeats at once
  }
  const body = lathe([[...SIDE].reverse().map(([z, r]) => [r, z]).concat([...LINE].reverse().map(([z, r]) => [r, z]).slice(1), LINE.slice(1).map(([z, r]) => [r, -z]), SIDE.slice(1).map(([z, r]) => [r, -z]))], { segs: 120 });
  facing(body, [0, 0], 300);
  const w = { gap: 0.46, wide: 1.12, weight: 0.27, space: 0.55, soft: 0.7 }, z = sideZ;
  L.push(body, ringWord('BFGoodrich', { r: 303, mid: 133, size: 36, z, rise: 1.7, ...w }), ringWord('All-Terrain', { r: 303, mid: 2, size: 36, z, rise: 1.7, ...w }), ringWord('T/A', { r: 303, mid: -74, size: 36, z, rise: 1.7, ...w }), ringWord('KO2', { r: 305, mid: -98, size: 22, z, rise: 2, ...w }));
  if (fine) {
    L.push(ringWord('LOAD RANGE C  37X12.50R17LT  116 S', { r: 262, mid: 96, size: 9, z, rise: 0.8, weight: 0.17, gap: 0.42 }), ringWord('TUBELESS  RADIAL', { r: 262, mid: 200, size: 7, z, rise: 0.8, weight: 0.17, gap: 0.42 }), ringWord('Baja', { r: 324, mid: 71, size: 13, z, rise: 1, weight: 0.2, gap: 0.3 }), ringWord('Champion', { r: 303, mid: 70, size: 13, z, rise: 1, weight: 0.2, gap: 0.3 }));
  }
  for (const g of L) { if (g.attributes.uv && L.indexOf(g) < ROUNDS * 12) continue; const u = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, g !== body ? 0.055 : Math.hypot(P.getX(i), P.getY(i)) > R - 80 ? 0.94 : 0.055); }
  return merge(L.map(g => (g.index ? g : indexed(g))));
}
function indexed(g) { const n = g.attributes.position.count; g.setIndex(Array.from({ length: n }, (_, i) => i)); return g; }
export function turnOver(g) { const ix = g.index.array, n = g.attributes.normal.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < n.length; i++) n[i] = -n[i]; return g; }
/** Turns a lathed skin so that it looks away from the ring (r, z) = `core`, or from the axis if no ring is given. */
function facing(g, core = [0, 0], ring = 0) { const n = g.attributes.normal, p = g.attributes.position; let s = 0; for (let i = 0; i < n.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) || 1, a = r - ring, b = p.getZ(i) - core[1]; s += (n.getX(i) * x + n.getY(i) * y) / r * a + n.getZ(i) * b; } return s < 0 ? turnOver(g) : g; }
/** The weight on it: flat where it meets the ground, a little fuller just above. */
function loaded(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -300) { const t = Math.min(1, (-300 - y) / 135); p.setZ(i, p.getZ(i) * (1 + 0.028 * Math.sin(Math.PI * t))); } if (y < D.GROUND) p.setY(i, D.GROUND); } return g; }

const polar = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)], turned = (P, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return P.map(([x, y, r]) => [x * c - y * s, x * s + y * c, r]); };
function wheel() {
  // the star: a plate with six windows inside the pairs and six slots between them; its middle lies deeper than its rim
  const out = [], holes = [];
  for (let k = 0; k < 6; k++) {
    const a = k * 60;
    out.push(...turned([[206, -92], [213, -62, 4], [213, -58, 4], [199, -52, 4], [199, 52, 4], [213, 58, 4], [213, 62, 4], [206, 92]].map(([x, y, r]) => [x, y, r || 2]), a));
    holes.push(turned([[141, -17, 6], [190, -36, 8], [190, 36, 8], [141, 17, 6]], a));
    holes.push(turned([[92, -25, 5], [194, -25, 4], [194, 25, 4], [92, 25, 5]], a + 30));
  }
  const pts = out.map(p => { const r = Math.hypot(p[0], p[1]); return r > 219 ? [p[0] * 219 / r, p[1] * 219 / r, p[2]] : p; });
  const dish = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); p.setZ(i, p.getZ(i) + 66 - 22 * (1 - D.smooth(70, 205, r))); } return g; }, star = dish(plate(pts, 34, { e: 4, corner: 3, n: 3, steps: 3, holes }));
  // on each pair a raised Y, a finger's breadth in from the star's own edge
  const P = (u, d, m) => { const c = 0.8660254, q = 0.5; return [u * c + d * q, m * (u * q - d * c)]; }, Y = [];
  for (let k = 0; k < 6; k++) Y.push(plate(turned([[...P(207, 29, -1), 3], [...P(207, 53, -1), 3], [138, -16, 5], [138, 16, 5], [...P(207, 53, 1), 3], [...P(207, 29, 1), 3], [...P(92, 29, 1), 8], [...P(92, 29, -1), 8]], k * 60), 11, { e: 3, corner: 3, n: 3, steps: 3 }).translate(0, 0, 33));
  for (const g of Y) dish(g);
  const rim = [facing(lathe([[[190, 60], [196, 74], [212, 84], [217, 100], [222, 111], [229, 117], [237, 117], [240, 112], [240, 104], [232, 98]]], { segs: 96 }), [0, 90], 232), facing(lathe([[[232, -118], [212, -112], [196, -96], [190, -60], [190, 60]]], { segs: 72 }), [0, 0], 400), facing(lathe([[[240, -112], [238, -118], [232, -118]]], { segs: 72 }), [0, -100], 230)];
  const hub = facing(lathe([[[104, 40], [104, 66], [101, 72], [96, 75], [56, 77]], [[52, 76], [51, 90], [49, 93.5], [45, 95], [0, 95]]], { segs: 48 }), [0, 0], 0);
  const seat = []; for (let k = 0; k < 6; k++) { const g = lathe([[[25, 60], [25, 80], [23, 82], [19, 82], [17, 77]]], { segs: 20 }); facing(g, [0, 80], 0); g.translate(...polar(69.85, 30 + 60 * k), 0); seat.push(g); }
  return merge([star, ...Y, ...rim, hub, ...seat]);
}
function nuts() {
  const L = []; for (let k = 0; k < 6; k++) { const [x, y] = polar(69.85, 30 + 60 * k), a = plate(Array.from({ length: 6 }, (_, i) => polar(13.5, i * 60 + 12)), 24, { e: 2.5, corner: 1, n: 2, steps: 1 }).translate(x, y, 72), b = lathe([[[0, 104], [5, 103.2], [9, 100.5], [11.4, 95]]], { segs: 16 }); if (b.attributes.normal.getZ(0) < 0) turnOver(b); L.push(a, b.translate(x, y, 0)); }
  return merge(L);
}

export function buildWheels(M, { fine = 1 } = {}) {
  const G = new THREE.Group(), T = D.TIRE, face = new THREE.Matrix4(), road = [], half = new THREE.Matrix4().makeRotationY(Math.PI);
  for (const [x, z] of [[0, T.front], [D.WHEELBASE, T.rear]]) { road.push(new THREE.Matrix4().makeTranslation(x, 0, z)); road.push(new THREE.Matrix4().makeTranslation(x, 0, -z).multiply(half)); }
  const spare = face.clone().makeTranslation(D.SPARE.x, D.SPARE.y, D.SPARE.z).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(0.35));
  const many = (name, g, m, at) => { const o = new THREE.InstancedMesh(g, m, at.length); at.forEach((a, i) => o.setMatrixAt(i, a)); o.name = name; o.frustumCulled = false; G.add(o); };
  const t = tire(fine), one = new THREE.Mesh(t.clone(), M.tread); one.name = 'spare'; one.applyMatrix4(spare); G.add(one);
  many('tire', loaded(t), M.tread, road);
  const all = [...road, spare]; many('wheel', wheel(), M.wheel, all); many('nuts', nuts(), M.chrome, all);
  const bar = merge([plate([[-33, -11.5], [33, -11.5], [33, 11.5], [-33, 11.5]], 3, { e: 0.8, corner: 2 }).translate(0, 0, 93)]);
  many('cap', bar, M.steel, all);
  many('cap-word', word('FORD', { o: [0, -5.5, 95.8], x: [1, 0, 0], y: [0, 1, 0], size: 11, rise: 0.7, sink: 0.3, mid: true, wide: 1.2, weight: 0.2 }), M.gloss, all);
  // brakes, seen between the spokes
  const disc = lathe([[[92, 30], [176, 30], [177, 28], [177, 2], [176, 0], [92, 0]], [[92, 30], [90, 46], [40, 48], [0, 48]]], { segs: 64 }); { const n = disc.attributes.normal; if (n.getZ(0) < 0) turnOver(disc); }
  many('disc', disc, M.steel, road);
  const cal = plate([[-88, 108, 12], [88, 108, 12], [104, 178, 16], [60, 200, 20], [-60, 200, 20], [-104, 178, 16]], 62, { e: 6, corner: 10 }).translate(0, 0, -12); many('caliper', cal, M.iron, road.map((m, i) => m.clone().multiply(new THREE.Matrix4().makeRotationZ((i % 2 ? 1 : -1) * (i < 2 ? -1.25 : 1.25)))));
  return G;
}

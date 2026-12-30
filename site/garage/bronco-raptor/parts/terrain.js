// Ground to stand the truck on: earth, rock and a steel ramp, each lying on the studio's floor. World places, mm: the truck's front hubs come to x 0, its rear
// ones to x 2949. What a wheel stands on is read off these very shapes (heights), so no tire floats or sinks. [R] off photographs of real trucks in each place.
import * as THREE from '../../../watch3d/vendor/three.module.js';
import { detail, fewer } from '../../detail.js';
import { earth, deck } from '../../earth.js';
import { roundBox, tube, merge, plate } from '../../shapes.js';
import { bar, hex, boss } from '../../turned.js';
import { WHEELBASE as X, TIRE, GROUND as FLOOR } from '../dims.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// even noise from whole numbers only, so that every browser and node draw the same rock
const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), g = (a, b, c) => hash(i + a, j + b, k + c); return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w) * 2 - 1; }
const fbm = (x, y, z, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; z = z * 2.03 + 9.2; a *= 0.5; } return s; };
const rng = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** A net over a ball, n squares to each side of a cube, every corner kept once. */
const ball = (() => { const kept = new Map(); return (n) => { if (kept.has(n)) return kept.get(n); const at = new Map(), P = [], I = [], id = (p) => { const l = Math.hypot(...p), k = p.map(v => Math.round(v * 1e4)).join(); let i = at.get(k); if (i === undefined) { at.set(k, i = P.length); P.push(p.map(v => v / l)); } return i; }, warp = (t) => Math.tan(t * Math.PI / 4);
  for (const [a, b, c, s] of [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]]) { const G = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const p = [0, 0, 0]; p[a] = warp(2 * i / n - 1); p[b] = warp(2 * j / n - 1); p[c] = s; G.push(id(p)); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i, q = [G[o], G[o + 1], G[o + n + 2], G[o + n + 1]]; if (s < 0) q.reverse(); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const r = { P, I }; kept.set(n, r); return r; }; })();
/** A rock: a ball cut by flat faces whose edges have worn (`crisp`: the higher, the sharper), then roughened. half: its half sizes; box: near-upright faces, as slabs break. */
function rock({ at, half, seed = 1, cuts = 16, crisp = 12, rough = 0.05, turn = 0, n = 24, box = false, floor = null }) {
  const r = rng(seed * 7919 + 13), F = []; if (box) { for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) F.push([x + (r() - 0.5) * 0.22, y + (r() - 0.5) * 0.10, z + (r() - 0.5) * 0.22, 0.90 + 0.08 * r()]); F.push([(r() - 0.5) * 0.05, 1, (r() - 0.5) * 0.05, 0.96], [0, -1, 0, 0.96]); for (let i = 0; i < 5; i++) { const a = r() * 6.283; F.push([Math.cos(a), (r() - 0.35) * 0.9, Math.sin(a), 1.12 + 0.12 * r()]); } } else for (let i = 0; i < cuts; i++) { const y = 1 - 2 * (i + 0.5) / cuts, a = i * 2.39996 + r() * 0.9, q = Math.sqrt(1 - y * y); F.push([q * Math.cos(a), y, q * Math.sin(a), 0.74 + 0.24 * r()]); }
  for (const f of F) { const l = Math.hypot(f[0], f[1], f[2]); f[0] /= l; f[1] /= l; f[2] /= l; } const { P, I } = ball(Math.max(2, n)), pos = new Float32Array(3 * P.length), c = Math.cos(turn), s = Math.sin(turn), big = Math.max(...half);
  P.forEach(([x, y, z], i) => { let q = 0; for (const f of F) { const d = (x * f[0] + y * f[1] + z * f[2]) / f[3]; if (d > 0) q += d ** crisp; } const k = q ** (-1 / crisp); let a = x * k * half[0], b = y * k * half[1], e = z * k * half[2]; const o = seed * 5.3, w = 1 + rough * (fbm(a / big * 2.2 + o, b / big * 2.2, e / big * 2.2, 5) * 1.6 + 0.35 * fbm(a / 46 + o, b / 46, e / 46, 3) * Math.min(1, 120 / big)); a *= w; b *= w; e *= w; pos[3 * i] = at[0] + a * c + e * s; pos[3 * i + 1] = at[1] + b; pos[3 * i + 2] = at[2] - a * s + e * c; if (floor !== null) pos[3 * i + 1] = Math.max(floor, pos[3 * i + 1]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(2 * P.length).fill(1), 2)); return g;
}
/** How the ground comes down at its border, as a piece cut out and rounded off: e from rim(), h its height there. */
const lip = (e, h) => { const t = clamp(e * 420 / (110 + 0.55 * Math.abs(h))); return Math.sqrt(1 - (1 - t) ** 2); };
/** Earth: high(x, z) over the floor on a net of squares, cut off where rim(x, z) comes down to 0; the net's outer corners are drawn in to that line, so the border runs smooth. */
function field([x0, z0, x1, z1], high, rim, cell) {
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell), id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), pos = [], uv = [], idx = [], E = (i, j) => rim(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz);
  const corner = (i, j) => { const o = j * (nx + 1) + i; if (id[o] < 0) { id[o] = pos.length / 3; let x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, e = E(i, j); for (let k = 0; k < 6 && e < 0; k++) { const a = (rim(x + 4, z) - rim(x - 4, z)) / 8, b = (rim(x, z + 4) - rim(x, z - 4)) / 8, q = Math.min(60, -e / Math.hypot(a, b)) / Math.hypot(a, b); x += a * q; z += b * q; e = rim(x, z); } e = Math.max(0, e); pos.push(x, FLOOR + 1.5 + high(x, z) * lip(e, high(x, z)), z); uv.push(clamp(e), 0); } return id[o]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (Math.max(E(i, j), E(i + 1, j), E(i, j + 1), E(i + 1, j + 1)) <= 0) continue; const a = corner(i, j), b = corner(i + 1, j), c = corner(i + 1, j + 1), d = corner(i, j + 1); if ((i + j) & 1) idx.push(a, d, b, b, d, c); else idx.push(a, d, c, a, c, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** The highest place of the shapes over every spot of a net, for what the tires feel. */
function heights(shapes, [x0, z0, x1, z1], cell = 10) {
  const nx = Math.ceil((x1 - x0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1, H = new Float32Array(nx * nz).fill(FLOOR); let top = FLOOR;
  for (const g of shapes) { const p = g.attributes.position.array, I = g.index.array; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ax = (p[a] - x0) / cell, az = (p[a + 2] - z0) / cell, bx = (p[b] - x0) / cell, bz = (p[b + 2] - z0) / cell, cx = (p[c] - x0) / cell, cz = (p[c + 2] - z0) / cell, d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(d) < 1e-9) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 1e-6)); j <= Math.min(nz - 1, Math.max(az, bz, cz) + 1e-6); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-6)); i <= Math.min(nx - 1, Math.max(ax, bx, cx) + 1e-6); i++) { const u = ((bx - i) * (cz - j) - (cx - i) * (bz - j)) / d, v = ((cx - i) * (az - j) - (ax - i) * (cz - j)) / d, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const y = u * p[a + 1] + v * p[b + 1] + w * p[c + 1]; if (y > H[j * nx + i]) { H[j * nx + i] = y; if (y > top) top = y; } } } }
  return { top, high: (x, z) => { const u = (x - x0) / cell, v = (z - z0) / cell; if (u < 0 || v < 0 || u >= nx - 1 || v >= nz - 1) return FLOOR; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * nx + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + nx] * (1 - a) + H[o + nx + 1] * a) * b; } };
}
/** Where the ground's surface lies: what field() draws. */
const surface = (high, rim) => (x, z) => FLOOR + 1.5 + high(x, z) * lip(rim(x, z), high(x, z));
const HUBS = [[0, TIRE.front], [0, -TIRE.front], [X, TIRE.rear], [X, -TIRE.rear]], clear = (x, z, more = 0) => HUBS.every(([a, b]) => Math.abs(x - a) > 330 + more || Math.abs(z - b) > 240 + more);
/** Loose stones on a ground, none of them where a wheel stands. */
function stones(seed, n, [x0, z0, x1, z1], high, rim, { least = 14, most = 70, near = () => 1 } = {}) { const r = rng(seed), L = []; for (let i = 0, all = 0; i < fewer(n, Math.ceil(n / 3)) && all < n * 6; all++) { const x = mix(x0, x1, r()), z = mix(z0, z1, r()), s = least + (most - least) * r() ** 3.2; if (rim(x, z) < 0.3 || !clear(x, z, s) || r() > near(x, z)) { r(); continue; } i++; L.push(rock({ at: [x, FLOOR + 1.5 + high(x, z) * lip(rim(x, z), high(x, z)) + s * 0.18, z], half: [s * (0.8 + 0.5 * r()), s * (0.45 + 0.35 * r()), s * (0.7 + 0.5 * r())], seed: 100 + Math.floor(r() * 9999), cuts: 9, crisp: 16, rough: 0.05, turn: r() * 6.28, n: detail.k < 0.5 || s < 50 ? 2 : 3 })); } return merge(L); }

const oval = (cx, cz, a, b, seed) => (x, z) => { const u = (x - cx) / a, v = (z - cz) / b, d = (Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6) ** (1 / 2.6); return (1 - d) * Math.min(a, b) / 420 + 0.10 * fbm(x / 520 + seed, z / 520, seed, 4); };
const rough = (seed, a = 16) => (x, z) => a * (1 + fbm(x / 640 + seed, z / 640, 1.7, 3)) + 5 * fbm(x / 95 + seed, z / 95, 4.2, 3);
const cell = () => (detail.k >= 0.9 ? 60 : detail.k > 0.5 ? 70 : 104), many = (n) => Math.max(6, Math.round(n * Math.min(1, 0.25 + 0.75 * detail.k)));

/** Puts a scene together. solid: [[shape, material]] that the wheels feel; loose: what they do not; the rest says how the truck is set. */
function scene(M, o, name, box, solid, loose, set) {
  const G = new THREE.Group(); for (const [i, [g, mat]] of [...solid, ...loose].entries()) { const m = new THREE.Mesh(g, mat); m.name = `${name} ${i}`; G.add(m); }
  G.userData.scene = { id: name, cut: detail.k, rack: 0, bar: false, low: FLOOR, ...heights(solid.map(s => s[0]), box), ...set }; return G;
}
const looks = (M, o) => earth(M, o?.shared);

/** The driver's front wheel up on a boulder, the other three on the ground. */
export function boulder(M, o) {
  const E = looks(M, o), box = [-1750, -2250, 4750, 2500], rim = oval(1440, 110, 3080, 2230, 3.1), r = rough(2.2), high = (x, z) => 26 + r(x, z) + 60 * Math.exp(-(((x + 40) / 820) ** 2) - (((z - 1000) / 700) ** 2));
  const rocks = [rock({ at: [-60, FLOOR + 215, 985], half: [690, 385, 560], seed: 11, cuts: 15, crisp: 13, rough: 0.075, turn: 0.4, n: many(40) }), rock({ at: [560, FLOOR + 60, 1330], half: [240, 150, 190], seed: 5, cuts: 13, crisp: 12, rough: 0.06, turn: 1.2, n: many(18) }), rock({ at: [-820, FLOOR + 40, 420], half: [260, 130, 210], seed: 8, cuts: 13, crisp: 12, rough: 0.06, turn: 2.0, n: many(18) })];
  return scene(M, o, 'boulder', box, [[field(box, high, rim, cell()), E.dirt], [merge(rocks), E.granite]], [[stones(21, 150, box, high, rim, { near: (x, z) => 0.25 + Math.exp(-((x / 1200) ** 2) - (((z - 900) / 900) ** 2)) }), E.granite]], { bar: false, air: 0.55 });
}
/** A washout that the truck crosses at a slant: two wheels down in it, the other two up on its banks. */
export function ditch(M, o) {
  const E = looks(M, o), box = [-1850, -2400, 4800, 2400], rim = oval(1475, 0, 3180, 2260, 7.7), r = rough(5.5), nx = -1882 / 3498, nz = 2949 / 3498, across = (x, z) => x * nx + (z + 939) * nz, high = (x, z) => { const d = Math.abs(across(x, z)) + 110 * fbm(x / 520, z / 520, 6.1, 3), bank = ease(420, 1080, d) * (1 - 0.35 * ease(1500, 2300, d)); return 30 + r(x, z) + 455 * bank + 26 * ease(380, 640, d) * fbm(x / 130, z / 130, 2.5, 3); };
  const L = []; { const q = rng(77); for (let i = 0; i < 9; i++) { const t = 0.12 + 0.76 * q(), side = q() < 0.5 ? 1 : -1, d = side * (560 + 260 * q()), x = 2949 * t + nx * d, z = -939 + 1882 * t + nz * d, s = 70 + 80 * q(); if (clear(x, z, s)) L.push(rock({ at: [x, surface(high, rim)(x, z) - s * 0.1, z], half: [s, s * 0.7, s * 0.85], seed: 40 + i, cuts: 12, crisp: 14, rough: 0.06, turn: q() * 6, n: many(8) })); } }
  return scene(M, o, 'ditch', box, [[field(box, high, rim, cell()), E.dirt]], [[merge(L), E.granite], [stones(33, 170, box, high, rim, { near: (x, z) => (Math.abs(across(x, z)) < 520 ? 1 : 0.25) }), E.granite]], { bar: false, air: 0.55 });
}
/** A ledge of layered sandstone that both front wheels have climbed. */
export function ledge(M, o) {
  const E = looks(M, o), box = [-2050, -2350, 4750, 2350], rim = oval(1340, 0, 3260, 2220, 1.9), r = rough(9.1), high = (x, z) => 24 + r(x, z) + 70 * ease(1050, 640, x) + 330 * Math.max(ease(-560, -1080, x), ease(1230, 1700, Math.abs(z)) * ease(760, 200, x)), L = [], q = rng(515);
  // two courses of slabs, the upper set back; the gaps between them run at a slant
  for (const [y, tall, from, x1, x0] of [[95, 118, 0, 640, -1000], [292, 108, 1, 520, -880]]) { let z = -1560 + 60 * from; while (z < 1500) { const w = 430 + 380 * q(), e = 40 * (q() - 0.5), front = x1 + 70 * (q() - 0.5), rear = x0 + 160 * (q() - 0.5); for (const [a, b] of (q() < 0.55 ? [[front, rear]] : [[front, front - 620 - 160 * q()], [front - 700 - 60 * q(), rear]])) if (a - b > 150) L.push(rock({ at: [(a + b) / 2, FLOOR + y + 5 * (q() - 0.5), z + w / 2 + e * 0.2], half: [(a - b) / 2 * 1.10, tall * 1.06, w / 2 * 1.13], seed: 60 + L.length, crisp: 22, rough: 0.024, box: true, turn: 0.05 * (q() - 0.5), n: many(12) })); z += w; } }
  const blocks = []; for (let i = 0; i < 8; i++) { const x = 760 + 420 * q(), z = -1300 + 2600 * q(), s = 60 + 90 * q(); if (clear(x, z, s)) blocks.push(rock({ at: [x, FLOOR + 40, z], half: [s, s * 0.5, s * 0.8], seed: 90 + i, box: true, crisp: 20, rough: 0.03, turn: q() * 6, n: many(9) })); }
  return scene(M, o, 'ledge', box, [[field(box, high, rim, cell()), E.sand], [merge(L), E.sandstone]], [[merge(blocks), E.sandstone], [stones(45, 150, box, high, rim, { near: (x) => (x > 600 && x < 1500 ? 1 : 0.2) }), E.sandstone]], { bar: false, air: 0.55 });
}
export const SLOPE = 20;
/** Along a hillside: the whole truck leans, the stabilizer bar joined as it is on the road. */
export function slope(M, o) {
  const E = looks(M, o), box = [-1800, -2950, 4750, 2200], rim = oval(1475, -400, 3150, 2480, 4.4), r = rough(3.6), k = Math.tan(SLOPE * Math.PI / 180), high = (x, z) => 30 + r(x, z) + Math.max(0, Math.min((1450 - z) * k, 1000 + (z + 1300) * 0.10, (z + 2900) * 0.8 + 70 * fbm(x / 300, z / 300, 8.8, 3)));
  const L = [], q = rng(99); for (let i = 0; i < 12; i++) { const x = -1000 + 5000 * q(), z = -1300 + 2500 * q(), s = 60 + 110 * q() ** 2; if (clear(x, z, s) && rim(x, z) > 0.6) L.push(rock({ at: [x, surface(high, rim)(x, z) - s * 0.05, z], half: [s, s * 0.6, s * 0.8], seed: 140 + i, cuts: 12, crisp: 13, rough: 0.06, turn: q() * 6, n: many(11) })); }
  return scene(M, o, 'slope', box, [[field(box, high, rim, cell()), E.dirt]], [[merge(L), E.granite], [stones(57, 170, box, high, rim), E.granite]], { bar: true });
}
/** The ramp that clubs measure flex on: 20 degrees, steel, one front wheel driven up it. How far: Ford's own trucks score 723 on it, which is 72.3 % of the wheelbase. */
export const RAMP = { angle: 20, wide: 640, long: 2900, way: 0.723 * X };
export function ramp(M, o) {
  const E = looks(M, o), S = deck(M, o?.shared), a = RAMP.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), mid = TIRE.front, w = RAMP.wide / 2, foot = RAMP.way * c - TIRE.r * s, at = (d, up, z) => [foot - d * c + up * s, FLOOR + 4 + d * s + up * c, mid + z], steel = [], solid = [];
  // the deck: a sheet of expanded metal on a frame of square tube, legs and feet under it
  const n = 24, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (const z of [-w, w]) { pos.push(...at(RAMP.long * i / n, 44, z)); uv.push(RAMP.long * i / n, z); } for (let i = 0; i < n; i++) { const k = 2 * i; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); sheet.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); sheet.setIndex(idx); sheet.computeVertexNormals(); solid.push([sheet, S.sheet]);
  const beam = (p, q, b = 40, h = b) => { const P = new THREE.Vector3(...p), Q = new THREE.Vector3(...q), d = Q.clone().sub(P), g = roundBox(d.length(), h, b, 4, 1), x = d.clone().normalize(), z = Math.abs(x.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), y = z.clone().cross(x).normalize(); g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(P.add(Q).multiplyScalar(0.5))); return g; };
  for (const z of [-w + 20, 0, w - 20]) steel.push(beam(at(60, 20, z), at(RAMP.long, 20, z), 40, 40)); for (let i = 0; i <= 8; i++) steel.push(beam(at(40 + (RAMP.long - 60) * i / 8, 20, -w), at(40 + (RAMP.long - 60) * i / 8, 20, w), 36, 36)); for (const z of [-w - 4, w + 4]) steel.push(beam(at(20, 62, z), at(RAMP.long, 62, z), 8, 60));
  for (const d of [1100, 1850, 2600]) { for (const z of [-w + 20, w - 20]) { const p = at(d, 0, z); steel.push(beam([p[0], FLOOR + 6, p[2]], p, 40)); steel.push(roundBox(110, 8, 110, 2, 1).translate(p[0], FLOOR + 5, p[2])); } const p = at(d, 0, 0); steel.push(beam([p[0], FLOOR + 70, mid - w + 20], [p[0], FLOOR + 70, mid + w - 20], 30)); if (d > 1200) { steel.push(beam([p[0], FLOOR + 90, mid - w + 20], [p[0], p[1] - 30, mid + w - 20], 26)); } }
  for (const z of [-w + 20, w - 20]) { const p = at(1100, 0, z), q = at(2600, 0, z); steel.push(beam([p[0], FLOOR + 70, mid + z], [q[0], FLOOR + 70, mid + z], 30)); steel.push(beam([p[0], FLOOR + 90, mid + z], [at(1850, 0, z)[0], at(1850, 0, z)[1] - 20, mid + z], 28)); steel.push(beam([at(1850, 0, z)[0], FLOOR + 90, mid + z], [q[0], q[1] - 20, mid + z], 28)); }
  // marks painted every 10 in. up the side rail, as judges read them
  const marks = []; for (let d = 254; d < RAMP.long - 60; d += 254) marks.push(beam(at(d - 4, 62, w + 9), at(d + 4, 62, w + 9), 1.2, 52)); void E;
  const G = scene(M, o, 'ramp', [-1300, 500, 2200, 1400], solid, [[merge(steel), S.frame], [merge(marks), M.white]], { bar: false }); G.children[0].castShadow = false; return G;
}

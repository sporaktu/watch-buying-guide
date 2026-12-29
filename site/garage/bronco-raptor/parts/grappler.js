// Nitto Trail Grappler M/T, 40x13.50R17 LT. Size, width and tread depth are Nitto's own figures (39.76 in., 13.58 in., 21/32 in.) [M]; blocks, side
// and lettering are read off Nitto's square-on pictures of tread and side [R]. Forty lugs a side; every other one reaches the parting line.
import * as THREE from '../../../watch3d/vendor/three.module.js';
import * as D from '../dims.js';
import { geometry, plate, merge } from '../../shapes.js';
import { panel, knots } from '../../panel.js';
import { ringWord } from '../../letters.js';
import { fewer, detail } from '../../detail.js';
import { loaded } from '../tire.js';
import { roadTires } from '../wheels.js';

const R = 505, N = 40, P = 2 * Math.PI * R / N, DEEP = 16.7, GROUND = D.GROUND - 40;
/** A line across the tire as [z, r], walked by its length. */
function across(L) { const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const z = D.spline(L.map((p, i) => [S[i], p[0]])), r = D.spline(L.map((p, i) => [S[i], p[1]])), end = S[S.length - 1]; return { end, S, at(t) { const g = Math.sign(t) || 1, a = Math.min(end, Math.abs(t)), h = Math.min(0.5, end / 2), dz = z(Math.min(end, a + h)) - z(Math.max(0, a - h)), dr = r(Math.min(end, a + h)) - r(Math.max(0, a - h)), l = Math.hypot(dz, dr) || 1; return { z: g * z(a), r: r(a), nz: -g * dr / l, nr: dz / l }; } }; }
const TOP = across([[0, 505], [60, 503.6], [110, 500.8], [140, 497.4], [151, 493.6], [158.5, 487], [163, 478], [165.6, 467], [166.6, 459]]), BED = across([[0, 488.3], [60, 487], [110, 484], [136, 480.6], [147, 476], [154, 470], [159, 463], [162, 455]]);
const SIDE = [[162, 458], [164.5, 440], [167, 420], [169.5, 400], [172, 372], [171, 345], [166, 315], [158, 288], [148.5, 265], [139, 249], [128, 238], [118, 232]], sideZ = D.spline([...SIDE].reverse().map(([z, r]) => [r, z]));
const shade = (h) => 0.30 + 0.70 * D.smooth(-DEEP, -1, h);
const paint = (g, k) => { const n = g.attributes.position.count, a = new Float32Array(3 * n); for (let i = 0; i < n; i++) a.fill(typeof k === 'number' ? k : k[i], 3 * i, 3 * i + 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/** Lays a part drawn flat (x across, y along the tire, z up) on the tread, `s0` along; half: turned half round its middle. */
function lay(g0, s0, half = false, k = null) {
  const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal, C = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const f = half ? -1 : 1, t = f * (p.getX(i) + 1.5) - 1.5, s = s0 + f * (p.getY(i) - 181.85), h = p.getZ(i), q = TOP.at(t), w = -s / R, c = Math.cos(w), e = Math.sin(w), a = f * n.getX(i), b = f * n.getY(i), v = n.getZ(i), rr = q.r + q.nr * h, nr = q.nr * v - q.nz * Math.sign(1) * a, nz = q.nz * v + q.nr * a; p.setXYZ(i, rr * c, rr * e, q.z + q.nz * h); n.setXYZ(i, nr * c + b * e, nr * e - b * c, nz); C[i] = k ?? shade(h); }
  return paint(g, C);
}
/** The same on the side: x along, y the radius, z up from the wall. */
function onSide(g0, a0, face = 1, k = null) { const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal, C = new Float32Array(p.count), ix = g.index.array; for (let i = 0; i < p.count; i++) { const r = p.getY(i), h = p.getZ(i), dz = (sideZ(r + 1) - sideZ(r - 1)) / 2, l = Math.hypot(1, dz), w = a0 - p.getX(i) / r, c = Math.cos(w), e = Math.sin(w), rr = r - dz / l * h, a = n.getX(i), b = n.getY(i), v = n.getZ(i), nr = b / l - v * dz / l, nz = v / l + b * dz / l; p.setXYZ(i, rr * c, rr * e, face * (sideZ(r) + h / l)); n.setXYZ(i, nr * c + a * e, nr * e - a * c, face * nz); C[i] = k ?? 0.60 + 0.24 * D.smooth(0, 2, h); } if (face < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } return paint(g, C); }

const A = [[-21.5, 139.4], [-2.2, 169.5], [-14.6, 184], [-64, 211.2], [-74, 198.3], [-55.3, 179.7], [-53.1, 158.6]], LUG = (end) => [[92, 174], [66, 196], [87, 207], [127, 232], [150, 229.5], [end, 227.5], [end, 196.5], [150, 196.5], [130, 190]];
const strip = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / l * w / 2, y = -(b[0] - a[0]) / l * w / 2; return [[a[0] - x, a[1] - y, 0], [a[0] + x, a[1] + y, 0], [b[0] + x, b[1] + y, 0], [b[0] - x, b[1] - y, 0]]; };
function tread(full) {
  const L = [], o = (P0) => { let s = 0; P0.forEach((p, i) => { const q = P0[(i + 1) % P0.length]; s += p[0] * q[1] - q[0] * p[1]; }); return (s < 0 ? [...P0].reverse() : P0).map(p => [p[0], p[1], 0]); }, flat = (P0) => plate(o(P0), DEEP + 1, { e: full ? 1.1 : 0.7, corner: 0, n: 1 }).translate(0, 0, -DEEP - 1), mid = flat(A);
  const long = TOP.S[7] + 1, lugs = [long, long - 11].map(end => { const P0 = o(LUG(end)), kv = knots(160, 240, 60), ku = [65, 90, 112, 128, 140, ...(full ? [146, 152, 157, 162, 167, 173, 180] : [148, 158, 170]), end + 1].filter((v, i, W) => v <= end - 2 || i === W.length - 1); return panel({ surf: (u, v, q) => { q[0] = u; q[1] = v; q[2] = 0; return q; }, outline: P0, ku, kv, gap: 0, roll: full ? 1.1 : 0.7, rollSteps: 1, flange: DEEP + 1, corner: 0 }); });
  const cuts = full ? [strip([87, 205], [122, 188.5], 1.3), strip([-54, 180.5], [-9, 171], 1.3), strip([100, 214], [147, 213], 1.1)].map(p => plate(p, 0.12, { e: 0.03, corner: 0, n: 1 })) : [];
  for (let k = 0; k < N; k++) for (const half of [false, true]) { const s = k * P; L.push(lay(mid, s, half), lay(lugs[(k + (half ? 1 : 0)) % 2], s, half)); for (const c of cuts) L.push(lay(c, s, half, 0.12)); if (full) L.push(lay(plate(o([[-12, 196], [6, 200], [4, 206], [-14, 202]]), 5, { e: 0.8, corner: 0, n: 1 }).translate(0, 0, -DEEP), s, half, 0.42)); }
  // the ground between the blocks
  const T = [0, 50, 95, 120, 140, 152, 164, 175, BED.end], all = [...T.slice(1).reverse().map(v => -v), ...T], ni = N * fewer(3, 2), m = all.length, pos = [], nor = [], idx = [], col = []; for (let i = 0; i <= ni; i++) for (const t of all) { const q = BED.at(t), w = 2 * Math.PI * i / ni; pos.push(q.r * Math.cos(w), q.r * Math.sin(w), q.z); nor.push(q.nr * Math.cos(w), q.nr * Math.sin(w), q.nz); col.push(0.27 + 0.33 * D.smooth(140, 185, Math.abs(t))); }
  for (let i = 0; i < ni; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + m, a + m + 1, a, a + m + 1, a + 1); } L.push(paint(geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx), col)); return merge(L);
}
function wall(full) {
  const L = [], n = full ? 160 : fewer(120, 64), rs = [464, 460.5, 459.5, 458, 440, 420, 404, 402.6, 401.2, 400, 398.8, 397.4, 396, 372, 352, 335, 318, 300, 285, 270, 258, 248, 241, 236, 232].filter((r, i) => full || ![3, 8, 10, 13, 15, 17, 19].includes(i)), bump = (r) => 1.6 * Math.exp(-(((r - 400) / 1.8) ** 2)) - (r > 460 ? (r - 460) * 0.9 : 0);
  for (const face of [1, -1]) { const pos = [], nor = [], idx = [], m = rs.length, z = (r) => sideZ(Math.min(r, 458)) + bump(r); for (let i = 0; i <= n; i++) for (const r of rs) { const w = 2 * Math.PI * i / n, dz = (z(r + 0.6) - z(r - 0.6)) / 1.2, l = Math.hypot(1, dz); pos.push(r * Math.cos(w), r * Math.sin(w), face * z(r)); nor.push(-dz / l * Math.cos(w), -dz / l * Math.sin(w), face / l); } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; if (face < 0) idx.push(a, a + 1, a + m + 1, a, a + m + 1, a + m); else idx.push(a, a + m + 1, a + 1, a, a + m, a + m + 1); } L.push(paint(geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx), Array.from({ length: (n + 1) * m }, (_, i) => 0.74 - 0.34 * D.smooth(404, 416, rs[i % m])))); }
  // blocks below the parting line, broad and narrow by turns, and the thin ribs that run out under them
  const block = (w) => plate([[-w / 2 + 1, 415], [w / 2 - 1, 415], [w / 2, 456.5], [-w / 2, 456.5]].map(p => [...p, 0]), 5.4, { e: full ? 2.2 : 1.6, corner: 0, n: full ? 2 : 1 }), B = [block(42), block(35)], fin = (r) => plate([[-2.6, 396, 0], [-0.7, r, 0], [0.7, r, 0], [2.6, 396, 0]].reverse().map(p => p), 1.6, { e: 0.5, corner: 0, n: 1 }), foot = plate([[-15, 372, 0], [15, 372, 0], [17, 397, 0], [-17, 397, 0]], 1.2, { e: 0.6, corner: 0, n: 1 }), up = (g) => { const p = g.attributes.normal; void p; return g; }, fins = [fin(352), fin(338)];
  for (let k = 0; k < N; k++) { const w = -2 * Math.PI * k / N - 0.05; for (const face of full ? [1, -1] : [1, -1]) L.push(onSide(B[k % 2], w * 1, face)); if (detail.k >= 0.5) { L.push(onSide(up(fins[k % 2]), w + 0.055, 1), onSide(up(fins[k % 2]), w - 0.055, 1)); if (k % 2) L.push(onSide(foot, w, 1)); } }
  // the words, clockwise
  const Z = (r) => sideZ(r), o = { z: Z, rise: 1.5, sink: 1, lean: 0.34 }, say = (t, q) => { const g = ringWord(t, { ...o, ...q }); g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return paint(g, 1.9); };
  L.push(say('NITTO', { r: 289, mid: 170, size: 34, weight: 0.27, wide: 1.45, gap: 0.40 }), say('TRAIL GRAPPLER', { r: 291, mid: 48, size: 30, weight: 0.24, wide: 1.0, gap: 0.40 }), say('M/T', { r: 291, mid: -31, size: 30, weight: 0.25, wide: 1.1, gap: 0.42 }), say('40X13.50R17 LT', { r: 294, mid: -90, size: 22, weight: 0.20, wide: 0.8, gap: 0.34 }));
  if (full) for (const [t, m] of [['TUBELESS RADIAL', 20], ['LOAD RANGE C', 100], ['STANDARD LOAD', 190], ['MADE IN U.S.A.', 280]]) try { L.push(say(t, { r: 252, mid: m, size: 6.5, weight: 0.16, lean: 0, rise: 0.7 })); } catch { /* a letter the pen does not have */ }
  return merge(L);
}
export function build(M, { near = true } = {}) {
  const G = new THREE.Group(), k = detail.k, far = (f) => { detail.k = Math.min(k, 0.5); try { return f(false); } finally { detail.k = k; } }, on = (g) => loaded(g, GROUND);
  roadTires(G, [['tread', near ? on(tread(true)) : null, on(far(tread)), M.tread2], ['side', near ? on(wall(true)) : null, on(far(wall)), M.sidewall2]], near);
  return G;
}

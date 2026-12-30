// Disc, its shield and its caliper on one hub, about the hub's middle (x, 0) with z0 the wheel's middle plane. All stay inside the 17 in. wheel's
// barrel (radius 190). [R] read off photographs of a Raptor with its wheels off, front and rear.
import { geometry, plate, merge, roundBox } from '../shapes.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { facing, dense } from '../bag.js';
import { detail, fewer } from '../detail.js';
import { rod, crisp, hex, plain } from '../turned.js';

export const polar = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)];
export const arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => [...polar(r, a0 + (a1 - a0) * i / n), 0]);
/** The disc's picture runs from the axle out: how far a corner is from it, in fifths of a metre. */
const byRadius = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, Math.hypot(p.getX(i), p.getY(i)) / 200, 0.5); return g; };
const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A ring's part from a0 to a1, r0 to r1, t thick from z: two faces and the rim round them. */
function sector(r0, r1, a0, a1, z, t, n) {
  const pos = [], nor = [], uv = [], idx = [], quad = (P, N) => { const b = pos.length / 3; P.forEach((p, i) => { pos.push(...p); nor.push(...(N[i] || N[0])); uv.push(0, 0); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }, at = (r, a, h) => [...polar(r, a), h];
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, u = [...polar(1, a), 0], v = [...polar(1, b), 0], m = (q) => q.map(w => -w); quad([at(r0, a, z + t), at(r1, a, z + t), at(r1, b, z + t), at(r0, b, z + t)], [[0, 0, 1]]); quad([at(r0, b, z), at(r1, b, z), at(r1, a, z), at(r0, a, z)], [[0, 0, -1]]); quad([at(r1, a, z), at(r1, b, z), at(r1, b, z + t), at(r1, a, z + t)], [u, v, v, u]); quad([at(r0, b, z), at(r0, a, z), at(r0, a, z + t), at(r0, b, z + t)], [m(v), m(u), m(u), m(v)]); }
  for (const [a, s] of [[a0, 1], [a1, -1]]) { const [x, y] = polar(1, a), P = [at(r0, a, z), at(r1, a, z), at(r1, a, z + t), at(r0, a, z + t)]; quad(s > 0 ? P : P.reverse(), [[y * s, -x * s, 0]]); }
  return plain(geometry(pos, nor, uv, idx));
}
/** big: the front's two-piston caliper; else the rear's, with the parking brake's motor. */
export function brake(L, link, x, z0, R, thick, big) {
  const at = (g) => g.translate(x, 0, z0), put = (g, m) => L.both(at(g), m, link), S = fewer(72, 24), out = -10, inn = out - thick, close = detail.k > 0.4, turn = (runs, z = 0, r = 0) => plain(facing(lathe(runs, { segs: S }), z, r));
  // the two friction rings with a worn lip at the rim, the air gap between them and the vanes that hold them apart [M] 350 x 34 and 336 x 20
  const gap = 0.26 * thick, hat = big ? 102 : 98;
  put(byRadius(turn([[[hat - 5, out - 3.5], [hat + 1, out - 3.5], [hat + 3, out]], [[hat + 3, out], [R - 3.4, out], [R - 3, out - 0.7], [R - 0.8, out - 0.7], [R, out - 1.6]], [[R, inn + 1.6], [R - 0.8, inn + 0.7], [R - 3, inn + 0.7], [R - 3.4, inn], [96, inn]]], (out + inn) / 2, R * 0.7)), 'discface');
  put(turn([[[R, out - 1.6], [R, out - gap]], [[R, inn + gap], [R, inn + 1.6]], [[R, out - gap], [R - 16, out - gap]], [[R - 16, inn + gap], [R, inn + gap]]]), 'hatiron');
  put(turn([[[R - 16, out - gap], [R - 16, inn + gap]]]), 'liner');
  { const n = close ? fewer(big ? 42 : 36, 18) : 0, V = []; for (let i = 0; i < n; i++) V.push(plain(plate([[R - 16, -2.6, 0], [R - 0.9, -2.6, 0], [R - 0.9, 2.6, 0], [R - 16, 2.6, 0]], thick - 2 * gap, { e: 0.1, corner: 0, n: 1 })).translate(0, 0, inn + gap).rotateZ(i / n * 2 * Math.PI)); if (n) put(merge(V), 'hatiron'); }
  // the hat: a painted wall that steps in from the ring, and the bare face the wheel is bolted to
  put(turn([[[96, inn], [96, out - 8]], [[hat - 5, out - 3.5], [hat - 8, out - 1], [hat - 9, out + 4], [hat - 10, 34], [hat - 12.5, 41], [hat - 17, 44.4], [hat - 20, 45]]]), 'hatpaint'); put(turn([[[hat - 20, 45], [hat - 21, 46], [47, 46]], [[47, 46], [47, 43], [44, 43]]]), 'hatiron');
  // the hub through it: a turned collar with a cup in it, the shaft's nut in front, the axle's stamped flange behind; six studs
  if (close) put(turn([[[44, 43], [44, 59], [42.4, 60.6], [39.6, 60.6], [38, 59], [38, 52]]]), 'steel'); put(turn([[[38, 52], [34, 50], big ? [22, 50] : [20, 53]], [big ? [22, 50] : [20, 53], big ? [20, 54] : [18, 55], [0, big ? 54 : 55]]]), 'hatiron');
  if (close && big) put(hex([0, 0, 54], [0, 0, 55], 11, 9, { washer: 1.5 }), 'zincbolt'); else if (close) for (let k = 0; k < 3; k++) put(roundBox(15, 9, 5, 2, 1).translate(27, 0, 53).rotateZ(k * 2.094 + 0.5), 'hatiron');
  if (close) for (let k = 0; k < 6; k++) { const [a, b] = polar(69.85, 60 * k + 30); put(rod([[7, 0], [7, 30], [5.6, 32], [0, 32]], [a, b, 45], [a, b, 46], 12), 'steel'); }
  // the shield: a pressed black sheet with a turned rim and ribs, open where the caliper stands
  { const c = 47, m = fewer(56, 20); put(sector(88, R + 9, c, 360 - c, inn - 9, 2.2, m), 'gearblack'); put(sector(R + 7.4, R + 9.6, c, 360 - c, inn - 9, 9, m), 'gearblack'); if (close) for (const a of [90, 180, 270]) put(sector(118, 152, a - 17, a + 17, inn - 7, 3, 8), 'gearblack'); }

  // ---- the caliper stands behind the hub (+x). Its outer half: a casting swollen over the pads, cut out twice where the pistons are pressed back
  const w = big ? 40 : 31, ro = 186.5, bite = big ? [-20, 20] : [0], half = big ? 9.5 : 12, foot = 127, edge = [[-w, foot]]; for (const c of bite) edge.push([c - half, foot], [c - half + 1.5, 160], [c + half - 1.5, 160], [c + half, foot]); edge.push([w, foot]);
  const swell = (g, tall, z) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < z) continue; const a = Math.atan2(p.getY(i), p.getX(i)) * 180 / Math.PI, r = Math.hypot(p.getX(i), p.getY(i)); let h = 1 - 0.55 * (a / w) ** 2 - 0.9 * ease(170, ro, r) ** 2; for (const c of bite) h -= 0.42 * Math.exp(-(((a - c) / 7) ** 2)) * ease(182, 158, r); p.setZ(i, p.getZ(i) + tall * h); } g.computeVertexNormals(); return g; };
  put(swell(plain(plate(dense(roundPoly([...arc(ro, w + 1.5, -w - 1.5, 14), ...edge.map(([a, r]) => [...polar(r, a), 0])].map(([a, b]) => [a, b, 5]), 5, fewer(3, 1)).map(p => [p[0], p[1], 0]), 16), 15, { e: 4.5, corner: 0, n: close ? 4 : 1, back: true })), 9, 12).translate(0, 0, out + 4), 'castalu');
  // the bridge over the disc: three webs with the windows between them, a rib along each
  const web = (a, b, deep = 176) => put(plate([...arc(ro, a, b, 5), ...arc(deep, b, a, 5)], thick + 31, { e: 3, corner: 0, n: 2, back: true }).translate(0, 0, inn - 16), 'castalu');
  web(-w - 1, -w + 12); web(w - 12, w + 1); web(big ? -8 : -7, big ? 8 : 7); if (close) for (const a of [-w + 5, 0, w - 5]) put(roundBox(4, 7, thick + 26, 1.8, 2).translate(ro + 0.4, 0, (inn + out) / 2).rotateZ(a * Math.PI / 180), 'castalu');
  // its inner half with the pistons' bores, the hose's bolt and the bleeder
  put(plate(dense(roundPoly([...arc(ro - 2, -w + 1, w - 1, 12), ...arc(112, w - 8, -w + 8, 8)].map(([a, b]) => [a, b, 9]), 9, fewer(3, 1)).map(p => [p[0], p[1], 0]), 40), 21, { e: 6, corner: 0, n: close ? 4 : 1, back: true }).translate(0, 0, inn - 27), 'castalu');
  for (const a of big ? [-19, 19] : [0]) { const [px, py] = polar(147, a), p = [px, py, inn - 24], q = [px, py, inn - 25]; put(rod([[33, 0], [33, 26], [31, 34], [25, 39], [0, 40]], p, q, 28), 'castalu'); if (close) put(rod([[13, 38], [12.4, 43], [0, 43]], p, q, 16), 'steel'); }
  { const [a, b] = polar(172, big ? 0 : 17); put(rod([[11, 0], [11, 20], [8, 24], [0, 24]], [a, b, inn - 22], [a, b, inn - 23], 16), 'castalu'); put(hex([a, b, inn - 46], [a, b, inn - 47], 7, 8), 'zincbolt'); const [c, d] = polar(176, w - 13); if (close) put(crisp([[4, 0], [4, 9], [6, 9], [6, 14], [3, 14], [3, 24], [4, 26], [0, 27]], [c, d, inn - 26], [c, d, inn - 27], 12), 'gearrubber'); }
  // the pads: their steel backs, the worn lining at the disc, the spring clips at their ends
  for (const [z, lining] of [[out + 6.5, out + 0.6], [inn - 12, inn - 6.5]]) { put(plate([...arc(175, -w + 3, w - 3, 10), ...arc(121, w - 4, -w + 4, 10)], 5.5, { e: 0.8, corner: 0, n: 1, back: true }).translate(0, 0, z), 'dark'); put(plate([...arc(172, -w + 5, w - 5, 10), ...arc(118, w - 6, -w + 6, 10)], 5.8, { e: 0.6, corner: 0, n: 1, back: true }).translate(0, 0, lining), 'hatiron'); }
  if (close) for (const s of [1, -1]) for (const z of [out + 7, inn - 11]) put(roundBox(26, 2, 9, 0.8, 1).translate(150, 0, z).rotateZ(s * (w - 1.2) * Math.PI / 180), 'steel');
  // the iron bracket that carries it: two posts past the disc's edge, the slides with their rubber boots
  for (const s of [1, -1]) {
    put(plate(roundPoly([...arc(183, s * (w + 1.5), s * (w + 11), 4), ...arc(131, s * (w + 9), s * (w + 1.5), 4)].map(([a, b]) => [a, b, 5]), 5, fewer(3, 1)).map(p => [p[0], p[1], 0]), thick + 40, { e: 4, corner: 0, n: close ? 3 : 1, back: true }).translate(0, 0, inn - 24), 'hatiron');
    const [px, py] = polar(166, s * (w + 5)), p = [px, py, inn - 24], q = [px, py, inn - 25]; put(rod(close ? [[9, 0], [12, 3], [10, 7], [12, 11], [10, 15], [12, 19], [12, 24], [8, 28]] : [[12, 0], [12, 24], [8, 28]], p, q, 16), 'gearrubber'); put(hex([px, py, inn - 52], [px, py, inn - 53], 8, 8), 'zincbolt');
  }
  // the rear's parking brake: a motor in a black housing beside its gears
  if (!big) { const [px, py] = polar(148, 0); put(rod([[27, 0], [27, 56], [23, 62], [0, 62]], [px, py + 6, inn - 62], [px, py + 6, inn - 63], 26), 'gearblack'); put(rod([[16, 0], [16, 60], [0, 64]], [px - 16, py - 38, inn - 40], [px - 16, py - 38, inn - 41], 20), 'gearblack'); }
}

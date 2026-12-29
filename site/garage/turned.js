// Round parts between two points of a vehicle: rods and tubes, turned parts, bellows, coil springs, eyes with their bushes, bolts, labels round a tube.
import * as THREE from '../watch3d/vendor/three.module.js';
import { sweep, plate, merge, loft } from './shapes.js';
import { lathe } from '../watch3d/kit/geo.js';
import { facing, dense } from './bag.js';
import { fewer, detail } from './detail.js';
import { mark } from './marks.js';
import { strokes, solid } from './letters.js';
import { mirrorZ } from './panel.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** The place d mm on the way from a to b. */
export const along = (a, b, d) => mix(a, b, d / len(a, b));
export const facingTo = (a, b) => new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(...b).sub(V3(...a)).normalize());
/** Stands a part modelled about the z axis on a, pointing at b. */
export const lay = (g, a, b) => g.applyQuaternion(facingTo(a, b)).translate(...a);
/** A turned part [[r, h], ...] standing on a, pointing at b. */
export function rod(run, a, b, segs = 28) { return lay(facing(lathe([run], { segs: fewer(segs, 8) }), (run[0][1] + run[run.length - 1][1]) / 2, 0), a, b); }
/** The same with its corners sharp where the outline turns by more than a little. */
export function crisp(run, a, b, segs = 28) { const runs = []; let L = [run[0]]; for (let i = 1; i < run.length; i++) { L.push(run[i]); if (i < run.length - 1) { const [p, q, r] = [run[i - 1], run[i], run[i + 1]], u = [q[0] - p[0], q[1] - p[1]], v = [r[0] - q[0], r[1] - q[1]], c = (u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) || 1) * (Math.hypot(...v) || 1)); if (c < 0.8) { runs.push(L); L = [run[i]]; } } } runs.push(L); return lay(facing(lathe(runs, { segs: fewer(segs, 8) }), (run[0][1] + run[run.length - 1][1]) / 2, 0), a, b); }
export const bar = (a, b, r, segs = 20) => crisp([[0, 0], [r, 0], [r, len(a, b)], [0, len(a, b)]], a, b, segs);
/** A round boss with softened edges between two points. */
export const boss = (a, b, r, e = 3, segs = 28) => { const h = len(a, b); return rod([[0, 0], [r - e, 0], [r - e * 0.3, e * 0.3], [r, e], [r, h - e], [r - e * 0.3, h - e * 0.3], [r - e, h], [0, h]], a, b, segs); };
/** A tube's end: a ring r0 to r1. */
export const ringOf = (a, b, r0, r1, segs = 28) => crisp([[r0, 0], [r1, 0], [r1, len(a, b)], [r0, len(a, b)], [r0, 0]], a, b, segs);
/** A bolt's head or a nut on its washer, standing on a towards b. */
export const hex = (a, b, r = 12, h = 10, { washer = 1.45, stud = 0 } = {}) => { const L = [plate(Array.from({ length: 6 }, (_, i) => [r * 1.155 * Math.cos(i * Math.PI / 3), r * 1.155 * Math.sin(i * Math.PI / 3), 0.6]), h, { e: 1.2, corner: 0.6, n: 1, steps: 1 }).translate(0, 0, 2)]; if (washer) L.push(facing(lathe([[[r * washer, 0], [r * washer, 2.4]], [[r * washer, 2.4], [0, 2.4]]], { segs: fewer(18, 8) }), 0, 0)); if (stud) L.push(facing(lathe([[[r * 0.56, h], [r * 0.56, h + stud - 2], [r * 0.44, h + stud]], [[r * 0.44, h + stud], [0, h + stud]]], { segs: fewer(12, 8) }), h, 0)); return lay(merge(L.map(plain)), a, b); };
export const plain = (g) => { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
/** An eye round the axis a-b: a steel ring, the rubber in it, the sleeve and the bolt through it; what each is made of is the caller's. */
export const eye = (a, b, r) => ({ ring: ringOf(a, b, r * 0.76, r, 26), rubber: ringOf(along(a, b, -2), along(b, a, -2), r * 0.36, r * 0.78, 22), sleeve: ringOf(along(a, b, -5), along(b, a, -5), r * 0.22, r * 0.38, 16) });
/** Bellows from a to b: n folds from radius r0 to r1, each `deep` high. */
export function bellows(a, b, r0, r1, n, deep = 7, segs = 26) { const L = len(a, b), P = [[r0 - 5, 0], [r0, 1]], m = fewer(6, detail.k < 0.2 ? 2 : 3); for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const t = (k + j / m) / n; P.push([r0 + (r1 - r0) * t + deep * Math.sin(Math.PI * j / m) ** 1.4, 3 + (L - 6) * t]); } P.push([r1, L - 1], [r1 - 5, L]); return rod(P, a, b, segs); }
/** A coil spring from a to b: round wire, its end coils closed up and flat. r0 and r1: the middle of the wire at each end. Returns the shape and how far
 *  up the spring each corner's ring of wire stands (0 to 1), so that the wire stays round when the spring is squeezed. */
export function spring(a, b, { r0 = 60, r1 = r0, wire = 8, turns = 7, dead = 0.9, segs = 30, round = 9 } = {}) {
  const n = fewer(segs, detail.k < 0.2 ? 10 : 14), m = fewer(round, detail.k < 0.2 ? 4 : 5), L = len(a, b), q = facingTo(a, b), A = V3(...a), all = Math.round(turns * n), P = [], S = [], live = turns - 2 * dead, up = (u) => { const lo = wire, hi = L - wire, d0 = 2 * wire * dead * 0.96, d1 = hi - lo - 2 * d0; return u <= dead ? lo + d0 * u / dead : u >= turns - dead ? hi - d0 * (turns - u) / dead : lo + d0 + d1 * (u - dead) / live; };
  for (let i = 0; i <= all; i++) { const u = i / n, t = u * 2 * Math.PI, h = up(u), r = r0 + (r1 - r0) * h / L; P.push(V3(r * Math.cos(t), r * Math.sin(t), h).applyQuaternion(q).add(A)); S.push(h / L); }
  const ring = Array.from({ length: m }, (_, i) => [wire * Math.cos(i / m * 2 * Math.PI), wire * Math.sin(i / m * 2 * Math.PI)]), g = sweep(ring, P, { up: V3(...b).sub(A).normalize().toArray(), smooth: -1 }), rows = P.length, W = new Float32Array(g.attributes.position.count);
  for (let i = 0; i < W.length; i++) W[i] = i < rows * m ? S[Math.floor(i / m)] : i < rows * m + m ? S[0] : S[rows - 1]; return { g, at: (x, y, z, i) => W[i], up };
}
/** Lays flat shapes (x round, y up, z out) on a tube of radius r that runs from a to b; `turn` where the middle of them comes, 0 being `toward`. */
export function wrap(g, a, b, r, { up = 0, turn = 0, toward = [0, 0, 1] } = {}) {
  const z = V3(...b).sub(V3(...a)).normalize(), x = V3(...toward).addScaledVector(z, -V3(...toward).dot(z)).normalize(), y = z.clone().cross(x), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const w = turn + p.getX(i) / r, c = Math.cos(w), s = Math.sin(w), k = r + p.getZ(i), h = p.getY(i) + up; const N = [n.getX(i), n.getY(i), n.getZ(i)], q = V3(...a).addScaledVector(x, k * c).addScaledVector(y, k * s).addScaledVector(z, h), m = V3(0, 0, 0).addScaledVector(x, N[2] * c - N[0] * s).addScaledVector(y, N[2] * s + N[0] * c).addScaledVector(z, N[1]); p.setXYZ(i, q.x, q.y, q.z); n.setXYZ(i, m.x, m.y, m.z); } return g;
}
/** Flat shapes for a label (x right, y up, z out), their middle on x = 0: a word mark, a word in strokes, a band. */
export const flatMark = (name, size, x = 0, y = 0, thick = 0.6) => { const L = mark(name, { size, t: thick, e: 0.2, n: 1 }); let lo = 1e9, hi = -1e9; for (const g of L) { g.computeBoundingBox(); lo = Math.min(lo, g.boundingBox.min.x); hi = Math.max(hi, g.boundingBox.max.x); } return L.map(g => plain(g.translate(x - (lo + hi) / 2, y, 0))); };
export const flatWord = (text, size, x = 0, y = 0, o = {}) => { const { strokes: S, width } = strokes(text, o); return plain(solid(S, { weight: o.weight ?? 0.18, rise: 0.6, sink: 0.4, place: (a, b, h, q) => { q[0] = (a - width / 2) * size + x; q[1] = b * size + y; q[2] = h; } })); };
export const flatBand = (P, step = 9) => plain(plate(dense(P.map(p => [p[0], p[1], 0]), step), 0.35, { e: 0.1, corner: 0, n: 1 }));
/** Puts a label on a tube on both sides of the truck, so that it reads right on each. make() gives [[shape, material], ...]; quarter: it reads upwards. */
export function decals(L, link, make, a, b, r, { quarter = false, ...o } = {}) {
  if (L.least) return;                          // from afar nobody reads it
  for (const k of [1, -1]) for (const [g, m] of make()) { if (quarter) g.rotateZ(Math.PI / 2); if (k < 0) { const p = g.attributes.position, n = g.attributes.normal, I = g.index.array; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } wrap(g, a, b, r, o); L.one(k < 0 ? mirrorZ(g) : g, m, link, k); }
}
/** A forged or cast arm: stations [place, half width, half height, which way is wide]; its section is a box with corners rounded by `r`. */
export function limb(S, { up = [0, 1, 0], r = 9, steps = 3 } = {}) {
  const P = S.map(s => V3(...s[0])), U = V3(...up); return loft(S.map(([, w, h, tilt = 0], i) => { const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), x = U.clone().cross(t).normalize(), y = t.clone().cross(x), c = Math.cos(tilt), s = Math.sin(tilt), X = x.clone().multiplyScalar(c).addScaledVector(y, s), Y = y.clone().multiplyScalar(c).addScaledVector(x, -s); return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => P[i].clone().addScaledVector(X, a).addScaledVector(Y, b).toArray()); }), { r, steps: fewer(steps, 1) });
}
/** Stations put close together along a limb, so that its bends are round. */
export function smoothed(S, n0 = 5) {
  const n = fewer(n0, 2), out = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), at = (i) => S[Math.max(0, Math.min(S.length - 1, i))];
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([b[0].map((_, j) => cr(a[0][j], b[0][j], c[0][j], d[0][j], t)), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t), cr(a[3] || 0, b[3] || 0, c[3] || 0, d[3] || 0, t)]); }
  out.push(S[S.length - 1]); return out;
}

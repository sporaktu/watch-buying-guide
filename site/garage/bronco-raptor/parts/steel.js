// Bumpers of welded sheet steel: flat faces between corners measured in space, a small bend where two meet, the metal's thickness at every
// free edge. And what is bolted to them: sensors, lamps, bolts, tow tabs, the maker's marks. x back from the front hub, y up, z the driver's side.
import * as THREE from '../../../watch3d/vendor/three.module.js';
import { geometry, plate, tube, bolt, merge, roundBox, loft } from '../../shapes.js';
import { lathe, roundPoly } from '../../../watch3d/kit/geo.js';
import { word } from '../../letters.js';
import { box, circle, facing, turnOver } from '../../bag.js';
import { fewer, detail } from '../../detail.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** The basis of a face: middle, normal, right and up as seen from outside. */
function base(P, up = [0, 1, 0]) { const n = [0, 0, 0], c = [0, 0, 0]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); for (let k = 0; k < 3; k++) c[k] += p[k] / P.length; }); const N = unit(n); let x = cross(up, N); if (Math.hypot(...x) < 0.05) x = cross([-1, 0, 0], N); x = unit(x); return { c, n: N, x, y: cross(N, x) }; }

/** V: corners by name; F: faces by name, each a list of corner names (all wound the same way, seen from outside against the clock), or
 *  { p: [...], holes: [[[z, y, r], ...]] } with holes given as seen square on. t: thickness, r: how far a bend reaches into each face. */
export function steel(V, F, { t = 5, r = 3.2, seam = true } = {}) {
  const faces = {}, edges = new Map(), pos = [], nor = [], uv = [], idx = [], add = (p, n) => { pos.push(...p); nor.push(...n); uv.push(p[2], p[1]); return pos.length / 3 - 1; }, corners = new Map();
  for (const [name, f] of Object.entries(F)) { const ids = f.p || f, P = ids.map(i => { if (!V[i]) throw new Error('no corner ' + i); return V[i]; }); faces[name] = { ids, P, holes: (f.holes || []), ...base(P) }; ids.forEach((a, i) => { const b = ids[(i + 1) % ids.length]; edges.set(a + '>' + b, name); }); }
  for (const f of Object.values(faces)) {
    // drawn in its own plane; the sides that meet another face are moved in by the bend
    const flat = (p) => { const d = sub(p, f.c); return [dot(d, f.x), dot(d, f.y)]; }, off = f.P.map((p) => dot(sub(p, f.c), f.n)), Q = f.P.map(flat), n = Q.length, inn = f.ids.map((a, i) => edges.has(f.ids[(i + 1) % n] + '>' + a) ? r : 0), dir = Q.map((q, i) => { const w = Q[(i + 1) % n], l = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1; return [(w[0] - q[0]) / l, (w[1] - q[1]) / l]; });
    const C = Q.map((q, i) => { const a = dir[(i + n - 1) % n], b = dir[i], da = inn[(i + n - 1) % n], db = inn[i], s = a[0] * b[1] - a[1] * b[0]; if (Math.abs(s) < 0.02) return [q[0] - b[1] * db, q[1] + b[0] * db]; return [q[0] + (b[0] * da - a[0] * db) / s, q[1] + (b[1] * da - a[1] * db) / s]; });
    const lift = (q) => plus(plus(f.c, f.x, q[0]), f.y, q[1]), holes = f.holes.map(h => { let L = roundPoly(h.map(([z, y, rr = 4]) => { const k = dot(sub([0, y, z], f.c), f.n) / f.n[0]; const w = flat([-k, y, z]); return [w[0], w[1], rr]; }), 0, fewer(5, 2)).map(p => [p[0], p[1]]); let A = 0; L.forEach((p, i) => { const w = L[(i + 1) % L.length]; A += p[0] * w[1] - w[0] * p[1]; }); if (A > 0) L = L.reverse(); return L; });
    const at = [...C, ...holes.flat()], ids = at.map((q, i) => add(i < n ? plus(lift(q), f.n, off[i]) : lift(q), f.n)), T = THREE.ShapeUtils.triangulateShape(C.map(q => new THREE.Vector2(q[0], q[1])), holes.map(h => h.map(q => new THREE.Vector2(q[0], q[1])))), under = at.map((q, i) => add(plus(i < n ? plus(lift(q), f.n, off[i]) : lift(q), f.n, -t), f.n.map(v => -v)));
    if (!T.length) throw new Error('a steel face did not fill');
    for (const [a, b, c] of T) { idx.push(ids[a], ids[b], ids[c], under[a], under[c], under[b]); }
    f.core = f.ids.map((id, i) => { const L = corners.get(id) || []; L.push({ f, i, v: ids[i] }); corners.set(id, L); return ids[i]; });
    // the metal's thickness at free edges and round the holes, with its sharp edge just broken
    const rim = (L, open) => { const m = L.length; for (let i = 0; i < m; i++) { if (open && !open(i)) continue; const a = L[i], b = L[(i + 1) % m], d = unit(sub(b, a)), o = cross(d, f.n), e = Math.min(0.8, t / 4), n1 = unit(plus(f.n, o)), q = [add(a, f.n), add(b, f.n), add(plus(plus(a, f.n, -e), o, 0.3), o), add(plus(plus(b, f.n, -e), o, 0.3), o), add(plus(a, f.n, -t), o), add(plus(b, f.n, -t), o)]; void n1; idx.push(q[0], q[2], q[3], q[0], q[3], q[1], q[2], q[4], q[5], q[2], q[5], q[3]); } };
    rim(C.map((q, i) => plus(lift(q), f.n, off[i])), (i) => !inn[i] && !(seam && Math.abs(f.P[i][2]) < 0.1 && Math.abs(f.P[(i + 1) % n][2]) < 0.1)); let o = n; for (const h of holes) { rim(h.map(lift)); o += h.length; } void o;
  }
  // the bends: from one face's edge to the other's, turning as it goes
  for (const [k, name] of edges) { const [a, b] = k.split('>'), other = edges.get(b + '>' + a); if (!other || a > b) continue; const f = faces[name], g = faces[other], v = (h, id) => h.core[h.ids.indexOf(id)], pt = (i) => pos.slice(3 * i, 3 * i + 3), A = [v(f, a), v(f, b)], B = [v(g, a), v(g, b)], along = unit(sub(V[b], V[a])), mid = [0, 1].map(j => { const p = pt(A[j]).map((x, q) => (x + pt(B[j])[q]) / 2), e = plus(V[a], along, dot(sub(p, V[a]), along)); return add(p.map((x, q) => 0.5 * x + 0.5 * e[q]), unit(plus(f.n, g.n))); });
    idx.push(A[0], mid[0], mid[1], A[0], mid[1], A[1], mid[0], B[0], B[1], mid[0], B[1], mid[1]); (corners.get(a).mids ||= []).push(mid[0]); (corners.get(b).mids ||= []).push(mid[1]); }
  // and the little cap where several bends run together
  for (const [id, L] of corners) { const S = [...L.map(c => c.v), ...(L.mids || [])]; if (S.length < 4) continue; const n = unit(L.reduce((s, c) => plus(s, c.f.n), [0, 0, 0])), P = S.map(i => pos.slice(3 * i, 3 * i + 3)), c = P.reduce((s, p) => plus(s, p, 1 / P.length), [0, 0, 0]), x = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), y = cross(n, x), W = S.map((s, i) => ({ s, a: Math.atan2(dot(sub(P[i], c), y), dot(sub(P[i], c), x)) })).sort((p, q) => p.a - q.a), free = L.some(k => { const q = k.f, m = q.ids.length, i = k.i; return !edges.has(q.ids[(i + 1) % m] + '>' + q.ids[i]) || !edges.has(q.ids[i] + '>' + q.ids[(i + m - 1) % m]); }), M = (L.mids || []).map(i => pos.slice(3 * i, 3 * i + 3)), m = add(M.length ? M.reduce((s, p) => plus(s, p, 1 / M.length), [0, 0, 0]) : c, n); for (let i = 0; i < W.length; i++) { const p = W[i], q = W[(i + 1) % W.length]; let g = q.a - p.a; if (g < 0) g += 2 * Math.PI; if (free && g > 2.2) continue; idx.push(m, p.s, q.s); } }
  const on = (name, z, y) => { const f = faces[name]; if (!f) throw new Error('no face ' + name); return [f.c[0] - (f.n[1] * (y - f.c[1]) + f.n[2] * (z - f.c[2])) / f.n[0], y, z]; };
  /** Stands a part (modelled on z = 0, x right, y up) on a face at the place seen at (z, y). other: on the passenger's side, not mirrored. */
  const stand = (g, name, z, y, { lift = 0, turn = 0, other = false } = {}) => { const f = faces[name], p = plus(on(name, z, y), f.n, lift), m = other ? -1 : 1, n = [f.n[0], f.n[1], m * f.n[2]]; let X = unit(cross([0, 1, 0], n)); if (f.n[0] === 0) X = f.x; const Y = cross(n, X); return g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Y), new THREE.Vector3(...n)).setPosition(p[0], p[1], m * p[2]).multiply(new THREE.Matrix4().makeRotationZ(turn))); };
  return { geo: geometry(pos, nor, uv, idx), faces, on, stand };
}
/** Corners and faces of a strip net: rows of points, each row as long as the next. */
export function net(rows, name = 'n') { const V = {}, F = {}; rows.forEach((L, i) => L.forEach((p, j) => { V[`${name}${i}.${j}`] = p; })); for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) F[`${i}.${j}`] = [`${name}${i}.${j}`, `${name}${i + 1}.${j}`, `${name}${i + 1}.${j + 1}`, `${name}${i}.${j + 1}`]; return [V, F]; }
/** A flat plate through three or more corners in space, t thick behind them. */
export const slab3 = (P, t = 5, o = {}) => steel(Object.fromEntries(P.map((p, i) => [i, p])), { a: { p: P.map((_, i) => String(i)), holes: o.holes } }, { t, seam: false });

const segs = (n) => ({ segs: fewer(n, 10) });
/** A parking sensor in its ring. */
export const sensor = () => [facing(lathe([[[19, 0], [18.6, 2], [16, 3.4], [12.4, 3.2], [11.6, 1]]], segs(40)), 0, 15), facing(lathe([[[11.4, 0.6], [11.2, 2.2], [9.6, 2.8], [0, 2.8]]], segs(32)), -5, 0)];
/** A button-head bolt with its hexagon. */
export const button = (r = 6.4) => merge([facing(lathe([[[r, 0], [r * 0.96, r * 0.22], [r * 0.7, r * 0.5], [r * 0.46, r * 0.56]]], segs(18)), 0, 0), plate(circle(0, 0, r * 0.44, 6), 0.4, { e: 0.1, corner: 0, n: 1 }).translate(0, 0, r * 0.2)]);
/** A bead of weld along a line. */
export const weld = (P, r = 3) => { const L = []; for (let i = 0; i + 1 < P.length; i++) { const n = Math.max(2, Math.round(Math.hypot(...sub(P[i + 1], P[i])) / (detail.k >= 1 ? 4.5 : 40))); for (let k = 0; k < n; k++) L.push(P[i].map((v, q) => v + (P[i + 1][q] - v) * k / n)); } L.push(P[P.length - 1]); const R = L.map((p, i) => ({ p, k: detail.k >= 1 ? (i % 2 ? 1.12 : 0.88) : 1 })), pos = [], nor = [], uv = [], idx = [], N = 7; R.forEach(({ p, k }, i) => { const d = unit(sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])), x = unit(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d)), y = cross(d, x); for (let j = 0; j < N; j++) { const a = 2 * Math.PI * j / N, n = plus(x.map(v => v * Math.cos(a)), y, Math.sin(a)); pos.push(...plus(p, n, r * k)); nor.push(...n); uv.push(i, j); } if (i) for (let j = 0; j < N; j++) { const a = (i - 1) * N + j, b = (i - 1) * N + (j + 1) % N; idx.push(a, b, b + N, a, b + N, a + N); } }); return geometry(pos, nor, uv, idx); };

// The maker's marks, drawn after their pictures. ADD: a ring, an A that stands up out of it and two Ds; width 2, middle 0.
const A = [[-0.36, -0.40], [-0.335, -0.40], [-0.115, 0.14], [-0.20, 0.14], [-0.255, 0.0], [-0.43, 0.0], [-0.505, 0.14], [-0.59, 0.14], [-0.47, -0.10], [-0.40, -0.27]].map(([x, y]) => [x, -y]), AH = [[[-0.345, -0.22], [-0.275, -0.052], [-0.405, -0.052]].map(([x, y]) => [x, -y])];
const D1 = [[-0.14, -0.12], [0.05, -0.12], [0.19, -0.075], [0.24, 0], [0.19, 0.07], [0.05, 0.11], [-0.055, 0.11]], H1 = [[-0.065, -0.062], [0.04, -0.062], [0.11, -0.035], [0.135, 0], [0.11, 0.032], [0.04, 0.055], [-0.03, 0.055]], D2 = [[0.27, -0.12], [0.62, -0.12], [0.78, -0.075], [0.83, 0], [0.78, 0.07], [0.62, 0.11], [0.30, 0.11], [0.30, 0.055], [0.27, 0.03]], H2 = [[0.36, -0.062], [0.60, -0.062], [0.675, -0.035], [0.70, 0], [0.675, 0.032], [0.60, 0.055], [0.38, 0.055]];
export function add(w, t = 0.8, e = 0.2) {
  const k = w / 2, s = (P) => P.map(([x, y]) => [x * k, y * k, 0]), oval = (a, b, n = 64) => Array.from({ length: fewer(n, 20) }, (_, i, L) => { const q = 2 * Math.PI * i / fewer(n, 20); void L; return [a * k * Math.cos(q), b * k * Math.sin(q), 0]; }), o = { e, corner: 0, n: 1 };
  // the ring is open where the A goes through it
  const ring = [...Array.from({ length: 49 }, (_, i) => { const q = (118 + 344 * i / 48 - 4) * Math.PI / 180; return [k * Math.cos(q), 0.27 * k * Math.sin(q), 0]; }), ...Array.from({ length: 49 }, (_, i) => { const q = (118 + 344 * (48 - i) / 48 - 4) * Math.PI / 180; return [0.905 * k * Math.cos(q), 0.205 * k * Math.sin(q), 0]; })]; void oval;
  return merge([plate(ring, t, o), plate(s(A), t, { ...o, holes: [s(AH[0])] }), plate(s(D1), t, { ...o, holes: [s(H1)] }), plate(s(D2), t, { ...o, holes: [s(H2)] })]);
}
const flatWord = (text, size, o = {}) => word(text, { o: [0, -size / 2, 0], x: [1, 0, 0], y: [0, 1, 0], size, mid: true, rise: 0.5, sink: 0.3, ...o });
export const rigid = (h, t = 0.5) => flatWord('RIGID', h, { rise: t, weight: 0.24, wide: 1.25, gap: 0.36, lean: 0.12 });
export { flatWord };

/** One reflector: a bowl with a light in it, r across its mouth, sunk below z = 0. */
export function cup(r, d, n = 16) {
  const m = fewer(n, 8), R = [[1, 0], [0.84, -0.42], [0.58, -0.80], [0.22, -1]], pos = [], idx = [], P = (k, i) => { const a = 2 * Math.PI * (i + (k % 2) / 2) / m; return [r * R[k][0] * Math.cos(a), r * R[k][0] * Math.sin(a), d * R[k][1]]; };
  // cut into small flats, as the polished bowls of such lamps are: each flat mirrors another piece of the room
  for (let k = 0; k < 3; k++) for (let i = 0; i < m; i++) { const a = P(k, i), b = P(k, i + 1), c = P(k + 1, i + (k % 2)), e = P(k + 1, i + 1 + (k % 2)); for (const t of [[a, b, c], [b, e, c]]) { idx.push(pos.length / 3, pos.length / 3 + 1, pos.length / 3 + 2); for (const q of t) pos.push(...q); } }
  const g = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); let up = 0; for (let i = 0; i < g.attributes.normal.count; i++) up += g.attributes.normal.getZ(i); if (up < 0) turnOver(g); return g;
}
const chip = (r, d) => plate(circle(0, 0, r * 0.24, 10), 1, { e: 0.3, corner: 0, n: 1 }).translate(0, 0, -d);
/** Puts a lamp's pieces, { material: [geometry...] }, in place with `to`. */
export const lay = (B, L, to, two = false) => { for (const [m, G] of Object.entries(L)) for (const g of G) B.add(to(g), m, two); };
const move = (L, x, y, z, turn = 0) => { for (const G of Object.values(L)) for (const g of G) { if (turn) g.rotateZ(turn); g.translate(x, y, z); } return L; };
const reflectors = (L, at, r, d) => { const n = r > 15 ? 22 : 12; for (const [x, y] of at) { L.optic.push(cup(r, d, n).translate(x, y, 0)); L.bulb.push(chip(r, d).translate(x, y, 0)); } };
/** Rigid's E-series bar: two rows of small reflectors behind one clear strip, a screwed frame, cast fins behind, the name on both ends. */
export function rigidBar(w = 546, h = 72) {
  const L = { satinblack: [], optic: [], bulb: [], lens: [], ringbolt: [], white: [], inner: [] }, x = w / 2, n = Math.round((w - 44) / 25.2), pitch = (w - 44) / n, at = []; for (let i = 0; i < n; i++) for (const y of [-1, 1]) at.push([-x + 22 + pitch * (i + 0.5), y * 12.6]);
  L.satinblack.push(plate(box(-x, x, -h / 2, h / 2, 3), 22, { e: 1.4, corner: 3, back: true, holes: [box(-x + 21, x - 21, -26, 26, 3)] }).translate(0, 0, -16)); L.inner.push(plate(box(-x + 18, x - 18, -28, 28, 0), 1, { e: 0.3, corner: 0, n: 1 }).translate(0, 0, -15));
  for (const y of [-1, 1]) L.satinblack.push(plate(box(-x + 21, x - 21, y * 30.5 - 4.4, y * 30.5 + 4.4, 1), 3, { e: 0.6, corner: 1, n: 1 }).translate(0, 0, 5));
  for (let k = 0; k < fewer(6, 3); k++) L.satinblack.push(roundBox(w - 6, 2.6, 46, 0.8, 1).translate(0, -h / 2 + 7 + k * (h - 14) / (fewer(6, 3) - 1), -39)); L.satinblack.push(roundBox(w - 20, h - 24, 34, 2, 1).translate(0, 0, -34));
  reflectors(L, at, 12.2, 12); L.lens.push(plate(box(-x + 21, x - 21, -26, 26, 2), 2, { e: 0.6, corner: 2, n: 1 }).translate(0, 0, 1));
  for (let i = 0; i < 10; i++) for (const y of [-31, 31]) L.ringbolt.push(bolt(2.4, 1.4, { sides: 10 }).translate(-x + 30 + i * (w - 60) / 9, y, 7.6));
  for (const s of [-1, 1]) { L.satinblack.push(plate(box(s * x - 11, s * x + 11, -h / 2 - 1, h / 2 + 1, 4), 8, { e: 1.2, corner: 4, back: true }).translate(-s * 10, 0, 1)); L.white.push(rigid(11).rotateZ(s * Math.PI / 2).translate(s * (x - 10.5), 0, 9.2)); for (const y of [-h / 2 + 6, h / 2 - 6]) L.ringbolt.push(bolt(3.2, 2, { sides: 6 }).translate(s * (x - 10), y, 9)); }
  return L;
}
/** A pod of four reflectors, three inches square: Rigid's D-series (square mouth, name above) or Baja Designs' Squadron (round corners). */
export function pod(kind = 'rigid', glass = 'lens') {
  const L = { satinblack: [], optic: [], bulb: [], [glass]: [], ringbolt: [], white: [], inner: [] }, a = 40, R = kind === 'rigid';
  L.satinblack.push(plate(box(-a, a, -a, R ? a + 6 : a, R ? 9 : 22), 18, { e: 2.4, corner: 9, back: true, holes: [R ? box(-29, 29, -30, 28, 4) : box(-34, 34, -34, 34, 18)] }).translate(0, 0, -14)); L.satinblack.push(roundBox(70, 70, 40, 5, 2).translate(0, 0, -34)); L.inner.push(plate(box(-33, 33, -33, 33, 0), 1, { e: 0.3, corner: 0, n: 1 }).translate(0, 0, -13.4));
  const q = R ? 14.2 : 15.6; reflectors(L, [[-q, -q], [q, -q], [-q, q], [q, q]], R ? 14 : 15, 11);
  L[glass].push(plate(R ? box(-29, 29, -30, 28, 4) : box(-34, 34, -34, 34, 18), 3, { e: 1, corner: 4, n: 2 }).translate(0, 0, 0));
  for (const [x, y] of R ? [[-34, -34], [34, -34], [-34, 34], [34, 34], [-34, 0], [34, 0]] : [[0, -31], [0, 31], [-31, 0], [31, 0]]) L.ringbolt.push(bolt(R ? 2.6 : 3.4, 1.6, { sides: 6 }).translate(x, y, R ? 3.6 : 3.4)); if (R) L.white.push(rigid(6).translate(0, 37.5, 4.1));
  return L;
}
/** The outline round four bowls that touch. */
const clover = (r) => { const out = [], n = fewer(14, 7); for (const [x, y, a0] of [[1, 1, -90], [-1, 1, 0], [-1, -1, 90], [1, -1, 180]]) for (let i = 0; i <= n; i++) { const a = (a0 + 7 + 256 * i / n) * Math.PI / 180; out.push([x * 18.4 + r * Math.cos(a), y * 18.6 + r * Math.sin(a), 0]); } return out; };
/** Baja Designs' LP4: a round body cut off at the sides, two bowls above, two ribbed lenses below. */
export function lp4(glass = 'lens') {
  const L = { satinblack: [], gloss: [], optic: [], bulb: [], [glass]: [], ringbolt: [], white: [], clearprism: [] }, r = 64, w = 45, face = (k = 0) => { const a = Math.acos((w - k) / (r - k)), out = []; for (const s of [0, Math.PI]) for (let i = 0; i <= 16; i++) { const t = s + a + (Math.PI - 2 * a) * i / 16; out.push([(r - k) * Math.cos(t), (r - k) * Math.sin(t), 0]); } return out; };
  L.satinblack.push(facing(lathe([[[70, -14], [70, 0], [68.6, 2], [66, 2.4], [64.6, 0], [64.6, -14]]], segs(64)), -6, 67)); L.gloss.push(plate(face(0), 12, { e: 1.6, corner: 0, back: true, holes: [clover(18.6)] }).translate(0, 0, -10)); L.satinblack.push(facing(lathe([[[60, -10], [60, -46], [40, -62], [0, -62]]], segs(32)), -200, 100));
  // the ribs cast into the round parts above and below
  for (const s of [-1, 1]) for (const a of [-40, -22, 22, 40]) L.gloss.push(roundBox(2.4, 15, 5, 0.8, 1).translate(0, 52, 3).rotateZ((a + (s > 0 ? 0 : 180)) * Math.PI / 180));
  for (const s of [-1, 1]) { L.gloss.push(plate(box(-9, 9, -4, 4, 3), 4, { e: 1, corner: 3, n: 1 }).translate(0, s * 60, 0)); if (detail.k > 0.4) L.white.push(flatWord('BAJA DESIGNS', 3.4, { weight: 0.2, gap: 0.3 }).rotateZ(s * Math.PI / 2).translate(s * 40.4, 0, 2.2)); }
  reflectors(L, [[-18.4, 18.6], [18.4, 18.6], [-18.4, -18.6], [18.4, -18.6]], 18, 14); L.gloss.push(plate(Array.from({ length: 6 }, (_, i) => [8 * Math.cos((i + 0.5) * Math.PI / 3), 8 * Math.sin((i + 0.5) * Math.PI / 3), 1]), 4, { e: 0.8, corner: 1, n: 1 }).translate(0, 0, -2)); L.ringbolt.push(plate(Array.from({ length: 6 }, (_, i) => [5.4 * Math.cos((i + 0.5) * Math.PI / 3), 5.4 * Math.sin((i + 0.5) * Math.PI / 3), 0]), 0.6, { e: 0.2, corner: 0, n: 1, holes: [Array.from({ length: 6 }, (_, i) => [4.2 * Math.cos((i + 0.5) * Math.PI / 3), 4.2 * Math.sin((i + 0.5) * Math.PI / 3), 0])] }).translate(0, 0, 2.1));
  { const m = detail.k > 0.4 ? 5 : 2, p = 34.1 / (2 * m + 1); for (const x of [-18.4, 18.4]) for (let k = -m; k <= m; k++) { const h = Math.sqrt(Math.max(0, 17 * 17 - (k * p) ** 2)); if (h > 3) L.clearprism.push(roundBox(p * 0.71, 2 * h, 1.6, 0.7, 1).translate(x + k * p, -18.6, 0.6)); } }
  L[glass].push(plate(clover(18.2), 2.4, { e: 0.8, corner: 0, n: 1 }).translate(0, 0, 0.8));
  return L;
}
export { move };
/** A tow tab: thick plate cut with an eye and a hook-shaped notch, standing out from its foot at x = 0 along -x; y up, the plate across z. */
export const towTab = (t = 25) => plate([[14, -40, 2], [14, 46, 2], [-20, 46, 5], [-29, 30, 4], [-40, 30, 4], [-46, 46, 6], [-66, 40, 10], [-66, -8, 24], [-34, -40, 22]], t, { e: 2.6, corner: 4, n: 3, back: true, holes: [circle(-36, -2, 12.5, 28)] }).translate(0, 0, -t / 2);
/** What stands behind any bumper that is not Ford's own: the open ends of the frame, a beam between them, and the dark above it. */
export function frameEnds(B) { B.both(plate(box(-28, 28, -34, 34, 5), 190, { e: 0.8, corner: 5, n: 1, back: true, holes: [box(-23, 23, -29, 29, 3)] }).rotateY(-Math.PI / 2).translate(-430, 176, 540), 'under'); for (const y of [160, 192]) B.both(bolt(9, 7, { sides: 6 }).translate(-470, y, 568), 'bolt'); B.add(roundBox(70, 60, 1080, 10, 2).translate(-545, 172, 0), 'under'); B.add(roundBox(270, 6, 960, 2, 1).translate(-560, 322, 0), 'dark'); B.add(roundBox(150, 6, 1240, 2, 1).translate(-500, 321, 0), 'dark'); }
export { loft, tube, box, circle, plate, bolt, merge, roundBox, facing };

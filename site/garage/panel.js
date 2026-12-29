// Bodywork. A panel is an outline cut out of a smooth surface: the outline is drawn flat in the surface's own two directions
// (u, v, in millimetres), the surface says where each (u, v) stands in space, and the panel gets a rolled edge and a flange that
// turns in, as pressed steel has. Normals come from the surface itself, never from the triangles, so a reflection runs over the
// panel without a facet or a ripple however the mesh lies.
import * as THREE from '../watch3d/vendor/three.module.js';
import { roundPoly, polyArea, merge } from '../watch3d/kit/geo.js';
import { fewer, wider } from './detail.js';

/** Knot positions from a to b about `step` apart, with extra rows at features: [centre, half width, rows]. */
export function knots(a, b, step, features = []) {
  const set = []; step = wider(step);
  const n = Math.max(1, Math.round((b - a) / step));
  const busy = (x) => features.some(([c, w]) => x > c - w - step * 0.3 && x < c + w + step * 0.3);
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; if (i === 0 || i === n || !busy(x)) set.push(x); }
  for (const [c, w, k0 = 4] of features) for (let i = 0, k = fewer(k0, 3); i <= k; i++) { const x = c - w + 2 * w * i / k; if (x > a && x < b) set.push(x); }
  set.sort((p, q) => p - q);
  const out = [set[0]];
  for (const x of set) if (x - out[out.length - 1] > 0.4) out.push(x);
  return out;
}

/** The piecewise straight map from knot positions to whole numbers, so that the mesher sees even squares. */
function warp(k) {
  const n = k.length - 1;
  return (x) => {
    if (x <= k[0]) return (x - k[0]) / (k[1] - k[0]);
    if (x >= k[n]) return n + (x - k[n]) / (k[n] - k[n - 1]);
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (k[m] <= x) lo = m; else hi = m; }
    return lo + (x - k[lo]) / (k[hi] - k[lo]);
  };
}

/** Points added along a closed outline wherever it runs longer than a cell or crosses a knot line. */
function densify(poly, ku, kv, wu, wv) {
  const out = [];
  for (let i = 0, n = poly.length; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n], cut = [];
    const a = [wu(p[0]), wv(p[1])], b = [wu(q[0]), wv(q[1])];
    for (const [d, k] of [[0, ku], [1, kv]]) {
      const lo = Math.min(p[d], q[d]), hi = Math.max(p[d], q[d]);
      if (hi - lo < 1e-6) continue;
      for (const x of k) if (x > lo && x < hi) cut.push((x - p[d]) / (q[d] - p[d]));
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(len / 0.9 - 1e-6);
    for (let j = 1; j < m; j++) cut.push(j / m);
    cut.sort((s, t) => s - t);
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), gap = Math.min(0.25, 0.4 / Math.max(L, 1e-6) + 0.12 / Math.max(m, 1));
    out.push([p[0], p[1]]);
    let last = 0;
    for (const t of cut) if (t - last > gap && 1 - t > gap) { out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); last = t; }
  }
  return out;
}

const clean = (poly) => poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05; });

/** Unit normals of a closed outline that point into the metal; `inward` is +1 for the outer edge (anticlockwise), as for a hole (clockwise). */
function edgeNormals(poly) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], p = poly[i], b = poly[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const k = 1 / Math.max(0.5, 1 + ux * vx + uy * vy);
    out.push([(-uy - vy) * k, (ux + vx) * k]);
  }
  return out;
}

const inside = (poly, x, y) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};

/**
 * Fills loops (the first anticlockwise, holes clockwise, already dense) with even triangles: the outline is cut into ears, the grid
 * points go in one by one, and edges flip until every triangle is as round as it can be (Delaunay) in knot space.
 */
function fill(loops, ku, kv, wu, wv, note) {
  const P = [], Q = [];                          // Q: knot space, with a hair of jitter so that no three stand in one line
  let seed = 7; const jit = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2e-4;
  const flat = loops.map(l => l.map(p => { P.push(p); const q = new THREE.Vector2(wu(p[0]) + jit(), wv(p[1]) + jit()); Q.push(q); return q; }));
  const faces = THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1));
  const V = [], N = [];
  const area = (a, b, c) => (Q[b].x - Q[a].x) * (Q[c].y - Q[a].y) - (Q[b].y - Q[a].y) * (Q[c].x - Q[a].x);
  let sum = 0;
  for (const [a, b, c] of faces) { const s = area(a, b, c); sum += Math.abs(s) / 2; V.push(s >= 0 ? [a, b, c] : [a, c, b]); N.push([-1, -1, -1]); }
  const want = flat.reduce((s, l) => s + Math.abs(THREE.ShapeUtils.area(l)) * (l === flat[0] ? 1 : -1), 0);
  if (Math.abs(sum - want) > 0.02 * Math.abs(want) + 0.05) note?.(`the outline did not fill: ${sum.toFixed(1)} of ${want.toFixed(1)} cells`);
  const edges = new Map();
  V.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], back = edges.get(b * 1e6 + a); if (back) { N[i][k] = back[0]; N[back[0]][back[1]] = i; } else edges.set(a * 1e6 + b, [i, k]); } });
  // N[t][k] is the neighbour over the edge V[t][k] - V[t][k + 1]
  const inCircle = (a, b, c, d) => {
    const ax = Q[a].x - Q[d].x, ay = Q[a].y - Q[d].y, bx = Q[b].x - Q[d].x, by = Q[b].y - Q[d].y, cx = Q[c].x - Q[d].x, cy = Q[c].y - Q[d].y;
    return (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay) > 1e-9;
  };
  const relink = (t, from, to) => { if (t >= 0) { const k = N[t].indexOf(from); if (k >= 0) N[t][k] = to; } };
  const legal = (stack) => {
    let guard = 0;
    while (stack.length && guard++ < 4000) {
      const [t, k] = stack.pop(), o = N[t][k];
      if (o < 0) continue;
      const a = V[t][k], b = V[t][(k + 1) % 3], c = V[t][(k + 2) % 3], j = N[o].indexOf(t);
      if (j < 0) continue;
      const d = V[o][(j + 2) % 3];
      if (!inCircle(a, b, c, d) || area(c, a, d) <= 1e-7 || area(d, b, c) <= 1e-7) continue;
      const nbc = N[t][(k + 1) % 3], nca = N[t][(k + 2) % 3], nad = N[o][(j + 1) % 3], ndb = N[o][(j + 2) % 3];
      V[t] = [c, a, d]; N[t] = [nca, nad, o];
      V[o] = [d, b, c]; N[o] = [ndb, nbc, t];
      relink(nad, o, t); relink(nbc, t, o);
      stack.push([t, 0], [t, 1], [o, 0], [o, 1]);
    }
  };
  const all = []; for (let t = 0; t < V.length; t++) for (let k = 0; k < 3; k++) all.push([t, k]);
  for (const e of all) legal([e]);
  let hint = 0;
  const find = (q) => {
    let t = hint;
    for (let step = 0; step < 400; step++) {
      let next = -2;
      for (let k = 0; k < 3; k++) { const a = Q[V[t][k]], b = Q[V[t][(k + 1) % 3]]; if ((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x) < 0) { next = N[t][k]; break; } }
      if (next === -2) return t;
      if (next < 0) break;
      t = next;
    }
    for (t = 0; t < V.length; t++) { let ok = true; for (let k = 0; k < 3 && ok; k++) { const a = Q[V[t][k]], b = Q[V[t][(k + 1) % 3]]; ok = (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x) >= 0; } if (ok) return t; }
    return -1;
  };
  const segs = []; for (const l of flat) for (let i = 0; i < l.length; i++) segs.push([l[i], l[(i + 1) % l.length]]);
  const near = (x, y) => { for (const [a, b] of segs) { const dx = b.x - a.x, dy = b.y - a.y, s = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))), ex = x - a.x - s * dx, ey = y - a.y - s * dy; if (ex * ex + ey * ey < 0.16) return true; } return false; };
  const box = P.reduce((m, p) => [Math.min(m[0], p[0]), Math.max(m[1], p[0]), Math.min(m[2], p[1]), Math.max(m[3], p[1])], [1e9, -1e9, 1e9, -1e9]);
  for (let i = 0; i < ku.length; i++) for (let jj = 0; jj < kv.length; jj++) {
    const j = i % 2 ? kv.length - 1 - jj : jj, u = ku[i], v = kv[j];
    if (u <= box[0] || u >= box[1] || v <= box[2] || v >= box[3]) continue;
    if (!inside(loops[0], u, v) || loops.slice(1).some(h => inside(h, u, v)) || near(i, j)) continue;
    const q = new THREE.Vector2(i + jit(), j + jit()), t = find(q);
    if (t < 0) continue;
    const p = P.push([u, v]) - 1; Q.push(q);
    const [a, b, c] = V[t], [nab, nbc, nca] = N[t], t1 = V.length, t2 = t1 + 1;
    V[t] = [a, b, p]; V.push([b, c, p], [c, a, p]);
    N[t] = [nab, t1, t2]; N.push([nbc, t2, t], [nca, t, t1]);
    relink(nbc, t, t1); relink(nca, t, t2);
    legal([[t, 0], [t1, 0], [t2, 0]]);
    hint = t;
  }
  return { P, V };
}

const _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0], _d = [0, 0, 0];
/** Place and normal of a surface at (u, v); `side` is -1 where the surface's own two directions make a normal that points in. */
export function frame(surf, u, v, side, out) {
  const h = 0.6;
  surf(u - h, v, _a); surf(u + h, v, _b); surf(u, v - h, _c); surf(u, v + h, _d);
  const ux = _b[0] - _a[0], uy = _b[1] - _a[1], uz = _b[2] - _a[2], vx = _d[0] - _c[0], vy = _d[1] - _c[1], vz = _d[2] - _c[2];
  let x = (uy * vz - uz * vy) * side, y = (uz * vx - ux * vz) * side, z = (ux * vy - uy * vx) * side;
  const l = Math.hypot(x, y, z) || 1;
  surf(u, v, _a);
  out.p[0] = _a[0]; out.p[1] = _a[1]; out.p[2] = _a[2];
  out.n[0] = x / l; out.n[1] = y / l; out.n[2] = z / l;
  out.du[0] = ux / (2 * h); out.du[1] = uy / (2 * h); out.du[2] = uz / (2 * h);
  out.dv[0] = vx / (2 * h); out.dv[1] = vy / (2 * h); out.dv[2] = vz / (2 * h);
  return out;
}
const newFrame = () => ({ p: [0, 0, 0], n: [0, 0, 0], du: [0, 0, 0], dv: [0, 0, 0] });

/**
 * panel({ surf, outline, ... }) -> BufferGeometry
 *   surf(u, v, out)   the surface, in mm
 *   outline           [[u, v, corner radius?], ...]; `corner` is the radius where none is given
 *   ku, kv            knot rows (see `knots`)
 *   holes             outlines cut out of it; each gets the same rolled edge
 *   gap               half the panel gap, taken off all round (holes grow by it)
 *   roll, flange      radius of the rolled edge; how deep the turned-in flange goes
 *   side              -1 to turn the surface over
 *   lift              moves the whole panel out along its normal
 *   back              closes the panel behind, so that it is a solid of the flange's depth and not a sheet one can look through from the inside
 *   note              called with a line of text when something did not work
 */
export function panel({ surf, outline, ku, kv, holes = [], gap = 2, roll = 3, flange = 14, side = 1, corner = 8, lift = 0, rollSteps = 4, steps = 6, mirror = false, back = false, note = null, keepLoops = null }) {
  rollSteps = fewer(rollSteps); steps = fewer(steps, 2);
  const wu = warp(ku), wv = warp(kv);
  const loops = [outline, ...holes].map((o, i) => {
    // a corner tighter than the metal taken off it would turn inside out, so it stays a plain mitre
    let p = roundPoly(o.map(q => { const r = q[2] ?? corner; return [q[0], q[1], r > gap + roll + 1 ? r : 0]; }), 0, steps);
    if ((polyArea(p) > 0) !== (i === 0)) p = p.reverse();
    p = clean(p);
    if (gap) { const n = edgeNormals(p); p = p.map((q, k) => [q[0] + n[k][0] * gap, q[1] + n[k][1] * gap]); }
    const n = edgeNormals(p), core = clean(p.map((q, k) => [q[0] + n[k][0] * roll, q[1] + n[k][1] * roll]));
    return densify(core, ku, kv, wu, wv);
  });
  const { P, V } = fill(loops, ku, kv, wu, wv, note);
  const pos = [], nor = [], uv = [], idx = [], f = newFrame();
  const add = (x, y, z, a, b, c, u, v) => { pos.push(x, y, z); nor.push(a, b, c); uv.push(u, v); return pos.length / 3 - 1; };
  for (const [u, v] of P) { frame(surf, u, v, side, f); add(f.p[0] + f.n[0] * lift, f.p[1] + f.n[1] * lift, f.p[2] + f.n[2] * lift, f.n[0], f.n[1], f.n[2], u, v); }
  for (const [a, b, c] of V) if (side > 0) idx.push(a, b, c); else idx.push(a, c, b);
  const front = P.length, Q = back ? P.map(([u, v]) => { frame(surf, u, v, side, f); const d = lift - flange; return add(f.p[0] + f.n[0] * d, f.p[1] + f.n[1] * d, f.p[2] + f.n[2] * d, -f.n[0], -f.n[1], -f.n[2], u, v); }) : null; void front;
  if (Q) for (const [a, b, c] of V) if (side > 0) idx.push(Q[a], Q[c], Q[b]); else idx.push(Q[a], Q[b], Q[c]);
  let base = 0;
  for (const loop of loops) {
    const n = loop.length, E = edgeNormals(loop), rings = [];
    let prev = loop.map((_, i) => base + i);
    const F = loop.map(([u, v], i) => {
      const w = frame(surf, u, v, side, newFrame()), ou = -E[i][0], ov = -E[i][1];
      let t = [0, 1, 2].map(k => w.du[k] * ou + w.dv[k] * ov); const d = t[0] * w.n[0] + t[1] * w.n[1] + t[2] * w.n[2];
      t = t.map((x, k) => x - d * w.n[k]); const l = Math.hypot(...t) || 1;
      return { ...w, t: t.map(x => x / l), u, v };
    });
    const ring = (out, down, cn, ct) => F.map((w, i) => { const s = Math.hypot(...[0, 1, 2].map(k => w.n[k] * cn + w.t[k] * ct)) || 1; return add(...[0, 1, 2].map(k => w.p[k] + w.n[k] * (lift - down) + w.t[k] * out), ...[0, 1, 2].map(k => (w.n[k] * cn + w.t[k] * ct) / s), w.u, w.v); });
    const sew = (A, B) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (side > 0) idx.push(A[i], B[i], B[j], A[i], B[j], A[j]); else idx.push(A[i], B[j], B[i], A[i], A[j], B[j]); } };
    for (let k = 1; k <= rollSteps; k++) { const a = Math.PI / 2 * k / rollSteps, r = ring(roll * Math.sin(a), roll * (1 - Math.cos(a)), Math.cos(a), Math.sin(a)); sew(prev, r); prev = r; }
    if (flange > roll) sew(prev, ring(roll, flange, 0, 1));
    if (Q) sew(ring(roll, flange, -1, 0), loop.map((_, i) => Q[base + i]));
    keepLoops?.push(F);
    base += n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return mirror ? mirrorZ(g) : g;
}

/** The same part for the other side of the truck. */
export function mirrorZ(g) {
  const m = g.clone(), p = m.attributes.position, n = m.attributes.normal;
  for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); }
  if (m.index) { const a = m.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
  else for (const k of ['position', 'normal', 'uv']) { const at = m.attributes[k]; if (!at) continue; const s = at.itemSize, a = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < s; c++) { const x = (i + 1) * s + c, y = (i + 2) * s + c, t = a[x]; a[x] = a[y]; a[y] = t; } }
  return m;
}
export const both = (g) => merge([g, mirrorZ(g)]);

/** A smooth step from 0 to 1 between a and b, and a soft bump. */
export const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
export const mix = (a, b, t) => a + (b - a) * t;

/** A smooth curve through points [x, y] (monotone cubic: it never overshoots a flat stretch). */
export function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
    const h0 = pts[i][0] - pts[i - 1][0], h1 = pts[i + 1][0] - pts[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1] + m[0] * (x - pts[0][0]);
    if (x >= pts[n - 1][0]) return pts[n - 1][1] + m[n - 1] * (x - pts[n - 1][0]);
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

/** A dark strip behind a gap, following it along the skin `deep` below: what a door's seal and jamb are to the eye. `side` as for a panel. */
export function jamb({ surf, line, wide = 34, deep = 20, side = 1, step = 40 }) {
  const P = [], o = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < line.length - 1; i++) { const n = Math.max(1, Math.ceil(Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) / step - 1e-6)); for (let k = 0; k < n; k++) P.push([0, 1].map(d => line[i][d] + (line[i + 1][d] - line[i][d]) * k / n)); }
  P.push(line[line.length - 1].slice(0, 2));
  P.forEach((p, i) => {
    const q = P[Math.max(0, i - 1)], r = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, n = [-(r[1] - q[1]) / l, (r[0] - q[0]) / l];
    for (const k of [-1, 1]) {
      const u = p[0] + n[0] * k * wide, v = p[1] + n[1] * k * wide; surf(u, v, o); surf(u + 1, v, a); surf(u, v + 1, b);
      const A = a.map((x, j) => x - o[j]), B = b.map((x, j) => x - o[j]), N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], L = side * (Math.hypot(...N) || 1);
      for (let j = 0; j < 3; j++) { pos.push(o[j] - N[j] / L * deep); nor.push(N[j] / L); } uv.push(u, v);
    }
    if (i) { const c = i * 2; if (side > 0) idx.push(c - 2, c, c - 1, c - 1, c, c + 1); else idx.push(c - 2, c - 1, c, c - 1, c + 1, c); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

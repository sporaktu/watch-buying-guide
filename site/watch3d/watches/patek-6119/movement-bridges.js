// The calibre 30-255 PS's six bridges and its main plate: what the watch shows of its finishing. Built in movement-parts.js's axes (x right,
// y up as the back shows it, z = h towards the glass); movement.js turns the whole over. movement-finish.js has the surfaces.
//
//   faces    six flat tops in one mesh, so that one run of stripes and one map of engraving go straight on across them all
//   bevels   a quarter of a tube along every edge, its true normals; at a sharp corner the two bevels meet in a mitre whose ridge both share
//   walls    from the bevel down to the plate, and inside every hole cut for a jewel, a screw or a pin (movement-train.js fills those)
//   floors   the plate: the high ground the bridges are screwed to, the ground round the second wheel, the deep floor, and what is sunk in them
import * as THREE from '../../vendor/three.module.js';
import { TAU, polyArea } from '../../kit/geo.js';
import { BRIDGES, outlineOf, BEVEL, H, JEWELS, SCREW, SCREWS, PINS, STEMSCREW, KIDNEY, CASING, ENGRAVED, SEAL, REGULATE } from './movement-parts.js';
import { cutLine, cutSeal, cutLetter } from './lettering.js';
import { goldMap, shadeMap, striped, spotted, polish, satin } from './movement-finish.js';

const STEPS = 6;                    // across a bevel
// NOT IN DIMS: the plate's levels and sinks. The macros show the bridges lying on ground that stands close under them (the slots at 12, at 6
// and by the casing screw at 4), cut away in round sinks for each wheel; its edges read off the calibre picture, levels [E] from which part
// passes over which.
export const LEVEL = { high: H.bridgeUnder + 0.02, middle: -0.92, deep: H.plate, fourth: H.plate - 0.03, balance: H.plate - 0.15, well: H.plate - 0.37, base: -2.55 };
const PLATE_R = 15.18;              // [M] 30.4 across inside the case, less a hair
const SINKS = {                     // [middle, radius]
  barrelLeft: [[-5.45, 6.08], 6.85], barrelRight: [[7.82, 2.28], 6.85],      // [R] the edge that crosses at (5.6, -4.2) and at (-0.35, 10)
  winding: [[1.85, 6.5], 3.2], centre: [[0, 0], 2.05], intermediate: [[-1.67, -2.65], 1.95],      // [R] (-2.6, -1.4)
  second: [[-4.05, -4.48], 4.75], third: [[-3.6, -8.4], 3.65], fourth: [[0.02, -7.53], 3.55],     // [R] (-2.4, -11.9); (1.5, -4.3), (2.6, -5.1)
  escape: [[0.8, -10.95], 2.6], balance: [[5.82, -8.85], 5.4],               // [R] (9.4, -4.9), (10.0, -5.4)
  setting: [[-9.35, -8.0], 1.7],                                             // [E] round the setting lever's spring, between bridges A and D
};
const WELL = { r1: 3.15, r0: 2.62 };           // [R] the step round the balance staff, (4.2, -6.1) and (4.1, -6.95)
const SLIVER = 5;                              // mm2
const CASING_R = 1.26;                         // [R] the milled place round a casing screw, a crescent of it shows at (12.5, -5)
const SPOT = { wide: 1.12, small: 0.52 };      // [R] from spot to spot: 1.06 to 1.17 near the balance, about 0.5 in the fourth wheel's sink

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ring = (at, r, n) => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos(TAU * i / n), at[1] + r * Math.sin(TAU * i / n)]);
const inside = (p, loop) => { let k = false; for (let i = 0, n = loop.length; i < n; i++) { const a = loop[i], b = loop[(i + 1) % n]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };

/** Triangles gathered for one material. */
class Heap {
  constructor() { this.p = []; this.n = []; this.a = []; }
  tri(a, b, c, na, nb, nc, aux = [0, 0, 0, 0]) {      // turned so that it faces the way its normals do
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-16) return;
    const m = [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]], ok = x * m[0] + y * m[1] + z * m[2] > 0;
    for (const [q, k] of ok ? [[a, na], [b, nb], [c, nc]] : [[a, na], [c, nc], [b, nb]]) { this.p.push(q[0], q[1], q[2]); this.n.push(k[0], k[1], k[2]); this.a.push(...aux); }
  }
  quad(a, b, c, d, na, nb, nc, nd, aux) { this.tri(a, b, c, na, nb, nc, aux); this.tri(a, c, d, na, nc, nd, aux); }
  /** A flat face with holes at height z. */
  flat(loop, holes, z, aux) {
    const all = [loop, ...holes].flat(), v = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), up = [0, 0, 1];
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v(loop), holes.map(v))) this.tri([...all[i], z], [...all[j], z], [...all[k], z], up, up, up, aux);
  }
  /** An upright wall along a loop or line; normal(p) points out of it. */
  wall(line, z0, z1, normal, closed = true) {
    for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
      const a = line[i], b = line[(i + 1) % line.length], na = normal(a), nb = normal(b);
      this.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], na, nb, nb, na);
    }
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { uv[i * 2] = this.p[i * 3] + this.p[i * 3 + 2] * 0.7; uv[i * 2 + 1] = this.p[i * 3 + 1] + this.p[i * 3 + 2] * 0.4; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('mvAux', new THREE.Float32BufferAttribute(this.a, 4));
    const m = new THREE.Mesh(g, material); m.name = name; m.receiveShadow = true; m.castShadow = false;
    return m;
  }
}
const about = (at, s) => (p) => { const l = far(p, at) || 1; return [s * (p[0] - at[0]) / l, s * (p[1] - at[1]) / l, 0]; };

// ---------------------------------------------------------------- a bridge's edge
/** The bevel's cross-section: how far in (0 to 1), how far up (0 to 1), and the lean of its normal. A quarter of a tube, less its last
 *  few degrees at either end, so that it meets the face and the wall in a line. */
const TUBE = (() => {
  const a0 = 5 * Math.PI / 180, a1 = 79 * Math.PI / 180, x = (a) => 1 - Math.cos(a), z = (a) => Math.sin(a);
  return Array.from({ length: STEPS + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / STEPS; return { u: (x(a) - x(a0)) / (x(a1) - x(a0)), v: (z(a) - z(a0)) / (z(a1) - z(a0)), a }; });
})();

/** A run of points between two corners, evenly spaced and freed of the small waves of tracing, which a mirror would show; its ends stay. */
function fair(run, rim, step = 0.1, soft = 0.34) {
  const len = [0]; for (let i = 1; i < run.length; i++) len.push(len[i - 1] + far(run[i], run[i - 1]));
  const L = len[len.length - 1], n = Math.max(2, Math.round(L / step)), out = [];
  for (let i = 0, k = 0; i <= n; i++) { const s = L * i / n; while (k < run.length - 2 && len[k + 1] < s) k++; const t = Math.min(1, (s - len[k]) / (len[k + 1] - len[k] || 1)); out.push([run[k][0] + (run[k + 1][0] - run[k][0]) * t, run[k][1] + (run[k + 1][1] - run[k][1]) * t]); }
  if (rim || n < 6) return out;
  const d = L / n, r = Math.ceil(3 * soft / d), w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-(((i - r) * d) ** 2) / (2 * soft * soft)));
  const smooth = (q) => q.map((_, i) => {
    const at = (j) => (j < 0 ? [2 * q[0][0] - q[Math.min(n, -j)][0], 2 * q[0][1] - q[Math.min(n, -j)][1]] : j > n ? [2 * q[n][0] - q[Math.max(0, 2 * n - j)][0], 2 * q[n][1] - q[Math.max(0, 2 * n - j)][1]] : q[j]);
    let x = 0, y = 0, s = 0; w.forEach((k, j) => { const p = at(i + j - r); x += p[0] * k; y += p[1] * k; s += k; }); return [x / s, y / s];
  });
  const a = smooth(out), b = smooth(a);      // twice a minus b: the waves go, the curve does not draw in
  return a.map((p, i) => (i === 0 || i === n ? out[i] : [2 * p[0] - b[i][0], 2 * p[1] - b[i][1]]));
}
/** Tracing rounds a corner off over its last twentieth of a millimetre: both sides are carried straight on to where they meet. */
function sharpen(runs, off = 0.12, base = 0.2) {
  const end = (pts) => { let i = 1; while (i < pts.length - 3 && far(pts[i], pts[0]) < off) i++; let j = i + 1; while (j < pts.length - 2 && far(pts[j], pts[i]) < base) j++; return { i, a: pts[i], d: [pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]] }; };
  const at = runs.map((b, k) => {
    const a = runs[(k + runs.length - 1) % runs.length], A = end(a.pts.slice().reverse()), B = end(b.pts), P = b.pts[0], c = A.d[0] * B.d[1] - A.d[1] * B.d[0];
    if (Math.abs(c) < 0.15 * Math.hypot(...A.d) * Math.hypot(...B.d)) return null;
    const t = ((B.a[0] - A.a[0]) * B.d[1] - (B.a[1] - A.a[1]) * B.d[0]) / c, X = [A.a[0] + A.d[0] * t, A.a[1] + A.d[1] * t];
    return far(X, P) < 0.2 ? { X, i: A.i, j: B.i } : null;
  });
  runs.forEach((r, k) => { const h = at[k], t = at[(k + 1) % runs.length], n = r.pts.length; r.pts = [h ? h.X : r.pts[0], ...r.pts.slice(h ? h.j : 1, t ? n - t.i : n - 1), t ? t.X : r.pts[n - 1]]; });
}
const closed = (a, b, c, d) => {             // where the pieces a-b and c-d cross, or null
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], k = rx * sy - ry * sx; if (Math.abs(k) < 1e-12) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k;
  return t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 ? [a[0] + rx * t, a[1] + ry * t] : null;
};

/** One bridge into the heaps; returns its outline. holes: [{ at, r } or { loop }]. */
function bridge(key, holes, put, warn) {
  const raw = outlineOf(key, 0.05), ccw = polyArea(raw.map((p) => [p.x, p.y])) > 0, starts = raw.map((p, i) => (p.corner ? i : -1)).filter((i) => i >= 0);
  let runs = starts.map((s, k) => {
    const e = starts[(k + 1) % starts.length] + (k + 1 === starts.length ? raw.length : 0), pts = [];
    for (let i = s; i <= e; i++) { const p = raw[i % raw.length]; pts.push([p.x, p.y]); }
    return { rim: raw[s].rim, pts };
  });
  if (!ccw) runs = runs.reverse().map((r) => ({ rim: r.rim, pts: r.pts.reverse() }));
  sharpen(runs);
  for (const r of runs) {
    r.pts = fair(r.pts, r.rim); const q = r.pts, n = q.length - 1;
    r.out = q.map((_, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], l = far(a, b) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
    // where a countersink comes close to the edge the bevel is pinched to let it by, as on the real bridges
    r.w = q.map((p) => { let w = r.rim ? BEVEL.rim : BEVEL.inner; for (const h of holes) if (h.r) { const gap = far(p, h.at) - h.r; if (gap < 0.06) warn(`bridge ${key}: a hole runs into the edge at ${p[0].toFixed(2)}, ${p[1].toFixed(2)}`); w = Math.min(w, Math.max(0.04, gap - 0.03)); } return w; });
    r.top = q.map((p, i) => [p[0] - r.out[i][0] * r.w[i], p[1] - r.out[i][1] * r.w[i]]);
    r.len = [0]; for (let i = 1; i <= n; i++) r.len.push(r.len[i - 1] + far(q[i], q[i - 1]));
  }
  // the mitre at the corner where run a ends and run b begins: from the corner itself to where the two inner edges cross
  const m = runs.map((b, k) => {
    const a = runs[(k + runs.length - 1) % runs.length], P = b.pts[0], na = a.top.length - 1, ta = [a.pts[na][0] - a.pts[na - 1][0], a.pts[na][1] - a.pts[na - 1][1]], tb = [b.pts[1][0] - P[0], b.pts[1][1] - P[1]];
    if (ta[0] * tb[1] - ta[1] * tb[0] > 0) {        // a corner that stands out
      for (let i = 0; i < Math.min(30, na); i++) for (let j = 0; j <= Math.min(i + 6, b.top.length - 2, 30); j++) for (const [x, y] of [[i, j], [j, i]]) {
        if (x >= na || y >= b.top.length - 1) continue;
        const M = closed(a.top[na - x - 1], a.top[na - x], b.top[y], b.top[y + 1]); if (M) return { P, M };
      }
    }
    const A = a.top[na], B = b.top[0], k2 = ta[0] * tb[1] - ta[1] * tb[0];      // one that stands in, or all but straight: the inner edges run on till they meet
    let M = Math.abs(k2) < 0.02 * Math.hypot(...ta) * Math.hypot(...tb) ? [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] : (() => { const t = ((B[0] - A[0]) * tb[1] - (B[1] - A[1]) * tb[0]) / k2; return [A[0] + ta[0] * t, A[1] + ta[1] * t]; })();
    if (far(M, P) > 0.5) { warn(`bridge ${key}: no mitre at ${P[0].toFixed(2)}, ${P[1].toFixed(2)}`); M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }
    return { P, M };
  });
  const face = [], foot = [], zAt = (v) => H.bridge - BEVEL.drop * (1 - v);
  runs.forEach((r, k) => {
    const q = r.pts, n = q.length - 1, L = r.len[n], ma = m[k], mb = m[(k + 1) % runs.length];
    const nearest = (p) => { let best = 9, s = 0; for (let i = 0; i < n; i++) { const a = q[i], b = q[i + 1], d = r.len[i + 1] - r.len[i], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (d * d))), g = Math.hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]); if (g < best) { best = g; s = r.len[i] + d * t; } } return s; };
    const at = (s, list) => { let i = 0; while (i < n - 1 && r.len[i + 1] < s) i++; const t = (s - r.len[i]) / (r.len[i + 1] - r.len[i]), a = list[i], b = list[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    const mitre = ({ P, M }, end) => {               // the columns that stop at the ridge, from the corner on; where the ridge leans away from this side they all stand at the corner
      let last = end ? L : 0;
      return TUBE.map((t, i) => {
        const R = [P[0] + (M[0] - P[0]) * t.u, P[1] + (M[1] - P[1]) * t.u]; let s = i ? nearest(R) : last; s = end ? Math.min(last, s) : Math.max(last, s); last = s;
        const p = i ? at(s, q) : P, o = at(s, r.out), l = Math.hypot(...o) || 1;
        return { s, p, full: i ? [(R[0] - p[0]) / t.u, (R[1] - p[1]) / t.u] : [0, 0], k: i, o: [o[0] / l, o[1] / l] };
      });
    };
    const head = mitre(ma, false), tail = mitre(mb, true).reverse(), s0 = head[head.length - 1].s, s1 = tail[0].s, cols = [...head];
    if (s1 < s0) warn(`bridge ${key}: two mitres run into each other at ${q[0][0].toFixed(2)}, ${q[0][1].toFixed(2)}`);
    for (let i = 1; i < n; i++) if (r.len[i] > s0 + 0.03 && r.len[i] < s1 - 0.03) cols.push({ p: q[i], full: [r.top[i][0] - q[i][0], r.top[i][1] - q[i][1]], k: STEPS, o: r.out[i] });
    cols.push(...tail);
    const v = (c, j) => [c.p[0] + c.full[0] * TUBE[j].u, c.p[1] + c.full[1] * TUBE[j].u, zAt(TUBE[j].v)];
    const no = (c, j) => { const w = Math.hypot(...c.full) || BEVEL.inner, a = TUBE[j].a, up = Math.sin(a) * w, side = Math.cos(a) * BEVEL.drop, l = Math.hypot(up, side); return [c.o[0] * side / l, c.o[1] * side / l, up / l]; };
    for (let i = 0; i + 1 < cols.length; i++) {
      const a = cols[i], b = cols[i + 1], low = Math.min(a.k, b.k);
      for (let j = 0; j < low; j++) put.bevel.quad(v(a, j), v(b, j), v(b, j + 1), v(a, j + 1), no(a, j), no(b, j), no(b, j + 1), no(a, j + 1));
      if (a.k !== b.k) { const c = a.k > b.k ? a : b, e = a.k > b.k ? b : a; put.bevel.tri(v(e, low), v(c, low), v(c, low + 1), no(e, low), no(c, low), no(c, low + 1)); }
      const na = [a.o[0], a.o[1], 0], nb = [b.o[0], b.o[1], 0], z1 = zAt(0);
      put.wall.quad([...a.p, H.bridgeUnder], [...b.p, H.bridgeUnder], [...b.p, z1], [...a.p, z1], na, nb, nb, na);
      if (a.k === STEPS) face.push(v(a, STEPS).slice(0, 2));
      foot.push(a.p);
    }
  });
  const flat = face.filter((p, i) => far(p, face[(i + face.length - 1) % face.length]) > 1e-4);
  const cuts = holes.map((h) => h.loop || ring(h.at, h.r, Math.max(28, Math.round(h.r * 64))));
  for (const c of cuts) {
    if (c.some((p) => !inside(p, flat))) warn(`bridge ${key}: a hole at ${c[0][0].toFixed(2)}, ${c[0][1].toFixed(2)} breaks its edge`);
    const n = c.length, sgn = polyArea(c) > 0 ? -1 : 1;
    const nor = new Map(c.map((p, i) => { const a = c[(i + n - 1) % n], b = c[(i + 1) % n], l = far(a, b); return [p, [sgn * (b[1] - a[1]) / l, sgn * (a[0] - b[0]) / l, 0]]; }));
    put.wall.wall(c, H.bridgeUnder, H.bridge, (p) => nor.get(p));
  }
  // an inner edge that turns back on itself would fold the bevel
  for (let i = 0, n = flat.length; i < n; i++) { const a = flat[(i + n - 1) % n], b = flat[i], c = flat[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], z = c[0] - b[0], w = c[1] - b[1]; if ((x * z + y * w) / (Math.hypot(x, y) * Math.hypot(z, w)) < -0.9) warn(`bridge ${key}: the bevel folds at ${b[0].toFixed(2)}, ${b[1].toFixed(2)}`); }
  put.face.flat(flat, cuts, H.bridge);
  return foot;
}

// ---------------------------------------------------------------- the plate
/** What lies inside every circle of `within` and outside every one of `without`: [{ loop, holes }] and its edges [{ circle, line, sign }]. */
function region(within, without) {
  const all = [...within.map((c) => ({ c, s: 1 })), ...without.map((c) => ({ c, s: -1 }))], arcs = [];
  for (const { c, s } of all) {
    const cut = [];
    for (const o of all) {
      if (o.c === c) continue; const d = far(c[0], o.c[0]); if (d < 1e-9 || d >= c[1] + o.c[1] || d <= Math.abs(c[1] - o.c[1])) continue;
      const a = Math.atan2(o.c[0][1] - c[0][1], o.c[0][0] - c[0][0]), b = Math.acos((c[1] ** 2 + d * d - o.c[1] ** 2) / (2 * d * c[1])); cut.push(a - b, a + b);
    }
    const list = cut.map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b), spans = list.length ? list.map((a, i) => [a, i + 1 < list.length ? list[i + 1] : list[0] + TAU]) : [[0, TAU]];
    for (const [a, b] of spans) {
      const mid = [c[0][0] + c[1] * Math.cos((a + b) / 2), c[0][1] + c[1] * Math.sin((a + b) / 2)];
      if (!all.every((o) => o.c === c || (far(mid, o.c[0]) < o.c[1]) === (o.s > 0))) continue;
      const n = Math.max(2, Math.ceil((b - a) * c[1] / 0.3)), line = Array.from({ length: n + 1 }, (_, i) => [c[0][0] + c[1] * Math.cos(a + (b - a) * i / n), c[0][1] + c[1] * Math.sin(a + (b - a) * i / n)]);
      arcs.push({ circle: c, sign: s, whole: !list.length, line: s > 0 ? line : line.reverse() });
    }
  }
  const loops = [], left = arcs.slice();
  while (left.length) {
    const first = left.shift(), loop = first.line.slice(0, -1); let end = first.line[first.line.length - 1];
    while (!first.whole && far(end, loop[0]) > 1e-3) { const i = left.findIndex((x) => far(x.line[0], end) < 1e-3); if (i < 0) break; const [x] = left.splice(i, 1); loop.push(...x.line.slice(0, -1)); end = x.line[x.line.length - 1]; }
    loops.push(loop);
  }
  const outer = loops.filter((l) => polyArea(l) > 0).map((loop) => ({ loop, holes: [] }));
  for (const h of loops.filter((l) => polyArea(l) < 0)) { const o = outer.filter((x) => inside(h[0], x.loop)).sort((a, b) => polyArea(a.loop) - polyArea(b.loop))[0]; if (o) o.holes.push(h); }
  return { pieces: outer, arcs };
}
const PLATE = [[0, 0], PLATE_R], casing = CASING.map((c) => [c.at, CASING_R]);
/** The plate's height under a point, for whoever sets a part on it. */
export function plateAt(x, y) {
  const at = (c) => far([x, y], c[0]) < c[1], S = SINKS;
  if (at(S.balance)) { const r = far([x, y], S.balance[0]); return r < WELL.r0 ? LEVEL.well : LEVEL.balance; }
  if (at(S.fourth)) return LEVEL.fourth;
  if (casing.some(at)) return H.casing;
  if (!Object.values(S).some(at)) return LEVEL.high;
  return at(S.second) && !['barrelLeft', 'barrelRight', 'centre', 'intermediate', 'third', 'setting', 'escape'].some((k) => at(S[k])) ? LEVEL.middle : LEVEL.deep;
}
function plate(put) {
  const S = SINKS, others = Object.values(S), down = LEVEL.balance - 0.05;
  const lay = ({ pieces, arcs }, z, aux, foot = down) => {
    // a sliver left standing between two sinks is no part of the real plate: the deep floor runs on under it
    const small = pieces.filter((p) => Math.abs(polyArea(p.loop)) < SLIVER), on = (line) => small.some((p) => p.loop.some((q) => far(q, line[1]) < 1e-6));
    for (const { loop, holes } of pieces.filter((p) => !small.includes(p))) put.floor.flat(loop, holes, z, aux);
    for (const { circle, line, sign } of arcs) if (on(line)) continue; else if (circle === PLATE) put.wall.wall(line, LEVEL.base, z, about([0, 0], 1), false); else if (sign < 0 && foot < z) put.wall.wall(line, foot, z, about(circle[0], -1), false);
  };
  lay(region([PLATE], [...others, ...casing]), LEVEL.high, [0, 0, SPOT.wide, 0]);
  lay(region([PLATE, S.second], [S.barrelLeft, S.barrelRight, S.centre, S.intermediate, S.third, S.fourth, S.balance, S.setting, S.escape]), LEVEL.middle, [0, 0, SPOT.wide * 0.8, 0.5]);
  const deep = region([PLATE], [S.balance, S.fourth]);
  for (const { loop, holes } of deep.pieces) put.floor.flat(loop, holes, LEVEL.deep, [0, 0, SPOT.wide * 0.8, 1]);
  lay({ pieces: [], arcs: deep.arcs.filter((a) => a.circle !== PLATE) }, LEVEL.deep);
  lay(region([S.fourth], [S.balance]), LEVEL.fourth, [0, 0, SPOT.small, 1]);
  const well = [S.balance[0], WELL.r1];
  lay(region([PLATE, S.balance], [well]), LEVEL.balance, [0, 0, SPOT.wide, 0.8], LEVEL.balance);
  { const at = S.balance[0], a = ring(at, WELL.r1, 72), b = ring(at, WELL.r0, 72), no = (p) => { const o = about(at, -1)(p); return [o[0] * 0.37, o[1] * 0.37, 0.93]; };
    a.forEach((p, i) => { const j = (i + 1) % 72; put.floor.quad([...p, LEVEL.balance], [...a[j], LEVEL.balance], [...b[j], LEVEL.well], [...b[i], LEVEL.well], no(p), no(a[j]), no(b[j]), no(b[i]), [...at, 0, 0.3]); });
    put.floor.flat(b, [], LEVEL.well, [...at, 0, 0.8]); }
  for (const c of casing) lay(region([PLATE, c], []), H.casing, [...c[0], 0, 0], H.casing);
  put.wall.flat(ring([0, 0], PLATE_R, 96), [], LEVEL.base, [0, 0, 0, 0]);
}

// ---------------------------------------------------------------- the engraving
/** NOT IN DIMS: how the regulating marks run [R] the calibre picture and the 6119R's back, both within 0.03. */
function regulating() {
  const R = REGULATE, w = R.stroke, line = (points) => ({ points, width: w }), c = R.ring.at, TURN = -62;      // F and S stand square to the two lines beside them
  const bow = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
  const strokes = [...cutLetter('F', R.F, R.cap, TURN), ...cutLetter('S', R.S, R.cap, TURN), R.lineF, R.lineS].map(line);
  strokes.push(line([...bow(R.ring.r - 0.03, -61, 274.5, 48), ...bow(R.ring.inner, 233, -25, 24), bow(R.ring.r - 0.03, -61, -61, 1)[0]]));      // one line: round, up the slit, round the weight and down again
  const fills = [];
  for (const { line: l, tip, cross } of R.arrows) {
    const d = [tip[0] - l[1][0], tip[1] - l[1][1]], k = Math.hypot(...d), u = [d[0] / k, d[1] / k], b = [tip[0] - u[0] * 0.36, tip[1] - u[1] * 0.36];
    strokes.push(line(bend(l, 5)), line(cross));
    fills.push({ outer: [tip, [b[0] - u[1] * 0.135, b[1] + u[0] * 0.135], [b[0] + u[1] * 0.135, b[1] - u[0] * 0.135]] });
  }
  return { strokes, fills };
}
/** A curve through three points. */
const bend = ([a, b, c], n) => Array.from({ length: 2 * n + 1 }, (_, i) => { const t = i / (2 * n), k = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2]; return [0, 1].map((j) => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * k[j] + t * t * c[j]); });
const WORDED = [[-14.4, -10.8, -4.2, 11.4], [3.6, -1.4, 12.1, 7.9], [7.3, -9.6, 10.6, -6.2]];      // the pieces of bridges A, B and F that carry engraving

export function buildBridges({ report }) {
  const group = new THREE.Group(), warn = (t) => report.warnings.push(`movement bridges: ${t}`);
  const put = { face: new Heap(), bevel: new Heap(), wall: new Heap(), floor: new Heap() };
  // every hole goes through the bridge it stands in
  const { from, to, r0 } = KIDNEY, kd = Math.atan2(to[1] - from[1], to[0] - from[0]), half = (at, a) => Array.from({ length: 15 }, (_, i) => { const q = a + Math.PI * i / 14; return [at[0] + r0 * Math.cos(q), at[1] + r0 * Math.sin(q)]; });
  const holes = [...Object.values(JEWELS).map((j) => ({ at: j.at, r: j.sink })), ...SCREWS.map((s) => ({ at: s.at, r: SCREW.sink })), ...[...PINS, STEMSCREW].map((p) => ({ at: p.at, r: p.sink })),
    { at: from, loop: [...half(from, kd + Math.PI / 2), ...half(to, kd - Math.PI / 2)] }];
  const outlines = []; let cut = 0;
  for (const key of Object.keys(BRIDGES)) {
    const rough = outlineOf(key).map((p) => [p.x, p.y]), mine = holes.filter((h) => inside(h.at, rough)); cut += mine.length;
    outlines.push(bridge(key, mine, put, warn));
  }
  if (cut !== holes.length - 1) warn(`${cut} holes cut, not ${holes.length - 1}`);      // the lever's jewel has a small bridge of its own
  plate(put);

  const seal = cutSeal(SEAL), marks = regulating();
  const gold = goldMap({ strokes: [...ENGRAVED.flatMap(cutLine), ...seal.strokes, ...marks.strokes], fills: [...seal.fills, ...marks.fills] }, WORDED);
  for (const l of gold.lost) warn(`engraving: ${l} lies outside its map`);
  const shade = shadeMap(outlines), S = { face: striped(gold), bevel: polish(), wall: satin(), floor: spotted(shade) };
  for (const [k, name] of [['face', 'bridges, striped'], ['bevel', 'bridges, bevels'], ['wall', 'bridges and plate, walls'], ['floor', 'plate, perlage']]) group.add(put[k].mesh(name, S[k]));
  const triangles = Object.values(put).reduce((n, h) => n + h.p.length / 9, 0);
  if (triangles > 110000) warn(`${triangles} triangles, over 110000`);
  group.userData.triangles = triangles;
  return { group, dispose() { gold.map.dispose(); shade.map.dispose(); } };
}

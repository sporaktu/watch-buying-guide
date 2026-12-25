// Small metal parts that lie along a strap: plates bent to its line, rods across it, walls beside it. The folding buckles of the Santos and the
// pin buckle of the Santos-Dumont are made of these. A place is [x, u, h]: across, along the strap's base line (strapline.js), off it away from the wrist.
import * as THREE from '../../vendor/three.module.js';
import { bag, engrave } from './solid.js';

const areaOf = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const fn = (h) => (typeof h === 'function' ? h : () => h);

/** A loop with its corners rounded: points [a, b, r], r the corner's radius. */
export function rounded(points, n = 6) {
  const out = [];
  points.forEach((p, i) => {
    const r = p[2] || 0, a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length]; if (!r) { out.push([p[0], p[1]]); return; }
    const d = [a, b].map((q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }), c = d[0][0] * d[1][0] + d[0][1] * d[1][1], half = Math.acos(Math.max(-1, Math.min(1, c))) / 2;
    const t = r / Math.tan(half), m = [d[0][0] + d[1][0], d[0][1] + d[1][1]], l = Math.hypot(...m), o = [p[0] + m[0] / l * r / Math.sin(half), p[1] + m[1] / l * r / Math.sin(half)];
    const A = d.map((q) => Math.atan2(p[1] + q[1] * t - o[1], p[0] + q[0] * t - o[0])); let turn = A[1] - A[0]; while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI;
    for (let k = 0; k <= n; k++) { const f = A[0] + turn * k / n; out.push([o[0] + r * Math.cos(f), o[1] + r * Math.sin(f)]); }
  });
  return out;
}
/** The left half of a loop from its right one: points with x > 0 in order; the mirror image closes it. */
export const both = (points) => [...points, ...points.slice().reverse().map(([x, u, r]) => [-x, u, r])];

/** base(u) → { P, T, N }: the line. names: the bags to make. */
export function works(base, names) {
  const B = Object.fromEntries(names.map((n) => [n, bag()]));
  const at = (x, u, h) => { const q = base(u); return [x, q.P[0] + q.N[0] * h, q.P[1] + q.N[1] * h]; };
  const dir = (u, x, t, n) => { const q = base(u); return [x, q.T[0] * t + q.N[0] * n, q.T[1] * t + q.N[1] * n]; };
  const fine = (loop, step) => loop.flatMap((p, i) => { const q = loop[(i + 1) % loop.length], n = Math.max(1, Math.ceil(Math.abs(q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  /** Outward normals of a loop's stretches, and at its corners where these are soft. */
  const outs = (loop, way) => {
    const n = loop.length, seg = loop.map((p, i) => { const q = loop[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [way * (q[1] - p[1]) / l, -way * (q[0] - p[0]) / l]; });
    const corner = seg.map((s, i) => { const r = seg[(i + n - 1) % n], c = s[0] * r[0] + s[1] * r[1], m = [s[0] + r[0], s[1] + r[1]], l = Math.hypot(...m) || 1; return { soft: c > 0.8, m: [m[0] / l, m[1] / l], miter: Math.min(2, 1 / Math.max(0.3, Math.sqrt((1 + c) / 2))) }; });
    return { seg, corner };
  };
  const W = {
    B, at, dir,
    /**
     * A plate: outline and holes as loops of [x, u], its faces at heights top(u, x) and low(u, x), the edges broken by e, the upper one rounded off in `round` steps. skins: the bags of its two faces and its rim;
     * cuts: letters sunk into the face `cutIn`, their floors in the bag `floor`.
     */
    slab({ outline, holes = [], top, low, e = 0.12, skins: [upper, lower, rim], cuts = [], cutIn = 'low', floor = null, deep = 0.06, step = 0.8, grey = 1, round = 1 }) {
      const hi = fn(top), lo = fn(low), loops = [outline, ...holes].map((l) => fine(l, step)), inner = [];
      // the faces are cut into triangles from the bare outline: from the rim's many points they would be thousands of slivers
      const faces = [outline, ...holes].map((l, k) => { const { corner } = outs(l, Math.sign(areaOf(l)) * (k ? -1 : 1)); return l.map((p, i) => [p[0] - corner[i].m[0] * corner[i].miter * e, p[1] - corner[i].m[1] * corner[i].miter * e]); });
      loops.forEach((l, k) => {
        const way = Math.sign(areaOf(l)) * (k ? -1 : 1), { seg, corner } = outs(l, way), n = l.length;
        inner.push(l.map((p, i) => [p[0] - corner[i].m[0] * corner[i].miter * e, p[1] - corner[i].m[1] * corner[i].miter * e]));
        // from the upper face down: rows of [inset, height, how far the normal leans out, up]
        const arc = Array.from({ length: round + 1 }, (_, a) => { const f = a / round * Math.PI / 2; return [round > 1 ? 1 - Math.sin(f) : 1 - a, (u, x) => hi(u, x) - e * (round > 1 ? 1 - Math.cos(f) : a), Math.sin(f), Math.cos(f)]; }), half = Math.SQRT1_2;
        const rows = [...arc.slice(1).map((b, a) => (round > 1 ? [arc[a], b] : [[...arc[a].slice(0, 2), half, half], [...b.slice(0, 2), half, half]])), [[0, (u, x) => hi(u, x) - e, 1, 0], [0, (u, x) => lo(u, x) + e, 1, 0]], [[0, (u, x) => lo(u, x) + e, half, -half], [1, lo, half, -half]]];
        for (const [P, Q] of rows) for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, V = (a, [d, h, out, up]) => { const c = corner[a], m = c.soft ? c.m : seg[i], p = [l[a][0] + (inner[k][a][0] - l[a][0]) * d, l[a][1] + (inner[k][a][1] - l[a][1]) * d], z = h(l[a][1], l[a][0]); return B[rim].v(at(p[0], p[1], z), dir(p[1], m[0] * out, m[1] * out, up), grey, [p[1], z]); };
          B[rim].quad(V(i, P), V(j, P), V(j, Q), V(i, Q));
        }
      });
      const slope = (h, u, x) => (h(u + 0.05, x) - h(u - 0.05, x)) / 0.1, uv = (x, u) => [u, x];
      for (const [name, h, s] of [[upper, hi, 1], [lower, lo, -1]]) if (name) engrave(B[name], B[floor || name], faces[0], (cutIn === 'top') === (s > 0) ? cuts : [], { point: (x, u, d) => at(x, u, h(u, x) - s * d), normal: (x, u) => dir(u, 0, -s * slope(h, u, x), s), deep, step, holes: faces.slice(1), uv });
      return W;
    },
    /** An upright plate beside the strap, from x0 out to x1 (or their mirror image): its outline and holes as loops of [u, h]. */
    cheek({ outline, holes = [], x0, x1, e = 0.12, skins: [outer, inside, rim], grey = 1 }) {
      const side = Math.sign(x1), loops = [outline, ...holes].map((l) => l.map((p) => [...p])), inner = [];
      loops.forEach((l, k) => {
        const way = Math.sign(areaOf(l)) * (k ? -1 : 1), { seg, corner } = outs(l, way), n = l.length;
        inner.push(l.map((p, i) => [p[0] - corner[i].m[0] * corner[i].miter * e, p[1] - corner[i].m[1] * corner[i].miter * e]));
        for (const [a, da, b, db, out] of [[x1, 1, x1 - side * e, 0, side], [x1 - side * e, 0, x0 + side * e, 0, 0], [x0 + side * e, 0, x0, 1, -side]]) for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, V = (q, x, d) => { const c = corner[q], m = c.soft ? c.m : seg[i], p = d ? inner[k][q] : l[q]; return B[rim].v(at(x, p[0], p[1]), dir(p[0], out, m[0], m[1]), grey, [p[0], x]); };
          B[rim].quad(V(i, a, da), V(j, a, da), V(j, b, db), V(i, b, db));
        }
      });
      for (const [name, x, s] of [[outer, x1, side], [inside, x0, -side]]) if (name) B[name].face(inner[0], (u, h) => at(x, u, h), [s, 0, 0], { holes: inner.slice(1), grey, uv: (u, h) => [u, h] });
      return W;
    },
    /** A rod across the strap at (u, h): stations [x, radius], each run of them smooth. */
    rod(name, u, h, runs, { n = 20, grey = 1 } = {}) {
      const q = base(u), c = at(0, u, h);
      for (const run of runs) B[name].sheet(run.map(([x, r], i) => {
        const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], dx = b[0] - a[0], dr = b[1] - a[1], s = Math.sign(dx) || Math.sign(a[1] - b[1]) * Math.sign(x) || 1;
        return Array.from({ length: n + 1 }, (_, k) => { const f = 2 * Math.PI * k / n, y = Math.cos(f), z = Math.sin(f), out = [q.T[0] * y + q.N[0] * z, q.T[1] * y + q.N[1] * z]; return B[name].v([x, c[1] + out[0] * r, c[2] + out[1] * r], [-dr * s, out[0] * Math.abs(dx) + 1e-6 * out[0], out[1] * Math.abs(dx) + 1e-6 * out[1]], grey, [x, f * Math.max(r, 0.4)]); });
      }));
      return W;
    },
    /** A strip `half` wide to each side of x and `thick` through, bent along a path of [u, h]. */
    ribbon(name, path, { x = 0, half, thick, e = 0.1, grey = 1 }) {
      const t = thick / 2, sec = [[half - e, t, 0, 1], [half, t - e, 1, 0], [half, e - t, 1, 0], [half - e, -t, 0, -1], [e - half, -t, 0, -1], [-half, e - t, -1, 0], [-half, t - e, -1, 0], [e - half, t, 0, 1]], soft = Math.SQRT1_2;
      const pts = path.map(([u, h]) => at(0, u, h)), T = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[1] - a[1], b[2] - a[2]); return [(b[1] - a[1]) / l, (b[2] - a[2]) / l]; });
      const n0 = base(path[0][0]).N, d0 = T[0], up = -d0[1] * n0[0] + d0[0] * n0[1] < 0 ? -1 : 1, N = T.map((q) => [-q[1] * up, q[0] * up]), put = (i, [a, b]) => [x + a, pts[i][1] + N[i][0] * b, pts[i][2] + N[i][1] * b];
      sec.forEach((p, k) => { const q = sec[(k + 1) % 8], edge = k % 2 === 0, m = edge ? [(p[2] + q[2]) * soft, (p[3] + q[3]) * soft] : [q[2], q[3]]; if (!edge) { m[0] = p[2]; m[1] = p[3]; }
        B[name].sheet(pts.map((_, i) => [p, q].map((c) => B[name].v(put(i, c), [m[0], N[i][0] * m[1], N[i][1] * m[1]], grey, [i * 0.3, c[0]])))); });
      for (const [i, s] of [[0, -1], [pts.length - 1, 1]]) B[name].face(sec.map((c) => [c[0], c[1]]), (a, b) => put(i, [a, b]), [0, s * T[i][0], s * T[i][1]], { grey });
      return W;
    },
    /** The frame of a knob standing on a cheek at (u, h), facing out along x: for solid.js's knob(). */
    knobAt(x, u, h) { const q = base(u), s = Math.sign(x), o = at(x, u, h); return { p: (a, b, k) => [o[0] + s * k, o[1] + a * q.T[0] + b * q.N[0], o[2] + a * q.T[1] + b * q.N[1]], d: (a, b, k) => [s * k, a * q.T[0] + b * q.N[0], a * q.T[1] + b * q.N[1]] }; },
    /** Meshes of the bags: materials by name. */
    meshes(prefix, materials) {
      return Object.entries(B).filter(([, b]) => b.count).map(([name, b]) => { const o = new THREE.Mesh(b.geometry(), materials[name]); o.name = `${prefix} ${name}`; o.castShadow = o.receiveShadow = true; return o; });
    },
  };
  return W;
}

/** Stations of a rod's domed end from radius r at x to its point, `long` further on. */
export const dome = (x, r, long, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 * i / n; return [x + long * Math.sin(a), Math.max(0.001, r * Math.cos(a))]; });

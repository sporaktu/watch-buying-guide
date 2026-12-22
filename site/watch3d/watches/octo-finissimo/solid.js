// Faces: the surface builder every steel part of this watch is made with. The Octo is flat faces meeting in sharp lines, so
// a face is given its corners and its true normal and nothing is smoothed over an edge; edge() then lays a hair-thin
// polished line on an edge, as the polisher leaves one, for the light to run along.
// No canvas, no materials: it runs in node (the loop check builds the bracelet there).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * Triangles gathered for one material. `put` places them: { p(point), n(normal) }, the identity until place() is called.
 * Every vertex carries position, normal, uv (mm / BRUSH_TILE, U along the grain) and a grey in its colour (1 = open).
 */
export class Faces {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.put = null; }
  /** Later vertices are sent through p(point) and n(normal); place(null) ends it. Mirroring is allowed: winding follows the normals. */
  place(put) { this.put = put; return this; }
  vert(p, n, uv = [0, 0], g = 1) {
    n = unit(n);
    if (this.put) { p = this.put.p(p); n = unit(this.put.n(n)); }
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.U.push(uv[0] / BRUSH_TILE, uv[1] / BRUSH_TILE); this.C.push(g, g, g);
    return this.P.length / 3 - 1;
  }
  tri(a, b, c) {
    const { P, N } = this, at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], pa = at(P, a);
    const m = cross(sub(at(P, b), pa), sub(at(P, c), pa));
    if (Math.hypot(...m) < 1e-10) return;
    const s = dot(m, at(N, a)) + dot(m, at(N, b)) + dot(m, at(N, c));
    if (s >= 0) this.I.push(a, b, c); else this.I.push(a, c, b);
  }
  /**
   * A flat face: `loop` its corners in 3D in order round the outline, n its outward normal, `grain` the direction the
   * brushing runs (any vector not along n). holes: more loops. g: grey, a number or g(point).
   */
  face(loop, n, grain = [0, 1, 0], { holes = [], g = 1 } = {}) {
    n = unit(n);
    const u = unit(add(grain, n, -dot(grain, n))), v = cross(n, u), flat = l => l.map(p => new THREE.Vector2(dot(p, u), dot(p, v)));
    const id = [loop, ...holes].flat().map(p => this.vert(p, n, [dot(p, u), dot(p, v)], typeof g === 'function' ? g(p) : g));
    for (const t of THREE.ShapeUtils.triangulateShape(flat(loop), holes.map(flat))) this.tri(id[t[0]], id[t[1]], id[t[2]]);
    return this;
  }
  /**
   * A four-cornered mirror facet, barely crowned as a hand-polished one is: flat in shape, but its normals lean outwards by
   * `roll` degrees towards the edges, so a reflection slides across it instead of switching on and off.
   */
  soft([a, b, c, d], n, roll = 2, N = 8) {
    n = unit(n);
    const at = (u, v) => mix3(mix3(a, b, u), mix3(d, c, u), v), t = Math.tan(roll * Math.PI / 180), eu = unit(sub(at(1, 0.5), at(0, 0.5))), ev = unit(sub(at(0.5, 1), at(0.5, 0)));
    return this.grid(Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => {
      const u = i / N, v = j / N, q = (x) => t * (0.6 * x + 0.4 * x * x * x);
      return { p: at(u, v), n: add(add(n, eu, q(2 * u - 1)), ev, q(2 * v - 1)), uv: [u, v] };
    })));
  }
  /** A curved face: rows of { p, n, uv?, g? }; neighbours share their vertices, so it is smooth all over. */
  grid(rows) {
    const id = rows.map(r => r.map(q => this.vert(q.p, q.n, q.uv, q.g)));
    for (let i = 0; i + 1 < id.length; i++) for (let j = 0; j + 1 < id[i].length; j++) {
      this.tri(id[i][j], id[i + 1][j], id[i + 1][j + 1]); this.tri(id[i][j], id[i + 1][j + 1], id[i][j + 1]);
    }
    return this;
  }
  /**
   * Turned about the axis `axis` ('z' or 'x', the axis line through `at`): rows of [r, h, nr, nh, grey?], h along the axis.
   * `radial` runs the grain outwards instead of round. a0, len: a part of a turn. mod(r, h, a) -> [r, h] may reshape it.
   */
  turned(rows, segs = 128, { axis = 'z', at = [0, 0, 0], radial = false, a0 = 0, len = 2 * Math.PI, mod = null } = {}) {
    const R = Math.max(...rows.map(r => r[0])), out = [];
    let s = 0;
    rows.forEach((r, i) => {
      if (i) s += Math.hypot(r[0] - rows[i - 1][0], r[1] - rows[i - 1][1]);
      out.push(Array.from({ length: segs + 1 }, (_, j) => {
        const a = a0 + len * j / segs, c = Math.cos(a), k = Math.sin(a), [rr, h] = mod ? mod(r[0], r[1], a) : r;
        const p = axis === 'z' ? [rr * c, rr * k, h] : [h, rr * c, rr * k], n = axis === 'z' ? [r[2] * c, r[2] * k, r[3]] : [r[3], r[2] * c, r[2] * k];
        const round = (a - a0) * R;
        return { p: add(p, at), n, uv: radial ? [s, round] : [round, s], g: r[4] ?? 1 };
      }));
    });
    return this.grid(out);
  }
  /**
   * A flat ring-shaped face at height z facing up (or down) whose grain runs round the axis, as a turned finish does:
   * from radius `inner` out to the outline `loop` ([x, y] points; every ray from the axis meets it once), less round
   * holes [{ x, y, r }], which are cut to their true edge.
   */
  plate(z, down, inner, loop, holes = [], step = 0.5) {
    const T = 2 * Math.PI, ang = (x, y) => (Math.atan2(y, x) + T) % T, cuts = new Set([0, T]);
    const reach = (a) => {
      const c = Math.cos(a), k = Math.sin(a); let r = Infinity;
      loop.forEach(([x, y], i) => {
        const [u, v] = loop[(i + 1) % loop.length], dx = u - x, dy = v - y, m = c * dy - k * dx;
        if (Math.abs(m) < 1e-12) return;
        const t = (x * dy - y * dx) / m, q = Math.abs(dx) > Math.abs(dy) ? (t * c - x) / dx : (t * k - y) / dy;
        if (t > 0 && q > -1e-9 && q < 1 + 1e-9) r = Math.min(r, t);
      });
      return r;
    };
    for (const [x, y] of loop) { const a = ang(x, y); cuts.add(a); }
    const hs = holes.map(h => { const d = Math.hypot(h.x, h.y), a = ang(h.x, h.y), w = Math.asin(h.r / d); for (const e of [a - w, a, a + w]) cuts.add((e + T) % T); return { d, a, w, r: h.r }; });
    const at = [...cuts].sort((a, b) => a - b), eps = 1e-7;
    for (let i = 0; i + 1 < at.length; i++) {
      const a0 = at[i] + eps, a1 = at[i + 1] - eps; if (a1 - a0 < 1e-6) continue;
      const off = (a, h) => { let q = a - h.a; if (q > Math.PI) q -= T; if (q < -Math.PI) q += T; return q; };
      const h = hs.find(o => Math.abs(off((a0 + a1) / 2, o)) < o.w), n = Math.max(1, Math.ceil((a1 - a0) * 360 / T / step), h ? 14 : 0);
      const band = (lo, hi) => this.grid(Array.from({ length: n + 1 }, (_, j) => {
        const t = h ? 0.5 - 0.5 * Math.cos(Math.PI * j / n) : j / n, a = a0 + (a1 - a0) * t, r0 = lo(a), r1 = hi(a), c = Math.cos(a), k = Math.sin(a);
        return [r0, r1].map(r => ({ p: [r * c, r * k, z], n: [0, 0, down ? -1 : 1], uv: [a * 20, r] }));
      }));
      if (!h) { band(() => inner, reach); continue; }
      const half = (a) => Math.sqrt(Math.max(0, h.r * h.r - (h.d * Math.sin(off(a, h))) ** 2)), mid = (a) => h.d * Math.cos(off(a, h));
      band(() => inner, a => mid(a) - half(a)); band(a => mid(a) + half(a), reach);
    }
    return this;
  }
  /** The polished hairline along a sharp edge from a to b between faces with normals na and nb: w wide on each face. */
  edge(a, b, na, nb, w = 0.05) {
    na = unit(na); nb = unit(nb);
    const t = unit(sub(b, a)), out = unit(add(na, nb));
    let ta = cross(t, na), tb = cross(t, nb);                       // in each face, square to the edge, pointing into the face
    if (dot(ta, nb) > 0) ta = ta.map(x => -x);
    if (dot(tb, na) > 0) tb = tb.map(x => -x);
    const lift = w * Math.max(0.12, dot(out, ta) * -1) + 0.004, row = (p) => [
      { p: add(add(p, ta, w), out, 0.003), n: na }, { p: add(add(add(p, ta, w * 0.5), tb, w * 0.5), out, lift), n: out }, { p: add(add(p, tb, w), out, 0.003), n: nb }];
    return this.grid([row(a), row(b)]);
  }
  /** The same along a run of points; na and nb are normals, or functions of the point's number. */
  edges(pts, na, nb, w = 0.05, closed = false) {
    const f = (q, i) => (typeof q === 'function' ? q(i) : q), n = pts.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) this.edge(pts[i], pts[(i + 1) % n], f(na, i), f(nb, i), w);
    return this;
  }
  get empty() { return !this.I.length; }
  geometry() {
    const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    set('position', this.P, 3); set('normal', this.N, 3); set('uv', this.U, 2); set('color', this.C, 3);
    g.setIndex(this.I);
    return g;
  }
  mesh(mat, name, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }
}

/** The four (or two) mirrored copies of a corner: placements for Faces.place. The watch is the same at every corner. */
export const mirror = (sx, sy) => ({ p: ([x, y, z]) => [sx * x, sy * y, z], n: ([x, y, z]) => [sx * x, sy * y, z] });
export const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
/** Points on a circle, anticlockwise. */
export const circle = (r, n, z = 0, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; });

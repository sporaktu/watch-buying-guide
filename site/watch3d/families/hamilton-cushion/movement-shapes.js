// The shapes the H-42 is made of: triangles gathered for one material (Heap), flat parts with true walls (slab), turned parts (turned),
// slotted screws (screw) and toothed wheels (gear). All in the movement's own axes: x right and y up as the back shows it, z = h toward the glass.
import * as THREE from '../../vendor/three.module.js';
import { TAU, polyArea } from '../../kit/geo.js';

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const ring = (at, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos(a0 + TAU * i / n), at[1] + r * Math.sin(a0 + TAU * i / n)]);
export const inside = (p, loop) => { let k = false; for (let i = 0, n = loop.length; i < n; i++) { const a = loop[i], b = loop[(i + 1) % n]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };

/** Triangles of one material. milled: what comes next is smooth, and takes no blasted grain. tint: how light the next ones are (it multiplies the metal); at: the middle their circular grain runs round. */
export class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.u = []; this.tint = 1; this.at = [0, 0]; this.milled = false; }
  tri(a, b, c, na, nb, nc, ta = this.tint, tb = ta, tc = ta) {       // turned so that it faces the way its normals do
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-16) return;
    const ok = x * (na[0] + nb[0] + nc[0]) + y * (na[1] + nb[1] + nc[1]) + z * (na[2] + nb[2] + nc[2]) > 0;
    for (const [q, k, t] of ok ? [[a, na, ta], [b, nb, tb], [c, nc, tc]] : [[a, na, ta], [c, nc, tc], [b, nb, tb]]) {
      this.p.push(q[0], q[1], q[2]); this.n.push(k[0], k[1], k[2]); this.m.push(this.at[0], this.at[1]); this.u.push(this.milled ? 0 : 1);
      if (Array.isArray(t)) this.c.push(t[0], t[1], t[2]); else this.c.push(t, t, t);
    }
  }
  quad(a, b, c, d, na, nb, nc, nd, ta = this.tint, tb = ta, tc = ta, td = ta) { this.tri(a, b, c, na, nb, nc, ta, tb, tc); this.tri(a, c, d, na, nc, nd, ta, tc, td); }
  /** A face with holes; z and up may be functions of the place. */
  flat(loop, holes, z, up = [0, 0, 1]) {
    const all = [loop, ...holes].flat(), v = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), h = typeof z === 'function' ? z : () => z, u = typeof up === 'function' ? up : () => up;
    for (const t of THREE.ShapeUtils.triangulateShape(v(loop), holes.map(v))) { const [a, b, c] = t.map((i) => all[i]); this.tri([...a, h(a[0], a[1])], [...b, h(b[0], b[1])], [...c, h(c[0], c[1])], u(a[0], a[1]), u(b[0], b[1]), u(c[0], c[1])); }
  }
  get count() { return this.p.length / 9; }
  mesh(name, material) {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { uv[i * 2] = this.u[i] * this.p[i * 3]; uv[i * 2 + 1] = this.u[i] * this.p[i * 3 + 1]; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (material.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (material.defines && 'FIN_OWN_CENTRE' in material.defines) g.setAttribute('finCentre', new THREE.Float32BufferAttribute(this.m, 2));
    const o = new THREE.Mesh(g, material); o.name = name; return o;
  }
}

/** Which way an edge faces at each end of each piece of a loop: smooth round curves, its own at a corner. out: +1 material inside the loop. */
function facing(loop) {
  const n = loop.length, s = polyArea(loop) > 0 ? 1 : -1, e = loop.map((p, i) => { const q = loop[(i + 1) % n], l = far(p, q) || 1; return [s * (q[1] - p[1]) / l, s * (p[0] - q[0]) / l]; });
  const mix = (a, b) => { if (a[0] * b[0] + a[1] * b[1] < 0.72) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  return e.map((a, i) => [mix(a, e[(i + n - 1) % n]), mix(a, e[(i + 1) % n])]);
}

/**
 * A flat part: its face at z (a number or a function of the place) with holes, a broken edge `ease` wide round it and straight walls down to `foot`.
 *   top, edge, wall   the heaps its face, its broken edge and its walls go to (wall may be the edge's)
 *   holes             [{ loop, foot, ease, wall }]: foot how deep its walls go (null: no walls), ease its own broken edge
 *   skip(x, y)        true where the outline is not an edge of the part (another face goes on there)
 *   dark              how dark the walls are at their foot
 */
export function slab({ top, edge, wall = edge }, loop, { holes = [], z, foot, ease = 0.03, skip = null, dark = 0.55, up } = {}) {
  const h = typeof z === 'function' ? z : () => z, low = typeof foot === 'function' ? foot : () => foot;
  const cut = (line, e, f, isHole, w = wall) => {
    const n = line.length, no = facing(line), sgn = isHole ? -1 : 1, off = line.map((p, i) => { const q = line[(i + 1) % n]; return !!(skip && !isHole && skip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)); });
    const inner = line.map((p, i) => {
      const before = (i + n - 1) % n; if (!e || off[i] || off[before]) return p;
      const a = no[before][1], b = no[i][0], x = a[0] + b[0], y = a[1] + b[1], l2 = x * x + y * y, k = 2 * e * sgn / Math.max(0.6, l2); return [p[0] - x * k, p[1] - y * k];
    });
    for (let i = 0; i < n; i++) {
      if (off[i]) continue; const j = (i + 1) % n, a = line[i], b = line[j], [u, v] = no[i], A = [sgn * u[0], sgn * u[1]], B = [sgn * v[0], sgn * v[1]], za = h(a[0], a[1]), zb = h(b[0], b[1]), fa = f(a[0], a[1]), fb = f(b[0], b[1]);
      if (e) { const lean = (m, s, c) => [m[0] * c, m[1] * c, s]; edge.quad([...a, za - e], [...b, zb - e], [...inner[j], zb], [...inner[i], za], lean(A, 0.42, 0.91), lean(B, 0.42, 0.91), lean(B, 0.91, 0.42), lean(A, 0.91, 0.42)); }
      w.milled = true; if (fa < za - e) w.quad([...a, fa], [...b, fb], [...b, zb - e], [...a, za - e], [...A, 0], [...B, 0], [...B, 0], [...A, 0], dark * w.tint, dark * w.tint, w.tint, w.tint); w.milled = false;
    }
    return inner;
  };
  const face = cut(loop, ease, low, false), open = holes.map((o) => (o.foot == null ? o.loop : cut(o.loop, o.ease || 0, typeof o.foot === 'function' ? o.foot : () => o.foot, true, o.wall || wall)));
  top.flat(face, open, z, up);
}

/** A turned part about `at`: runs of [r, z] from the middle outward and down (a hole's wall: from its foot up). A new run starts a crease.
 *  tint: for each run a number or [at its start, at its end]. lift(x, y): what a point's height is raised by. */
export function turned(heap, at, runs, { segs = 36, tint = [], lift = null, a0 = 0, a1 = TAU } = {}) {
  const was = heap.at; heap.at = at;
  runs.forEach((run, k) => {
    const n = run.length, e = []; for (let i = 0; i + 1 < n; i++) { const dr = run[i + 1][0] - run[i][0], dz = run[i + 1][1] - run[i][1], l = Math.hypot(dr, dz) || 1; e.push([-dz / l, dr / l]); }
    const no = run.map((_, i) => { const a = e[Math.max(0, i - 1)], b = e[Math.min(n - 2, i)], l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; });
    const t = tint[k] ?? 1, of = (i) => (Array.isArray(t) ? t[0] + (t[1] - t[0]) * i / (n - 1) : t) * heap.tint;
    for (let s = 0; s < segs; s++) {
      const q = [a0 + (a1 - a0) * s / segs, a0 + (a1 - a0) * (s + 1) / segs].map((a) => [Math.cos(a), Math.sin(a)]);
      const p = (i, c) => { const x = at[0] + run[i][0] * c[0], y = at[1] + run[i][0] * c[1]; return [x, y, run[i][1] + (lift ? lift(x, y, run[i][0]) : 0)]; }, m = (i, c) => [no[i][0] * c[0], no[i][0] * c[1], no[i][1]];
      for (let i = 0; i + 1 < n; i++) { const a = of(i), b = of(i + 1); heap.quad(p(i, q[0]), p(i + 1, q[0]), p(i + 1, q[1]), p(i, q[1]), m(i, q[0]), m(i + 1, q[0]), m(i + 1, q[1]), m(i, q[1]), a, b, b, a); }
    }
  });
  heap.at = was;
}

/** A screw head seen from above: two half moons with turned rings (top), a polished chamfer, the slot and its dark floor (edge). deg: the slot. */
export function screw(top, edge, at, r, z, deg, { slot = 0.155, chamfer = 0.07, deep = 0.26, foot = 0.3, segs = 20 } = {}) {
  const s = r * slot, a = deg * Math.PI / 180, c = Math.cos(a), q = Math.sin(a), was = top.at; top.at = at;
  const put = (p) => [at[0] + p[0] * c - p[1] * q, at[1] + p[0] * q + p[1] * c];
  for (const k of [1, -1]) {
    const moon = (rr, e) => { const t0 = Math.asin((s + e) / rr); return Array.from({ length: segs + 1 }, (_, i) => { const t = t0 + (Math.PI - 2 * t0) * i / segs; return put([k * rr * Math.cos(t), k * rr * Math.sin(t)]); }); };
    const o = moon(r, 0), m = moon(r - chamfer, 0.02), no = (p, c0, s0) => { const x = (p[0] - at[0]) / r, y = (p[1] - at[1]) / r, l = Math.hypot(x, y); return [x / l * c0, y / l * c0, s0]; };
    top.flat(m, [], z);
    for (let i = 0; i < segs; i++) {
      edge.quad([...o[i], z - chamfer], [...o[i + 1], z - chamfer], [...m[i + 1], z], [...m[i], z], no(o[i], 0.84, 0.54), no(o[i + 1], 0.84, 0.54), no(m[i + 1], 0.5, 0.866), no(m[i], 0.5, 0.866));
      edge.quad([...o[i], z - foot], [...o[i + 1], z - foot], [...o[i + 1], z - chamfer], [...o[i], z - chamfer], no(o[i], 1, 0), no(o[i + 1], 1, 0), no(o[i + 1], 1, 0), no(o[i], 1, 0), 0.4, 0.4, 0.9, 0.9);
    }
    const side = [-k * -q, -k * c, 0], e = put([k * r, k * s]), f = put([-k * r, k * s]), lean = [side[0] * 0.7, side[1] * 0.7, 0.714];       // the wall of the slot, and the hairline broken along it
    edge.quad([...e, z - deep], [...f, z - deep], [...f, z - 0.02], [...e, z - 0.02], side, side, side, side, 0.3, 0.3, 0.85, 0.85);
    edge.quad([...o[0], z - 0.02], [...o[segs], z - 0.02], [...m[segs], z], [...m[0], z], lean, lean, lean, lean);
  }
  const f = [[-r, -s], [r, -s], [r, s], [-r, s]].map((p) => [...put(p), z - deep]), u = (k) => [k * c, k * q, 0.94]; edge.quad(f[0], f[1], f[2], f[3], u(-0.34), u(0.34), u(0.34), u(-0.34), 0.62);      // its floor is milled a little hollow, so it is never one flat black
  top.at = was;
}

const ROUNDED = [[-0.5, 0], [-0.31, 0.03], [-0.26, 0.3], [-0.235, 0.58], [-0.16, 0.84], [-0.06, 0.98], [0.06, 0.98], [0.16, 0.84], [0.235, 0.58], [0.26, 0.3], [0.31, 0.03]];
const POINTED = [[-0.5, 0], [-0.3, 0.08], [-0.21, 0.5], [-0.12, 0.86], [0, 1], [0.12, 0.86], [0.21, 0.5], [0.3, 0.08]];
const FAT = [[-0.5, 0], [-0.42, 0.05], [-0.345, 0.25], [-0.295, 0.55], [-0.22, 0.84], [-0.09, 0.98], [0.09, 0.98], [0.22, 0.84], [0.295, 0.55], [0.345, 0.25], [0.42, 0.05]];
const FORMS = { rounded: ROUNDED, pointed: POINTED, fat: FAT };
/** A toothed outline about `at`, a tooth's tip at `turn` degrees. */
export function gear(at, tip, root, teeth, { turn = 0, form = 'rounded' } = {}) {
  const out = []; for (let i = 0; i < teeth; i++) for (const [t, h] of FORMS[form]) { const a = (i + t) / teeth * TAU + turn * Math.PI / 180, r = root + (tip - root) * h; out.push([at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]); }
  return out;
}
/** The club teeth of an escape wheel. */
export function clubs(r, root, teeth, turn = 0) {
  const out = []; for (let i = 0; i < teeth; i++) for (const [t, h] of [[0, 0], [0.5, 0.02], [0.68, 0.3], [0.78, 0.88], [0.84, 1], [0.98, 0.9], [0.95, 0.72], [0.9, 0.3]]) { const a = (i + t) / teeth * TAU + turn, q = root + (r - root) * h; out.push([q * Math.cos(a), q * Math.sin(a)]); }
  return out;
}
/** The openings of a wheel between r0 and r1: n arms, each `w` wide at the hub and `w1` at the rim, the first at `turn` degrees; corners softened. */
export function openings(r0, r1, n, w, turn = 0, w1 = w) {
  const out = [], K = 12;
  for (let i = 0; i < n; i++) {
    const a0 = turn * Math.PI / 180 + TAU * i / n, a1 = a0 + TAU / n, l = [], at = (r, a) => [r * Math.cos(a), r * Math.sin(a)], half = (r, ww) => Math.asin(Math.min(0.95, ww / 2 / r)), soft = Math.min(0.2, (r1 - r0) * 0.2);
    const d1 = half(r1, w1 + soft * 1.6), d0 = half(r0, w + soft);
    l.push(at(r1 - soft, a0 + half(r1 - soft, w1)), at(r1 - soft * 0.3, a0 + half(r1, w1 + soft * 0.45)));
    for (let k = 0; k <= K; k++) l.push(at(r1, a0 + d1 + (a1 - a0 - 2 * d1) * k / K));
    l.push(at(r1 - soft * 0.3, a1 - half(r1, w1 + soft * 0.45)), at(r1 - soft, a1 - half(r1 - soft, w1)));
    for (let k = 4; k >= 1; k--) { const t = k / 5, r = r0 + soft * 0.6 + (r1 - soft - r0 - soft * 0.6) * t; l.push(at(r, a1 - half(r, w + (w1 - w) * t * t * t))); }
    if (a1 - a0 > 2 * d0) for (let k = 0; k <= 5; k++) l.push(at(r0, a1 - d0 - (a1 - a0 - 2 * d0) * k / 5)); else l.push(at(r0 * 1.15, (a0 + a1) / 2));
    for (let k = 1; k <= 4; k++) { const t = k / 5, r = r0 + soft * 0.6 + (r1 - soft - r0 - soft * 0.6) * t; l.push(at(r, a0 + half(r, w + (w1 - w) * t * t * t))); }
    out.push(l);
  }
  return out;
}

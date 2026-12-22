// The steel bracelet of the SeaQ: three rows, every link bowed along the band with full round ends, draped on the chain
// that band.js solves. Outer links are brushed, centre links polished on top and satin toward the wrist. The end links
// are here too; the clasp and the two arms that take the last pins are in clasp.js, which borrows the shape helpers.
//
// Lengths are mm. A link is drawn in its own frame: y along the band from its pin, z away from the wrist, x across.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, roundPoly, polyArea, rng } from '../../kit/geo.js';
import { normals2, occl, placed, polyGap } from '../../kit/link.js';
import { BAND, solveBand, widthsAt, outerStart, outerBow, centreBow, crown } from './band.js';
import { D, lugTop, underLugTop } from './dims.js';

export const BRACELET = BAND;

// ---------------------------------------------------------------- shape helpers, shared with clasp.js

/** Loose triangles of one finish. T places a point and its normal: T(p, n) -> [P, N]. */
export class Soup {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; }
  get triangles() { return this.p.length / 9; }
  /** Corners a, b, c are { p, n, t, g }: place, normal, texture place, grey. The winding is taken from the normals. */
  tri(T, a, b, c) {
    const A = T(a.p, a.n), B = T(b.p, b.n), C = T(c.p, c.n);
    const u = [B[0][0] - A[0][0], B[0][1] - A[0][1], B[0][2] - A[0][2]], v = [C[0][0] - A[0][0], C[0][1] - A[0][1], C[0][2] - A[0][2]];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (f[0] * f[0] + f[1] * f[1] + f[2] * f[2] < 1e-16) return;
    let s = 0;
    for (let k = 0; k < 3; k++) s += f[k] * (A[1][k] + B[1][k] + C[1][k]);
    for (const [X, x] of s >= 0 ? [[A, a], [B, b], [C, c]] : [[A, a], [C, c], [B, b]]) {
      this.p.push(...X[0]); this.n.push(...X[1]); this.t.push(x.t[0], x.t[1]); this.c.push(x.g, x.g, x.g);
    }
  }
  quad(T, a, b, c, d) { this.tri(T, a, b, c); this.tri(T, a, c, d); }
  geometry(name) {
    if (!this.p.length) throw new Error(`${name}: no surface was made`);
    if (this.p.some(x => !Number.isFinite(x)) || this.n.some(x => !Number.isFinite(x))) throw new Error(`${name}: a point is not a number`);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

const SHARP = Math.cos(32 * Math.PI / 180);
/** Edge normals of a closed outline (anticlockwise, outward): smooth round a curve, each face its own at a corner. */
function rim(poly) {
  if (polyArea(poly) < 0) throw new Error('an outline runs clockwise, which would turn its part inside out');
  const n = poly.length, face = poly.map((p, i) => {
    const q = poly[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-9;
    return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
  });
  const soft = normals2(poly);
  return poly.map((p, i) => {
    const a = face[(i + n - 1) % n], b = face[i], dot = a[0] * b[0] + a[1] * b[1], k = 1 / Math.max(0.3, 1 + dot);
    const sharp = dot < SHARP;
    return { miter: [(a[0] + b[0]) * k, (a[1] + b[1]) * k], before: sharp ? a : soft[i], after: sharp ? b : soft[i] };
  });
}
const inset = (poly, R, d) => poly.map((p, i) => [p[0] - R[i].miter[0] * d, p[1] - R[i].miter[1] * d]);
export const circle = (cx, cy, r, n = 24, a0 = 0) => Array.from({ length: n }, (_, i) => {
  const a = a0 + i / n * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
/** Extra points on long edges, so that a part bent afterwards follows the bend. */
export const dense = (poly, step) => poly.flatMap((p, i) => {
  const q = poly[(i + 1) % poly.length], k = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step - 1e-6));
  return Array.from({ length: k }, (_, j) => [p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k]);
});
export { roundPoly };

export function triangles(outline, holes) {
  const v = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), all = [outline, ...holes].flat();
  return THREE.ShapeUtils.triangulateShape(v(outline), holes.map(v)).map(t => t.map(i => all[i]));
}
/** What is left of a flat polygon between two values of y. */
function between(poly, lo, hi) {
  for (const [at, s] of [[lo, 1], [hi, -1]]) {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], a = (p[1] - at) * s, b = (q[1] - at) * s;
      if (a >= 0) out.push(p);
      if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, at]); }
    });
    poly = out;
    if (poly.length < 3) return [];
  }
  return poly;
}

/**
 * A face with holes over the x-y plane, at height f(y); up = 1 or -1 is the way it looks. It is cut at the values of y
 * in `cuts`, so it follows f, and any later bend, without cracks. The grain runs along y.
 */
export function sheet(T, soup, outline, holes, f, { up = 1, cuts = [], grey = () => 1, du = 0, dv = 0 } = {}) {
  const at = typeof f === 'number' ? () => f : f, e = 1e-3;
  const point = (p) => {
    const s = (at(p[1] + e) - at(p[1] - e)) / (2 * e), l = Math.hypot(1, s);
    return { p: [p[0], p[1], at(p[1])], n: [0, -s / l * up, up / l], t: [p[1] / BRUSH_TILE + du, p[0] / BRUSH_TILE + dv], g: grey(p[0], p[1]) };
  };
  const ys = [-1e6, ...cuts, 1e6];
  for (const t of triangles(outline, holes)) {
    const y0 = Math.min(...t.map(p => p[1])), y1 = Math.max(...t.map(p => p[1]));
    for (let k = 0; k < ys.length - 1; k++) {
      if (ys[k + 1] <= y0 || ys[k] >= y1) continue;
      const q = between(t, ys[k], ys[k + 1]).map(point);
      for (let i = 1; i < q.length - 1; i++) soup.tri(T, q[0], q[i], q[i + 1]);
    }
  }
}

/**
 * The upright side of an outline, or of a hole in it (hole: true), as steps { d, z, a }: how far in from the outline,
 * at what height, and how far the surface leans from upright (radians; the sign of `up` turns it the right way).
 * only(p, q): whether the side from p to q is wanted.
 */
export function wall(T, soup, loop, steps, { hole = false, up = 1, grey = () => 1, only = () => true } = {}) {
  const R = rim(loop), s = hole ? -1 : 1, n = loop.length;
  let run = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, len = Math.hypot(loop[j][0] - loop[i][0], loop[j][1] - loop[i][1]);
    const point = (k, st, m, w) => {
      const p = loop[k], c = Math.cos(st.a), z = Math.sin(st.a) * up;
      return { p: [p[0] - R[k].miter[0] * st.d * s, p[1] - R[k].miter[1] * st.d * s, st.z], n: [m[0] * s * c, m[1] * s * c, z],
        t: [(run + w) / BRUSH_TILE, st.z / BRUSH_TILE], g: grey(p[0], p[1], st.z) };
    };
    if (only(loop[i], loop[j])) for (const [a, b] of steps) soup.quad(T, point(i, a, R[i].after, 0), point(j, a, R[j].before, len), point(j, b, R[j].before, len), point(i, b, R[i].after, 0));
    run += len;
  }
}

/** Steps for wall(): upright from z0, then an edge of size r that is round (n > 1) or a flat bevel (n = 1), up to z1. */
export function edgeSteps(z0, z1, r = 0, n = 1) {
  const s = Math.sign(z1 - z0), out = [];
  if (Math.abs(z1 - z0) > r) out.push([{ d: 0, z: z0, a: 0 }, { d: 0, z: z1 - s * r, a: 0 }]);
  if (r > 0 && n === 1) out.push([{ d: 0, z: z1 - s * r, a: Math.PI / 4 }, { d: r, z: z1, a: Math.PI / 4 }]);
  if (r > 0 && n > 1) {
    const at = (k) => { const a = Math.PI / 2 * k / n; return { d: r * (1 - Math.cos(a)), z: z1 - s * r * (1 - Math.sin(a)), a }; };
    for (let k = 0; k < n; k++) out.push([at(k), at(k + 1)]);
  }
  return out;
}

/** A plate standing on z0 with its face at z1 (which may lie below z0). `edge` may be another finish than `face`. */
export function plate(T, { face, side = face, edge = side }, outline, holes, z0, z1, { r = 0, n = 1, cuts = [], grey = () => 1, sideGrey = grey, du = 0, dv = 0 } = {}) {
  const up = Math.sign(z1 - z0), R = rim(outline), steps = edgeSteps(z0, z1, r, n), flat = steps.filter(s => s[0].a === 0 && s[1].a === 0);
  if (side && flat.length) wall(T, side, outline, flat, { up, grey: sideGrey });
  if (edge && r > 0) wall(T, edge, outline, steps.filter(s => !flat.includes(s)), { up, grey });
  for (const h of holes) if (side) wall(T, side, h, [[{ d: 0, z: z0, a: 0 }, { d: 0, z: z1, a: 0 }]], { up, hole: true, grey: sideGrey });
  sheet(T, face, r > 0 ? inset(outline, R, r) : outline, holes, z1, { up, cuts, grey, du, dv });
}

/**
 * A side profile [y, z] (anticlockwise seen from +x) drawn across from x0 to x1. prof may be a function of x. The long
 * edges are rounded by r0 and r1. exact[i], where given, is the true normal at point i. skin(i): the finish of the face from point i to the next, or null to leave it open;
 * grey(i): how much light reaches point i; end0, end1: finish of the two side faces, with their greys. The grain is
 * holes1: loops cut out of the face at x1. The grain is measured from point `from`, which must lie at the same place for every x or the brushing shears.
 */
export function bar(T, prof, x0, x1, { r0 = 0, r1 = r0, n = 3, nx = 1, skin, grey = () => 1, end0 = null, end1 = null, grey0 = () => 1, grey1 = grey0, holes1 = [], exact = [], du = 0, dv = 0, from = 0 }) {
  const P = typeof prof === 'function' ? prof : () => prof, cols = [];
  const round = (r, side, k) => { const a = Math.PI / 2 * k / n; return { x: side < 0 ? x0 + r * (1 - Math.sin(a)) : x1 - r * (1 - Math.sin(a)), d: r * (1 - Math.cos(a)), s: side * Math.sin(a), c: Math.cos(a) }; };
  if (r0 > 0) for (let k = n; k > 0; k--) cols.push(round(r0, -1, k));
  for (let k = 0; k <= nx; k++) cols.push({ x: x0 + r0 + (x1 - r1 - x0 - r0) * k / nx, d: 0, s: 0, c: 1 });
  if (r1 > 0) for (let k = 1; k <= n; k++) cols.push(round(r1, 1, k));
  const grid = cols.map(c => {
    const q = P(c.x), R = rim(q), run = [0];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; run.push(run[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); });
    exact.forEach((n, i) => { if (n) R[i] = { ...R[i], before: n, after: n }; });
    return { c, q: inset(q, R, c.d), R, run: run.map(l => l - run[from]) };
  });
  const count = grid[0].q.length;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count, S = skin(i);
    if (!S) continue;
    const point = (G, k, m, at) => ({ p: [G.c.x, G.q[k][0], G.q[k][1]], n: [G.c.s, m[0] * G.c.c, m[1] * G.c.c], t: [G.run[at] / BRUSH_TILE + du, G.c.x / BRUSH_TILE + dv], g: grey(k) });
    for (let k = 0; k < grid.length - 1; k++) {
      const A = grid[k], B = grid[k + 1];
      S.quad(T, point(A, i, A.R[i].after, i), point(B, i, B.R[i].after, i), point(B, j, B.R[j].before, i + 1), point(A, j, A.R[j].before, i + 1));
    }
  }
  for (const [soup, G, s, g, holes] of [[end0, grid[0], -1, grey0, []], [end1, grid[grid.length - 1], 1, grey1, holes1]]) {
    if (!soup) continue;
    for (const t of triangles(G.q, holes)) {
      const [a, b, c] = t.map(p => ({ p: [G.c.x, p[0], p[1]], n: [s, 0, 0], t: [p[0] / BRUSH_TILE + du, p[1] / BRUSH_TILE + dv], g: g(p[0], p[1]) }));
      soup.tri(T, a, b, c);
    }
  }
}
export const box = (y0, y1, z0, z1) => [[y0, z0], [y1, z0], [y1, z1], [y0, z1]];

/** A slotted screw, flush, seen along z: a dark ring line, a collar, and a slightly sunk head cut by its slot. */
export function screw(T, S, x, y, z, up, { r = 1.075, turn = 0, collar = true, slot = 0.17 } = {}) {
  const head = collar ? r * 0.72 : r - 0.05, sunk = z - up * 0.06, deep = z - up * 0.34;
  sheet(T, S.shadow, circle(x, y, r + 0.12, 16), [], deep, { up });
  if (collar) plate(T, { face: S.brushed, side: S.brushed }, circle(x, y, r - 0.055), [circle(x, y, head + 0.045)], deep, z, { sideGrey: () => 0.25 });
  const c = Math.cos(turn), s = Math.sin(turn), a0 = Math.asin(slot / head);
  for (const k of [0, Math.PI]) {
    const half = Array.from({ length: 13 }, (_, i) => { const a = k + a0 + (Math.PI - 2 * a0) * i / 12; return [head * Math.cos(a), head * Math.sin(a)]; });
    // the slot lies along the band before `turn`
    plate(T, { face: S.brushed, side: S.brushed, edge: S.polished }, half.map(([u, w]) => [x - w * c - u * s, y + u * c - w * s]), [], deep, sunk, { r: 0.04, sideGrey: () => 0.3 });
  }
}

/** One mesh per finish; a finish that was not used is left out. */
export function meshes(name, list) {
  return list.filter(([, soup]) => soup.p.length).map(([part, soup, material]) => {
    const m = new THREE.Mesh(soup.geometry(`${name}: ${part}`), material);
    m.name = `${name}-${part}`;
    return m;
  });
}

// ---------------------------------------------------------------- the links

/**
 * Side profile of a link: a bowed bar of radius r about its own centreline, with full round ends at uA and uB. `over`
 * is the line its outer face follows: the centreline's, bowed a little more, and the same at both ends.
 */
function capsule(bow, over, uA, uB, r, nb, nr, gap) {
  const lean = (u, f = bow) => Math.atan((f(u + 1e-3) - f(u - 1e-3)) / 2e-3), prof = [], part = [], tip = [], exact = [];
  const push = (u, a, kind, t, f = bow) => { exact.push([Math.cos(a), Math.sin(a)]); prof.push([u + r * Math.cos(a), f(u) + r * Math.sin(a)]); part.push(kind); tip.push(t); };
  const H = Math.PI / 2, dB = lean(uB, over) - lean(uB), dA = lean(uA, over) - lean(uA);      // the rounds end where each face begins
  for (let i = 0; i < nb; i++) { const u = uA + (uB - uA) * i / nb; push(u, lean(u) - H, 'under', H); }
  for (let i = 0; i < nr; i++) { const t = -H + Math.PI * i / nr; push(uB, lean(uB) + t + dB * i / nr, 'far', t); }
  for (let i = 0; i < nb; i++) { const u = uB + (uA - uB) * i / nb; push(u, lean(u, over) + H, 'top', H, over); }
  for (let i = 0; i < nr; i++) { const t = -H + Math.PI * i / nr; push(uA, lean(uA) + Math.PI + t + dA * (1 - i / nr), 'near', -t); }
  // light reaches down between two round ends less and less toward the place where they all but touch
  return { prof, part, exact, nb, nr, grey: tip.map(t => occl(gap + 2 * r * (1 - Math.cos(t)))) };
}

/**
 * The first outer link: its top runs on over the spring bar to the end link's lip, where it dips with a small round. It
 * rises toward the lip, so that the lug, the lip and the link read as one line.
 */
function firstLink(C, bow, r) {
  const u0 = -0.6, c = 0.42, from = 3.3, near = C.part.indexOf('near'), keep = C.part.findIndex((k, i) => k === 'top' && C.prof[i][0] < from), prof = C.prof.slice(0, keep), part = C.part.slice(0, keep), grey = C.grey.slice(0, keep);
  const add = (u, z, g) => { prof.push([u, z]); part.push('near'); grey.push(g); };
  const top = (u) => { const k = Math.min(1, Math.max(0, (from - u) / (from - u0))); return bow(u) + r + 0.46 * k * k * (3 - 2 * k); };
  for (let i = 0; i <= 10; i++) { const u = from + (u0 + c - from) * i / 10; add(u, top(u), 1); }
  for (let i = 1; i <= 7; i++) { const a = Math.PI / 2 * i / 7; add(u0 + c - c * Math.sin(a), top(u0 + c) - c + c * Math.cos(a), 1 - 0.7 * i / 7); }
  add(u0, 0.75, 0.2); add(0.12, 0.62, 0.2);
  C.prof.forEach((p, i) => { if (i > near && p[1] < 0.1) add(p[0], p[1], C.grey[i]); });
  return { ...C, prof, part, grey, exact: C.exact.slice(0, keep) };
}

const EDGE = 0.13;                 // rounding of the long edges: a thin bright line in the pictures, no chamfer
// NOT IN DIMS: the screws in an outer link's underside, from its lug-side end; the pictures show them in the middle of
// the link, 3.5 apart, not over the pins.
const SCREWS = [3.18, 6.68];

export function buildBracelet({ M = {}, F = {}, report } = {}) {
  const o = BRACELET, { L, failures, summary } = solveBand();
  const rep = report || {};
  rep.bracelet = summary;
  if (!Array.isArray(rep.warnings)) rep.warnings = [];
  const warn = (t) => rep.warnings.push(`bracelet: ${t}`);
  failures.forEach(warn);
  const group = new THREE.Group();
  group.name = 'bracelet';
  if (!L) return { group };

  const S = { brushed: new Soup(), polished: new Soup(), shadow: new Soup() };
  const t = o.thickness / 2, span = o.pitch - (o.pinB - o.pinA), rnd = rng(39);
  const outerTop = (u) => outerBow(u, o) + crown(u - o.outerLen / 2, o.outerLen / 2 - t, o);
  const centreTop = (u) => centreBow(u, o) + crown(u - span / 2, span / 2, o);
  const outer = capsule(u => outerBow(u, o), outerTop, t, o.outerLen - t, t, 10, 18, o.pitch - o.outerLen);
  const centre = capsule(u => centreBow(u, o), centreTop, 0, span, t, 12, 26, o.pinB - o.pinA - 2 * t);
  const first = firstLink(outer, outerTop, t);
  const dark = { skin: () => S.shadow, end0: S.shadow, end1: S.shadow };

  /** Places a link's frame: y from `from` along the band. The 6 o'clock half is the same half turned round z. */
  const frame = (H, origin, h, from) => {
    const c = Math.cos(h), s = Math.sin(h), k = H.side ? -1 : 1;
    return (p, n) => {
      const u = p[1] - from, y = origin[0] + u * c - p[2] * s, z = origin[1] + u * s + p[2] * c;
      return [[p[0] * k, y * k, z], [n[0] * k, (n[1] * c - n[2] * s) * k, n[1] * s + n[2] * c]];
    };
  };

  /** One link: the bar, with its wrist side a separate face that carries the screws. */
  const link = (T, C, bow, x0, x1, { top, side0, side1, screws, nx = 1, prof = C.prof, open = false }) => {
    const du = rnd(), dv = rnd(), e = EDGE;
    const hair = () => 0.3, lit = () => 1;
    const under = (i) => C.part[i] === 'under';
    // on the wrist side the satin runs a little way up both round ends
    const low = (i) => { const p = C.prof[i], q = C.prof[(i + 1) % C.prof.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return -(q[0] - p[0]) / l < -0.25; };
    bar(T, prof, x0, x1, { r0: e, r1: e, nx, exact: C.exact, skin: (i) => (under(i) && !open ? null : low(i) ? S.brushed : top), grey: (i) => C.grey[i],
      end0: S.brushed, end1: S.brushed, grey0: side0 ? lit : hair, grey1: side1 ? lit : hair, du, dv });
    if (open) return;
    // the two rounded edges of the wrist side, then the face between them
    for (const [a, b, r0, r1] of [[x0, x0 + e, e, 0], [x1 - e, x1, 0, e]]) bar(T, prof, a, b, { r0, r1, exact: C.exact, skin: (i) => (under(i) ? S.brushed : null), du, dv });
    const uA = C.prof[0][0], uB = C.prof[C.nb][0], cuts = C.prof.slice(1, C.nb).map(p => p[0]);
    const smooth = (y) => bow(y) - t;
    const holes = screws.map(([x, u]) => circle(x, u, 1.075));
    sheet(T, S.brushed, [[x0 + e, uA], [x1 - e, uA], [x1 - e, uB], [x0 + e, uB]], holes, smooth, { up: -1, cuts, du, dv });
    for (const [x, u] of screws) {
      wall(T, S.brushed, circle(x, u, 1.075), [[{ d: 0, z: smooth(u) + 0.36, a: 0 }, { d: 0, z: smooth(u) - 0.01, a: 0 }]], { hole: true, up: -1, grey: () => 0.2 });
      screw(T, S, x, u, smooth(u), -1, { turn: (rnd() - 0.5) * 0.14 });
    }
  };

  const shapes = [];                 // side views in place, for the checks below
  for (const H of L.halves) {
    const nLinks = H.outer.length, half = (k) => widthsAt(outerStart(k, o) + o.outerLen / 2, o).all / 2;
    const mid = (k) => widthsAt(o.firstPin + (k - 1) * o.pitch + span / 2, o).centre / 2;
    H.centre.forEach((c, i) => {
      const x = mid(c.k), T = frame(H, c.a, c.h, 0);
      link(T, centre, u => centreBow(u, o), -x, x, { top: S.polished, nx: 2, screws: i >= nLinks - 2 ? [[0, span / 2]] : [] });
      shapes.push({ H, row: 'centre', k: c.k, poly: placed(centre.prof, c.a, c.h) });
    });
    H.outer.forEach((q, i) => {
      const T = frame(H, q.b, q.h, o.pinB), xo = half(q.k), xi = Math.max(mid(q.k), q.k > 1 ? mid(q.k - 1) : o.centreLug / 2) + o.rowGap;
      shapes.push({ H, row: 'outer', k: q.k, poly: placed((q.k === 1 ? first : outer).prof.map(p => [p[0] - o.pinB, p[1]]), q.b, q.h) });
      for (const s of [-1, 1]) {
        const x = (a, b) => (s < 0 ? [-b, -a] : [a, b]), [x0, x1] = x(xi, xo);
        const screws = (q.k === 1 ? [o.outerLen - SCREWS[0]] : SCREWS).map(u => [s * (xi + xo) / 2, u]);
        link(T, q.k === 1 ? first : outer, u => outerBow(u, o), x0, x1, { top: S.brushed, side0: s < 0, side1: s > 0, screws });
        const next = H.outer[i + 1];
        // no daylight between the rows: a dark strip inside both of them, along the pins
        const [g0, g1] = x(xi - 0.35, xi + 0.35);
        bar(T, box(q.k === 1 ? 0.5 : 0.9, o.outerLen - (next ? 0.9 : 0.4), -0.42, 0.42), g0, g1, dark);
        // nor between this link and the next: a bar inside both round ends, set back from the side face
        if (next) {
          const e = placed([[o.outerLen - t - o.pinB, 0]], q.b, q.h)[0], b = placed([[t - o.pinB, 0]], next.b, next.h)[0];
          const Tj = frame(H, [(e[0] + b[0]) / 2, (e[1] + b[1]) / 2], Math.atan2(b[1] - e[1], b[0] - e[0]), 0), [j0, j1] = x(xi - 0.3, xo - 0.35);
          bar(Tj, box(-1.25, 1.25, -0.42, 0.42), j0, j1, dark);
        }
      }
      // between two centre links, whose round ends stand on this link's two pins
      if (q.a) { const x = Math.min(mid(q.k), mid(q.k - 1)) - 0.06; bar(T, box(o.pinA + 1.1, o.pinB - 1.1, -0.42, 0.42), -x, x, dark); }
    });
    endLink(H);
  }

  // -------------------------------------------------------------- the end links
  function endLink(H) {
    const k = H.side ? -1 : 1, T = (p, n) => [[p[0] * k, p[1] * k, p[2]], [n[0] * k, n[1] * k, n[2]]];
    const rIn = D.bandR1 + 0.1;       // inside the mid-case's own radius, under the bezel
    const xc = o.centreLug / 2, xo = o.widthLug / 2, rEnd = 1.85, reach = 25.05;
    const du = rnd(), dv = rnd();
    // the round end: tangent to the lug-top line, its tip at `reach`
    let yT = 24; for (let i = 0; i < 30; i++) yT += reach - rEnd - underLugTop(yT, rEnd)[0];
    const C = underLugTop(yT, rEnd), lean = Math.atan2(lugTop(yT) - C[1], yT - C[0]);      // direction of the top's normal
    const nTop = 10, nEnd = 22, nLow = 8;
    const low = [C[0] - rEnd * Math.cos(lean), C[1] - rEnd * Math.sin(lean)];
    const prof = (x) => {
      const yi = Math.sqrt(rIn * rIn - x * x), corner = Math.min(1, Math.max(0, (Math.abs(x) - 4.3) / 1.4));
      const yl = Math.sqrt((rIn + 0.12) ** 2 - x * x) + 0.9 * corner, P = [];      // sloped corners beside the case back
      for (let i = 0; i < nLow; i++) { const f = i / nLow; P.push([yl + (low[0] - yl) * f, -2.35 + (low[1] + 2.35) * f * f]); }
      for (let i = 0; i < nEnd; i++) { const a = lean - Math.PI + Math.PI * i / nEnd; P.push([C[0] + rEnd * Math.cos(a), C[1] + rEnd * Math.sin(a)]); }
      for (let i = 0; i <= nTop; i++) { const y = yT + (yi - yT) * i / nTop; P.push([y, lugTop(y)]); }
      return P;
    };
    const nP = nLow + nEnd + nTop + 1, facing = (i) => i >= nLow + 6 && i < nLow + nEnd - 3;
    const tipGrey = Array.from({ length: nP }, (_, i) => (i >= nLow && i < nLow + nEnd ? occl(0.1 + 2 * rEnd * (1 - Math.cos(Math.PI * (i - nLow) / nEnd - Math.PI / 2 - 0.05))) : 1));
    bar(T, prof, -xc, xc, { r0: 0.1, nx: 24, from: nLow, skin: (i) => (facing(i) ? S.polished : S.brushed), grey: (i) => tipGrey[i], end0: S.brushed, end1: S.brushed, grey0: () => 0.3, du, dv });

    // the outer parts: a lip over the first link's end, thick only next to the case
    const lip = 1.05, yEnd = 21.6;
    const side = (x) => {
      const yi = Math.sqrt(rIn * rIn - x * x), P = [[yi, -1.6], [yi + 1.5, -1.6]];
      for (let i = 0; i <= 4; i++) P.push(underLugTop(yi + 2.1 + (yEnd - 0.05 - yi - 2.1) * i / 4, lip));
      P[P.length - 1] = [yEnd - 0.02, P[P.length - 1][1]];
      P.push([yEnd, lugTop(yEnd) - 0.1], [yEnd - 0.1, lugTop(yEnd - 0.1)]);
      for (let i = 1; i <= 8; i++) { const y = yEnd - 0.1 + (yi - yEnd + 0.1) * i / 8; P.push([y, lugTop(y)]); }
      return P;
    };
    for (const s of [-1, 1]) {
      const x = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
      const [a, b] = x(xc + o.rowGap, xo);
      bar(T, side, a, b, { r0: 0.08, nx: 8, from: 8, skin: () => S.brushed, grey: (i) => (i < 6 ? 0.35 : 1), end0: S.brushed, end1: S.brushed, grey0: () => 0.35, du: rnd(), dv: rnd() });
      // the spring bar, seen from below through the notch in the first link
      const bz = circle(D.barY, D.barZ, 0.72, 20), [p0, p1] = x(xc - 0.4, D.lugGap / 2 + 0.05), [q0, q1] = x(7.75, 8.05);
      bar(T, bz, p0, p1, { skin: () => S.polished, grey: () => 0.75 });
      bar(T, circle(D.barY, D.barZ, 0.95, 20), q0, q1, { r0: 0.06, skin: () => S.polished, end0: S.polished, end1: S.polished, grey: () => 0.75, grey0: () => 0.75 });
      // dark strips in the seams beside the lug and beside the centre part
      const strip = (y0, y1, d) => { const P = []; for (let i = 0; i <= 5; i++) P.push(underLugTop(y0 + (y1 - y0) * i / 5, d + 0.3)); for (let i = 5; i >= 0; i--) P.push(underLugTop(y0 + (y1 - y0) * i / 5, d)); return P; };
      const [l0, l1] = x(xo - 0.2, D.lugGap / 2 + 0.2), [m0, m1] = x(xc - 0.3, xc + 0.4);
      bar(T, strip(16.6, yEnd - 0.2, 0.4), l0, l1, dark);
      bar(T, strip(18.4, yEnd - 0.2, 0.4), m0, m1, dark);
      // the first link reaches in under the lip on two arms, either side of its notch
      const q = H.outer[0], T1 = frame(H, q.b, q.h, o.pinB), s0 = o.pinB - o.firstPin, r = 1.5, arm = [];
      for (let i = 0; i <= 12; i++) { const w = Math.PI / 2 + Math.PI * i / 12; arm.push([s0 + r * Math.cos(w), -t + r + r * Math.sin(w)]); }
      arm.push([t + 0.3, -t + 0.004], [t + 0.3, 0.2], [s0 + 1.1, 0.5]);
      for (const [c, d] of [[xc + o.rowGap, 7.35], [8.6, xo]]) { const [a0, a1] = x(c, d); bar(T1, arm, a0, a1, { r0: 0.1, skin: () => S.brushed, end0: S.brushed, end1: S.brushed, grey: (i) => (i < 5 ? 0.45 : 0.95), grey0: () => 0.5 }); }
      // over the spring bar, so that it does not glint up through the hairline under the lip
      const [c0, c1] = x(xc + 0.2, xo - 0.2);
      bar(T1, box(s0 - 0.7, 0.2, 0.98, 1.14), c0, c1, dark);
      const [n0, n1] = x(xc - 0.3, xo - 0.12);
      bar(T1, box(s0 + 0.5, t + 0.4, 0.05, 0.6), n0, n1, dark);
    }
    // between the centre part and the first centre link
    const b = H.outer[0].b, m = [(C[0] + b[0]) / 2, (C[1] + b[1]) / 2];
    bar(frame(H, m, Math.atan2(b[1] - C[1], b[0] - C[0]), 0), box(-0.6, 0.6, -0.42, 0.42), -xc + 0.06, xc - 0.06, dark);
    shapes.push({ H, row: 'centre', k: 0, poly: prof(0) }, { H, row: 'outer', k: 0, poly: side(8) });
  }

  // neighbours in a row must neither cut into each other nor leave a slit wider than the seams in the pictures
  for (const H of L.halves) for (const row of ['centre', 'outer']) {
    const list = shapes.filter(s => s.H === H && s.row === row).sort((a, b) => a.k - b.k);
    for (let i = 1; i < list.length; i++) {
      const g = polyGap(list[i - 1].poly, list[i].poly);
      if (g < 0.02 || g > 0.45) warn(`${row} links ${i - 1} and ${i} of the ${H.side ? 6 : 12} o'clock half stand ${g.toFixed(2)} apart`);
    }
  }

  const made = meshes('bracelet', [['brushed', S.brushed, M.brushedAO], ['polished', S.polished, F.bright || M.polishedAO], ['shadow', S.shadow, F.shadow]]);
  group.add(...made);
  summary.triangles = Object.values(S).reduce((a, s) => a + s.triangles, 0);
  summary.drawCalls = made.length;
  return { group };
}

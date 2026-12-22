// The resin strap: both pieces with their ribs, dents, sunk panel and holes, the short piece's end round the buckle's bar, the
// tongues that go in under the case with their windows and slide pins, and the resin loop. Where it runs and how big it is are
// band.js's (solveStrap, STRAP); this file rounds the corners and draws it.
//
// A piece is a skin of a few kinds of patch that share their corners exactly, so that it is closed and can be bent by the wrist view:
//   sheet    a face, laid out flat as (distance along the face, x): rows of points across it no more than ROW apart, rings of
//            points round whatever is in it (holes, dents, the sunk panel), joined up by a Delaunay triangulation (delaunay)
//   edges    the rounded long edges and the walls between the outer and the inner face
//   tunnel   a hole's walls, with a rounded rim at both ends
// A face's line in the side view is a "track" of stations, each a point with its normal. The outer and the inner track have the
// same number of stations up to the tip, and station i of the one lies across from station i of the other.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';
import { STRAP, solveStrap, halfWidthAt } from './band.js';
import { GRAIN_TILE } from './finish.js';

// NOT IN DIMS: the dents sit nearer the case than STRAP.dimples has them (s 4.0 and 12.2): laid over the drawing's front view, the
// rings' middles fall at s 3.0 and 11.2, x 8.85 and 7.8 [D].
const DENTS = [[3.0, 8.85], [11.2, 7.8]];
// NOT IN DIMS: the short piece has the same holes in the same places [D: one under its loop, two over it; R: one just past the tail].
const SHORT_HOLES = 7, SHORT_PANEL_END = 3.2;   // [E] how many are left between the ribs and the buckle; its panel ends this far before P
// NOT IN DIMS: the sunk panel on the wrist side, seen on Directness's picture of the slide pin; its depth is an estimate.
const UNDER_DEEP = 0.25;
const EDGE_OUT = 0.6, EDGE_IN = 0.45;            // [D] rounding of the long edges, outside and on the wrist side
const R_OUT = [0.62, 0.9, 0.8, 0.8, 0.6, 1.0, 1.35, 0.8, 0.72, 0.6, 1.0, 1.35];   // [D; R: Feldmar's side view] the zigzag's corners, one for each
const R_IN = [0.5, 0.5, 0.9, 1.0, 1.3, 0.8, 0.45, 0.9, 1.0, 1.3, 0.8, 0.45];      // point of STRAP.outer and STRAP.inner
const INTO_CASE = 0.25;                           // the end is pushed this far into the case's slanting face
const MEET = 22;                                 // from here on the two tracks' stations lie straight across from each other
const ROW = 0.8;                                 // the most between two rows
const RIM = 0.3;                                 // [D] rounding of a hole's rim
const SLOT = { half: 1.98, back: 2.0, r: 1.1, rim: 0.18 };   // [D] the slot in the short piece's end for the buckle's tang
const NEST = { deep: 0.9, air: 0.06, ramp: 0.9 };            // [E] the short piece is thinner under its loop, so that the loop ends flush on the wrist
const LOOP = { gap: 0.1, r: 1.1, rUnder: 0.75, rIn: 0.35, edge: 0.35, rim: 0.25 };   // [D, R] the loop's corners and edges
// NOT IN DIMS: the tongue and what is in it [R: Directness's picture of the slide pin, 46 px a mm there]
const TONGUE = { half: 8, tip: 16.5, edge: 0.35 };
const WINDOW = { x: 3.4, y: 20.4, half: [2.6, 1.95], r: 0.45, rim: 0.2 };
const PIN = { y: 21.25, z: -0.55, r: 0.58, knob: [1.0, 20.35, -0.95], knobR: 0.5 };  // knob: x from the window's middle, y, z

const T = GRAIN_TILE, HALF_PI = Math.PI / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** 0 up to a, 1 from b on, a straight line between with its two ends eased over r. */
const ramp = (x, a, b, r) => { const q = v => (v <= -r ? 0 : v >= r ? v : (v + r) * (v + r) / (4 * r)); return (q(x - a) - q(x - b)) / (b - a); };

/** A mesh under construction. Every triangle is turned to face the way its corners' normals do. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.I = []; }
  v(p, n, u, v) { const l = Math.hypot(n[0], n[1], n[2]) || 1; this.P.push(p[0], p[1], p[2]); this.N.push(n[0] / l, n[1] / l, n[2] / l); this.U.push(u, v); return this.P.length / 3 - 1; }
  tri(a, b, c) {
    const { P, N } = this, k = [a, b, c].map(i => i * 3), e = [1, 2].map(j => [0, 1, 2].map(q => P[k[j] + q] - P[k[0] + q]));
    const x = e[0][1] * e[1][2] - e[0][2] * e[1][1], y = e[0][2] * e[1][0] - e[0][0] * e[1][2], z = e[0][0] * e[1][1] - e[0][1] * e[1][0];
    if (Math.hypot(x, y, z) < 1e-9) return;
    const d = k.reduce((s, i) => s + x * N[i] + y * N[i + 1] + z * N[i + 2], 0);
    if (d >= 0) this.I.push(a, b, c); else this.I.push(a, c, b);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /** Joins rows of corners (each a list of indices, all as long as one another). */
  strips(rows) { for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) this.quad(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j]); }
  /** Only the corners that some triangle uses: the wrist view leaves any other where it was, deep in the arm. */
  geometry() {
    const to = new Map(), I = this.I.map(i => { if (!to.has(i)) to.set(i, to.size); return to.get(i); }), from = [...to.keys()], g = new THREE.BufferGeometry();
    const take = (list, n) => new THREE.Float32BufferAttribute(from.flatMap(i => list.slice(i * n, i * n + n)), n);
    g.setAttribute('position', take(this.P, 3)); g.setAttribute('normal', take(this.N, 3)); g.setAttribute('uv', take(this.U, 2));
    g.setIndex(I); return g;
  }
}

/** Delaunay triangulation of points [a, b] (sweep along a). A nudge too small to see decides between the two ways to cut a square. */
function delaunay(points) {
  const n = points.length, nudge = (i) => { const h = Math.sin(i * 127.1 + 11.7) * 43758.5453; return (h - Math.floor(h) - 0.5) * 2e-5; };
  const X = points.map((p, i) => p[0] + nudge(i)), Y = points.map((p, i) => p[1] + nudge(i + 0.5));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
  const big = Math.max(x1 - x0, y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  X.push(mx - 30 * big, mx, mx + 30 * big); Y.push(my - 20 * big, my + 30 * big, my - 20 * big);
  const circle = (i, j, k) => {
    const ax = X[j] - X[i], ay = Y[j] - Y[i], bx = X[k] - X[i], by = Y[k] - Y[i], d = 2 * (ax * by - ay * bx) || 1e-18, a2 = ax * ax + ay * ay, b2 = bx * bx + by * by;
    const ux = (by * a2 - ay * b2) / d, uy = (ax * b2 - bx * a2) / d;
    return { i, j, k, x: X[i] + ux, y: Y[i] + uy, r: ux * ux + uy * uy };
  };
  const order = range(n, i => i).sort((a, b) => X[a] - X[b]), done = [];
  let open = [circle(n, n + 1, n + 2)];
  for (const i of order) {
    const rim = new Map(), keep = [];
    for (const c of open) {
      const dx = X[i] - c.x, dy = Y[i] - c.y;
      if (dx > 0 && dx * dx > c.r) { done.push(c); continue; }
      if (dx * dx + dy * dy > c.r) { keep.push(c); continue; }
      for (const [a, b] of [[c.i, c.j], [c.j, c.k], [c.k, c.i]]) { const k = a < b ? a * (n + 3) + b : b * (n + 3) + a; if (rim.has(k)) rim.set(k, null); else rim.set(k, [a, b]); }
    }
    open = keep;
    for (const e of rim.values()) if (e) open.push(circle(e[0], e[1], i));
  }
  return [...done, ...open].filter(c => c.i < n && c.j < n && c.k < n).map(c => [c.i, c.j, c.k]);
}
const inside = (poly, x, y) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };

/** Stations [{ y, z, ny, nz, s, w, r }] as a line that can be read at any distance `d` along it. w: half the width there; r: how far the
 *  long edge's rounding reaches in, so the flat of the face is w - r either side. */
class Track {
  constructor(list) {
    this.list = list; this.d = [0];
    for (let i = 1; i < list.length; i++) this.d.push(this.d[i - 1] + Math.hypot(list[i].y - list[i - 1].y, list[i].z - list[i - 1].z));
    this.long = this.d[this.d.length - 1];
  }
  seg(d) { const D_ = this.d; let a = 0, b = D_.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (D_[m] <= d) a = m; else b = m; } return a; }
  at(d) {
    const i = this.seg(d), p = this.list[i], q = this.list[i + 1], l = this.d[i + 1] - this.d[i] || 1, f = Math.min(1, Math.max(0, (d - this.d[i]) / l));
    return { y: lerp(p.y, q.y, f), z: lerp(p.z, q.z, f), ny: lerp(p.ny, q.ny, f), nz: lerp(p.nz, q.nz, f), ty: (q.y - p.y) / l, tz: (q.z - p.z) / l, half: lerp(p.w - p.r, q.w - q.r, f), s: lerp(p.s, q.s, f) };
  }
  /** The distance along at which the strap's own length is s, between stations i0 and i1. */
  of(s, i0 = 0, i1 = this.list.length - 1) {
    const up = this.list[i1].s > this.list[i0].s; let a = i0, b = i1;
    while (b - a > 1) { const m = (a + b) >> 1; if ((this.list[m].s <= s) === up) a = m; else b = m; }
    const p = this.list[a].s, q = this.list[b].s; return lerp(this.d[a], this.d[b], q === p ? 0 : (s - p) / (q - p));
  }
}

/** A point of a face: d along its track, x across, h(d, x) how far it stands off it. Returns the corner in the skin. */
function onFace(skin, track, d, x, h) {
  const p = track.at(d), o = h ? h(d, x) : 0, e = 0.004, hd = h ? (h(d + e, x) - h(d - e, x)) / (2 * e) : 0, hx = h ? (h(d, x + e) - h(d, x - e)) / (2 * e) : 0;
  return skin.v([x, p.y + p.ny * o, p.z + p.nz * o], [-hx, p.ny - p.ty * hd, p.nz - p.tz * hd], x / T, d / T);
}

/**
 * One face. rows: the stations that get a row; cols: where along a row, in parts of the flat's half width; points: more points [d, x, clear]
 * (the rings round what is in it), each keeping the rows' own points `clear` mm off; holes: outlines [d, x] with nothing inside; tip: the
 * face's outline beyond the last full row, for a face with a rounded end; h: its height. Rows with nothing between them are joined by plain
 * strips; only the stretches with something in them are triangulated, so the rounded corners of the ribs keep their even light.
 */
function sheet(skin, track, { rows, cols, points = [], holes = [], tip = null, h = null }) {
  const n = rows.length, dOf = rows.map(i => track.d[i]), halfOf = rows.map(i => track.list[i].w - track.list[i].r), made = new Map();
  const corner = (r, j) => { const k = r * cols.length + j; if (!made.has(k)) made.set(k, onFace(skin, track, dOf[r], cols[j] * halfOf[r], h)); return made.get(k); };   // made when first used: a loose corner would count as a piece of its own
  const near = points.slice().sort((a, b) => a[0] - b[0]), busy = new Uint8Array(n);        // busy[k]: something lies between rows k and k + 1
  let k = 0; for (const p of near) { while (k < n - 2 && dOf[k + 1] < p[0] - 0.06) k++; for (let q = k; q < n - 1 && dOf[q] < p[0] + 0.06; q++) if (dOf[q + 1] > p[0] - 0.06) busy[q] = 1; }
  const free = (d, x) => {
    let a = 0, b = near.length; while (a < b) { const m = (a + b) >> 1; if (near[m][0] < d - 0.6) a = m + 1; else b = m; }
    for (; a < near.length && near[a][0] < d + 0.6; a++) if (Math.hypot(near[a][0] - d, near[a][1] - x) < (near[a][2] ?? 0.3)) return false;
    return !holes.some(o => inside(o, d, x));
  };
  const zone = (r0, r1, end) => {                                  // rows r0 to r1 and what is between them; end: the tip too
    const W = halfOf[r1], pts = [], id = [], put = (d, x, i) => { pts.push([d, x]); id.push(i ?? onFace(skin, track, d, x, h)); };
    for (let r = r0; r <= r1; r++) cols.forEach((c, j) => { const x = c * halfOf[r]; if (r === r0 || (r === r1 && !end) || Math.abs(c) === 1 || free(dOf[r], x)) put(dOf[r], x, corner(r, j)); });
    for (const p of near) if (p[0] > dOf[r0] - 0.06 && (end || p[0] < dOf[r1] + 0.06)) put(p[0], p[1]);
    if (end) {
      for (const p of end.outline.slice(1, -1)) put(p[0], p[1]);
      for (const d of end.rows) for (const c of cols) { const x = c * W; if (d > dOf[r1] && inside(end.outline, d, x) && end.outline.every(p => Math.hypot(p[0] - d, p[1] - x) > 0.55) && free(d, x)) put(d, x); }
    }
    // Joined up with every row made equally wide, so that the sides of the sheet are straight lines.
    const level = ([d, x]) => [d, x * W / track.at(d).half], flat = pts.map(level), cut = holes.filter(o => o.some(p => p[0] > dOf[r0] && (end || p[0] < dOf[r1]))).map(o => o.map(level));
    for (const [a, b, c] of delaunay(flat)) {
      const A = flat[a], B = flat[b], C = flat[c], m = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
      if (Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) < 2e-4 || cut.some(o => inside(o, m[0], m[1]))) continue;
      skin.tri(id[a], id[b], id[c]);
    }
  };
  for (let r = 0; r < n - 1;) {
    let e = r; while (e < n - 1 && busy[e]) e++;
    if (e > r) { zone(r, e, null); r = e; } else { skin.strips([r, r + 1].map(q => cols.map((_, j) => corner(q, j)))); r++; }
  }
  if (tip) zone(n - 1, n - 1, tip);
}

/** A hole's walls between two faces. list: its outline as [{ a, b, x, na, nb, nx }]: a and b the distance along either face, (na, nx) and
 *  (nb, nx) the way out of the hole along each. The faces' own outlines are the points `rim` out from these (see rimOf). */
function tunnel(skin, A, B, hA, hB, list, rim, closed) {
  const steps = 3, all = closed ? [...list, list[0]] : list; let run = 0;
  const cols = all.map((q, j) => {
    if (j) run += Math.hypot(q.a - all[j - 1].a, q.x - all[j - 1].x);
    const side = (track, d, nd, h, up) => range(steps + 1, k => {
      const f = HALF_PI * k / steps, r = rim * (1 - Math.sin(f)), drop = rim * (1 - Math.cos(f)), p = track.at(d + nd * r), o = (h ? h(d + nd * rim, q.x + q.nx * rim) : 0) - drop;
      const c = Math.cos(f), s = Math.sin(f), n = [-s * q.nx, c * p.ny - s * nd * p.ty, c * p.nz - s * nd * p.tz];
      return skin.v([q.x + q.nx * r, p.y + p.ny * o, p.z + p.nz * o], n, run / T, (up ? rim * f : 3 - rim * f) / T);
    });
    return [...side(A, q.a, q.na, hA, true), ...side(B, q.b, q.nb, hB, false).reverse()];
  });
  skin.strips(cols);
}
const rimOf = (list, rim, face) => list.map(q => [q[face] + (face === 'a' ? q.na : q.nb) * rim, q.x + q.nx * rim, 0.42]);
/** An oblong with round ends lying across the band, as { d, x, nd, nx }: `wide` across, `long` along. */
function oblong(wide, long, n = 8, straight = 3) {
  const r = long / 2, c = wide / 2 - r, out = [];
  for (const side of [1, -1]) {
    for (let k = 0; k <= n; k++) { const f = side * (-HALF_PI + Math.PI * k / n), x = Math.cos(f) * side, d = Math.sin(f); out.push({ d: d * r, x: side * c + x * r, nd: d, nx: x }); }
    for (let k = 1; k < straight; k++) out.push({ d: side * r, x: side * lerp(c, -c, k / straight), nd: side, nx: 0 });
  }
  return out;
}

/** The corners of a line of [s, off] rounded: for each corner a list of [s, off, ns, no], with its normal, on the side `out` (1: to the left of the way it runs). */
function rounded(pts, radii, out, before, after) {
  const all = [before, ...pts, after], M_ = 6;
  return pts.map((p, i) => {
    const a = all[i], b = all[i + 2]; let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy), r = radii[i], t = r * Math.tan(Math.abs(turn) / 2), sgn = Math.sign(turn) || 1;
    const cx = p[0] - ux * t - uy * r * sgn, cy = p[1] - uy * t + ux * r * sgn;       // the middle of the rounding
    return range(M_, k => { const f = turn * k / (M_ - 1), dx = ux * Math.cos(f) - uy * Math.sin(f), dy = ux * Math.sin(f) + uy * Math.cos(f); return [cx + dy * r * sgn, cy - dx * r * sgn, -dy * out, dx * out]; });
  });
}

/** The two lines of the side view from the case to `end`, station by station: { T: [[s, off, ns, no]...], B: [...] }. under(s): the wrist side's own height. */
function sideLines(end, thin, under) {
  const O = STRAP, t2 = O.thick / 2, back = (p, q, far) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [p[0] - dx / l * far, p[1] - dy / l * far]; };
  const face = [O.outer[0][0] - O.inner[0][0], O.outer[0][1] - O.inner[0][1]], fl = Math.hypot(...face), n = [-face[1] / fl, face[0] / fl];   // the end's own normal, into the case
  const push = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return back(p, q, INTO_CASE / -((dx * n[0] + dy * n[1]) / l)); };
  const o = O.outer.slice(), i = O.inner.slice(); o[0] = push(o[0], o[1]); i[0] = push(i[0], i[1]);
  const cT = rounded(o, R_OUT, 1, i[0], [MEET, t2]), cB = rounded(i, R_IN, -1, o[0], [MEET, -t2]), T_ = [], B = [];
  const fill = (a, b, list, m) => { for (let q = 1; q < m; q++) { const f = q / m; list.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), a[2], a[3]]); } };
  for (let k = 0; k < o.length; k++) {
    if (k) {
      const a = cT[k - 1].at(-1), b = cT[k][0], c = cB[k - 1].at(-1), d = cB[k][0], m = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(d[0] - c[0], d[1] - c[1])) / ROW));
      fill(a, b, T_, m); fill(c, d, B, m);
    }
    T_.push(...cT[k]); B.push(...cB[k]);
  }
  const plain = (s) => { T_.push([s, t2 - thin(s), 0, 1]); const e = 0.01, m = (under(s + e) - under(s - e)) / (2 * e), l = Math.hypot(m, 1); B.push([s, under(s), m / l, -1 / l]); };
  const a = T_.at(-1)[0], b = B.at(-1)[0], m = Math.ceil((MEET - Math.min(a, b)) / ROW);
  for (let k = 1; k < m; k++) { T_.push([lerp(a, MEET, k / m), t2, 0, 1]); B.push([lerp(b, MEET, k / m), -t2, 0, -1]); }
  const c = Math.ceil((end - MEET) / ROW); for (let k = 0; k <= c; k++) plain(lerp(MEET, end, k / c));
  return { T: T_, B };
}

/** half the width at s, its corners eased a little so the edge has no kinks, and how it changes */
const width = (s) => (halfWidthAt(s - 0.7) + halfWidthAt(s - 0.35) + halfWidthAt(s) + halfWidthAt(s + 0.35) + halfWidthAt(s + 0.7)) / 5;

/** Rings of points along a rounded rectangle [from, to] x [-half, half] whose edge falls `deep`: the ring's steps, and the height it gives. */
const STEP = { a: 0.05, b: 0.32, ease: 0.1 };
function panel(track, rowsD, d0, d1, half, r, deep) {
  const depth = (d, x) => {                                   // how far inside the outline
    const cx = Math.abs(x) - (half - r), m = (d0 + d1) / 2, cy = Math.abs(d - m) - ((d1 - d0) / 2 - r);
    return r - (cx > 0 && cy > 0 ? Math.hypot(cx, cy) : Math.max(cx, cy));
  };
  const points = [];
  for (const g of [-0.05, 0.05, 0.15, 0.24, 0.32, 0.42]) {
    const rr = r - g;
    for (const d of rowsD) if (d > d0 + r + 0.2 && d < d1 - r - 0.2) points.push([d, half - g], [d, -half + g]);
    for (const sx of [1, -1]) for (const [c, sd] of [[d0 + r, -1], [d1 - r, 1]]) for (let k = 0; k <= 7; k++) { const f = HALF_PI * k / 7; points.push([c + sd * rr * Math.sin(f), sx * (half - r + rr * Math.cos(f))]); }
    const m = Math.ceil(2 * (half - r) / 0.55); for (let k = 1; k < m; k++) { const x = (half - r) * (2 * k / m - 1); points.push([d0 + g, x], [d1 - g, x]); }
  }
  return { points, h: (d, x) => -deep * ramp(depth(d, x), STEP.a, STEP.b, STEP.ease) };
}
/** The round dents of the ribs, the same way. */
function dents(track, i1) {
  const at = DENTS.flatMap(([s, x]) => [[track.of(s, 0, i1), x], [track.of(s, 0, i1), -x]]), points = [], { dimpleR: R, dimpleFloor: f, dimpleDeep: deep } = STRAP;
  for (const [d, x] of at) {
    points.push([d, x, 0.4]);
    for (const [r, n] of [[R + 0.1, 32], [R - 0.02, 32], [R - 0.12, 32], [(R + f) / 2, 32], [f + 0.12, 32], [f, 32], [f - 0.14, 32], [f * 0.45, 10]]) for (let k = 0; k < n; k++) points.push([d + r * Math.cos(k / n * 2 * Math.PI), x + r * Math.sin(k / n * 2 * Math.PI), 0.2]);
  }
  return { points, h: (d, x) => { let o = 0; for (const [a, b] of at) { const r = Math.hypot(d - a, x - b); if (r < R + 0.3) o -= deep * ramp(R - r, 0.02, R - f, 0.13); } return o; } };
}

const COLS = [-1, -0.87, -0.53, -0.37, -0.18, 0, 0.18, 0.37, 0.53, 0.87, 1];
/** Makes stations of [s, off, ns, no] on the band's own line. */
const stations = (line, centre, r) => line.map(([s, off, ns, no]) => { const c = centre(s); return { y: c.y + c.ny * off, z: c.z + c.nz * off, ny: c.ty * ns + c.ny * no, nz: c.tz * ns + c.nz * no, s, off, w: width(s), r }; });

/**
 * The rounded long edges and the walls. list: the outline from the case at +x, round the end if it has one, and back to the case at -x, as
 * [{ a, b, xa, xb, na, nb, nx, ra, rb, sa, sb }]: the distances along the two faces, the two edges' x, the way out, the roundings' radii, and
 * where the wall's grain is read [along, across]. Returns the first and the last column's corners, for the cap.
 */
function edges(skin, A, B, list) {
  const NA = 5, side = (track, d, x, nd, nx, r, tilt, along, steps) => range(steps + 1, k => {
    const f = HALF_PI * k / steps, c = Math.cos(f), s = Math.sin(f), q = r * (1 - s), p = track.at(d - nd * q), o = -r * (1 - c);
    return [[x - nx * q, p.y + p.ny * o, p.z + p.nz * o], [s * nx, c * p.ny + s * (nd * p.ty + tilt * p.ty), c * p.nz + s * (nd * p.tz + tilt * p.tz)], (x + r * f) / T, along / T];
  });
  const cols = list.map(q => {
    const a = side(A, q.a, q.xa, q.na, q.nx, q.ra, q.ta || 0, q.va ?? q.sa[0], NA), b = side(B, q.b, q.xb, q.nb, q.nx, q.rb, q.tb || 0, q.vb ?? q.sb[0], NA).reverse(), wa = a.at(-1), wb = b[0];
    return { a: a.map(v => skin.v(...v)), wall: [skin.v(wa[0], wa[1], q.sa[1] / T, q.sa[0] / T), skin.v(wb[0], wb[1], q.sb[1] / T, q.sb[0] / T)], b: b.map(v => skin.v(...v)), all: [...a, ...b] };
  });
  for (const k of ['a', 'wall', 'b']) skin.strips(cols.map(c => c[k]));
  return [cols[0].all, cols.at(-1).all];
}
/** The flat end against the case, between the first row of the outer face and that of the inner one, and the rounding of its two short sides. */
function cap(skin, A, B, dB, ends) {
  const rowOf = (t, d) => COLS.map(c => onFace(skin, t, d, c * t.at(d).half, null));
  skin.strips([rowOf(A, 0), rowOf(B, dB)]);
  for (const all of ends) { const ids = all.map(v => skin.v(...v)), n = ids.length; for (let i = 0, j = n - 1; j - i > 1;) { if (i <= n - 1 - j) { skin.tri(ids[i], ids[i + 1], ids[j]); i++; } else { skin.tri(ids[i], ids[j - 1], ids[j]); j--; } } }
}

const holeList = (A, B, s, a1, b0, b1, flip) => { const a = A.of(s, 0, a1), b = B.of(s, b0, b1), O = STRAP; return oblong(O.holeW - 2 * RIM, O.holeL - 2 * RIM).map(q => ({ a: a + q.d, b: b + flip * q.d, x: q.x, na: q.nd, nb: flip * q.nd, nx: q.nx })); };

/** The long piece, from the case at 6 o'clock to its rounded tip. */
function longPiece(S) {
  const O = STRAP, skin = new Skin(), len = S.long.len, t2 = O.thick / 2, smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
  const end = len - O.tailR, { T: lT, B: lB } = sideLines(end, s => (O.thick - O.tipThick) * smooth((s - len + 20) / 18), () => -t2), n = lT.length;
  const more = Math.ceil(O.tailR / 0.5); for (let k = 1; k <= more; k++) { const s = lerp(end, len, k / more); lT.push([s, t2 - (O.thick - O.tipThick) * smooth((s - len + 20) / 18), 0, 1]); lB.push([s, -t2, 0, -1]); }
  const A = new Track(stations(lT, S.long.centre, EDGE_OUT)), B = new Track(stations(lB, S.long.centre, EDGE_IN)), last = n - 1, rows = range(n, i => i);
  // the outline: up one side, round the tip, down the other
  const tilt = (s) => -(width(s + 0.2) - width(s - 0.2)) / 0.4, w = width(len), R = O.tailR, tipLine = [];
  for (let k = 1; k <= 14; k++) { const f = HALF_PI * k / 14; tipLine.push([end + R * Math.sin(f), w - R + R * Math.cos(f), Math.sin(f), Math.cos(f)]); }
  const m = 9; for (let k = 1; k < m; k++) tipLine.push([len, (w - R) * (1 - 2 * k / m), 1, 0]);
  for (let k = 14; k >= 1; k--) { const f = HALF_PI * k / 14; tipLine.push([end + R * Math.sin(f), -(w - R + R * Math.cos(f)), Math.sin(f), -Math.cos(f)]); }
  let run = end, lastP = [end, w];
  const tipList = tipLine.map(([s, x, ns, nx]) => { run += Math.hypot(s - lastP[0], x - lastP[1]); lastP = [s, x]; const a = A.of(s, last), b = B.of(s, last); return { a, b, xa: x, xb: x, na: ns, nb: ns, nx, ra: EDGE_OUT, rb: EDGE_IN, sa: [run, t2], sb: [run, -t2] }; });
  const long = (i, x) => { const p = lT[i], q = lB[i], wa = width(p[0]), wb = width(q[0]); return { a: A.d[i], b: B.d[i], xa: x * wa, xb: x * wb, na: 0, nb: 0, nx: x, ta: tilt(p[0]), tb: tilt(q[0]), ra: EDGE_OUT, rb: EDGE_IN, sa: [p[0], p[1]], sb: [q[0], q[1]], va: A.d[i], vb: B.d[i] }; };
  const ends = edges(skin, A, B, [...rows.map(i => long(i, 1)), ...tipList, ...rows.slice().reverse().map(i => long(i, -1))]);
  const tipOf = (track, r) => ({ outline: [[track.d[last], w - r], ...tipLine.map(([s, x, ns, nx]) => [track.of(s, last) - ns * r, x - nx * r]), [track.d[last], -(w - r)]], rows: track.d.slice(last + 1).filter((_, k) => k % 2) });
  const to = S.buckle.sP + O.panel.beyond, inA = panel(A, rows.map(i => A.d[i]), A.of(O.panel.from), A.of(to), O.panel.half, O.panel.r, O.panel.deep), inB = panel(B, rows.map(i => B.d[i]), B.of(O.panel.from), B.of(to), O.panel.half, O.panel.r, UNDER_DEEP);
  const pits = dents(A, last), hA = (d, x) => (A.at(d).s < 18 ? pits.h(d, x) : inA.h(d, x)), list = S.holes.map(s => holeList(A, B, s, A.list.length - 1, 0, B.list.length - 1, 1));
  sheet(skin, A, { rows, cols: COLS, h: hA, points: [...pits.points, ...inA.points, ...list.flatMap(l => rimOf(l, RIM, 'a'))], holes: list.map(l => rimOf(l, RIM, 'a')), tip: tipOf(A, EDGE_OUT) });
  sheet(skin, B, { rows, cols: COLS, h: inB.h, points: [...inB.points, ...list.flatMap(l => rimOf(l, RIM, 'b'))], holes: list.map(l => rimOf(l, RIM, 'b')), tip: tipOf(B, EDGE_IN) });
  for (const l of list) tunnel(skin, A, B, hA, inB.h, l, RIM, true);
  cap(skin, A, B, 0, ends);
  return skin;
}

/** The short piece, from the case at 12 o'clock to the buckle's bar: one face, outside, round the bar, and back on the wrist side. */
function shortPiece(S) {
  const O = STRAP, skin = new Skin(), t2 = O.thick / 2, end = S.buckle.uP, u0 = S.keeper.u - O.loop.long / 2 - NEST.air, u1 = S.keeper.u + O.loop.long / 2 + NEST.air;
  const nest = (s) => NEST.deep * ramp(s, u0 - NEST.ramp, u0, 0.3) * (1 - ramp(s, u1, u1 + NEST.ramp, 0.3));
  const { T: lT, B: lB } = sideLines(end, () => 0, s => -t2 + nest(s)), n = lT.length, c = S.loop(end), F = 6;
  // the end: half a round about the buckle's bar
  const fold = range(2 * F - 1, k => { const f = HALF_PI * (1 - (k + 1) / F), y = Math.cos(f), o = Math.sin(f); return { y: c.y + (c.ty * y + c.ny * o) * t2, z: c.z + (c.tz * y + c.nz * o) * t2, ny: c.ty * y + c.ny * o, nz: c.tz * y + c.nz * o, s: end + y * t2, off: o * t2, w: width(end), r: 0 }; });
  const list = [...stations(lT, S.loop, EDGE_OUT), ...fold, ...stations(lB, S.loop, EDGE_IN).reverse()], N = list.length, last = n - 1, mid = n - 1 + F;   // mid: the very end
  const ease = (i) => { const k = Math.min(1, Math.max(0, (i - last + 4) / (F + 4))), e = k * k * (3 - 2 * k); return e; };                             // the two roundings become one at the end
  for (let i = 0; i < N; i++) { const j = Math.min(i, N - 1 - i), a = i <= mid ? EDGE_OUT : EDGE_IN, near = lB[Math.min(j, last)][0]; list[i].r = lerp(i > mid && near > u0 - 1.5 && near < u1 + 1.5 ? 0.3 : a, 0.45, ease(j)); }
  const A = new Track(list), rows = range(N, i => i), tilt = (s) => -(width(s + 0.2) - width(s - 0.2)) / 0.4;
  const pair = (i, x) => { const p = list[i], q = list[N - 1 - i], bend = i > last; return { a: A.d[i], b: A.d[N - 1 - i], xa: x * p.w, xb: x * q.w, na: 0, nb: 0, nx: x, ta: bend ? 0 : tilt(p.s), tb: bend ? 0 : -tilt(q.s), ra: p.r, rb: q.r, sa: [p.s, p.off], sb: [q.s, q.off] }; };
  const ends = [1, -1].map(x => edges(skin, A, A, range(mid + 1, i => pair(i, x)))[0]);
  const from = O.panel.from, to = end - SHORT_PANEL_END, bi = [N - 1, mid], db = (s) => A.of(s, bi[1], bi[0]), D_ = rows.map(i => A.d[i]);
  const outer = panel(A, D_.filter(d => d < A.d[mid]), A.of(from, 0, mid), A.of(to, 0, mid), O.panel.half, O.panel.r, O.panel.deep), under = panel(A, D_.filter(d => d > A.d[mid]), db(u0 - NEST.ramp - 0.8), db(from), O.panel.half, O.panel.r, UNDER_DEEP);
  const pits = dents(A, last), hh = (d, x) => (d > A.d[mid] ? under.h(d, x) : A.at(d).s < 18 ? pits.h(d, x) : outer.h(d, x));
  const holes = range(SHORT_HOLES, i => O.hole0 + i * O.holePitch).map(s => holeList(A, A, s, mid, mid, N - 1, -1));
  // the slot for the tang: from the end up one side, across, and back down the other
  const { half, r, rim } = SLOT, sB = end - SLOT.back, side = [], turn = [];
  for (let i = mid; i >= 0 && list[i].s > sB + r + 0.25; i--) side.push({ a: A.d[i], b: A.d[N - 1 - i], x: half, na: 0, nb: 0, nx: 1 });
  for (let k = 0; k <= 5; k++) { const f = HALF_PI * k / 5, s = sB + r - r * Math.sin(f); turn.push({ a: A.of(s, 0, mid), b: db(s), x: half - r + r * Math.cos(f), na: -Math.sin(f), nb: Math.sin(f), nx: Math.cos(f) }); }
  const one = [...side, ...turn], slot = [...one, ...[0].map(() => ({ ...turn.at(-1), x: 0 })), ...one.slice().reverse().map(q => ({ ...q, x: -q.x, nx: -q.nx }))];
  const slotRim = [...rimOf(slot, rim, 'a'), ...rimOf(slot, rim, 'b').reverse()].filter((p, i, all) => { const q = all[(i + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  const cut = [...holes.flatMap(l => [rimOf(l, RIM, 'a'), rimOf(l, RIM, 'b')]), slotRim];
  sheet(skin, A, { rows, cols: COLS, h: hh, points: [...pits.points, ...outer.points, ...under.points, ...cut.flat()], holes: cut });
  for (const l of holes) tunnel(skin, A, A, hh, hh, l, RIM, true);
  tunnel(skin, A, A, hh, hh, slot, rim, false);
  cap(skin, A, A, A.long, ends);
  return skin;
}

/** The tongue under the case, drawn for 12 o'clock: a wedge between the strap's root and the back, with the slide pin's window in its face. */
function tongue(skin, S, twist) {
  const [ty, tz] = D.tabTip, root = S.at(STRAP.inner[1][0], STRAP.inner[1][1]), l = Math.hypot(root[0] - ty, root[1] - tz), H = TONGUE.half, e = TONGUE.edge;
  const line = [[23.3, 1.25], [21.6, 0.08], [18.45, 0.08], [18.45, -0.88], [TONGUE.tip + 0.05, -0.88], [TONGUE.tip, -1.55], [ty, tz], [root[0] + (root[0] - ty) / l * 1.1, root[1] + (root[1] - tz) / l * 1.1]];
  const inner = line.slice(1, -1), arcs = rounded(inner, [0.2, 0.37, 0.05, 0.37, 0.4, 0.55], -1, line[0], line[7]), st = [];   // runs in along the top, round the tip, and back along the face: out of the resin is to its right
  const put = (p, n) => st.push({ y: p[0], z: p[1], ny: n[0], nz: n[1], s: st.length, w: H, r: e });
  let from = line[0];
  [...arcs, [[...line[7]]]].forEach((a) => {
    const to = a[0], L = Math.hypot(to[0] - from[0], to[1] - from[1]), n = [(to[1] - from[1]) / L, -(to[0] - from[0]) / L], m = Math.ceil(L / ROW);
    for (let k = (from === line[0] ? 0 : 1); k < m; k++) put([lerp(from[0], to[0], k / m), lerp(from[1], to[1], k / m)], n);
    if (a.length > 1) for (const p of a) put(p, [p[2], p[3]]); else put(to, n);
    from = a.at(-1);
  });
  const own = new Skin(), A = new Track(st), i0 = st.findIndex((p, i) => i > 8 && p.y > 17.8 && p.nz < -0.5 && p.z < -1), at = (y) => { let i = i0; while (i < st.length - 2 && st[i + 1].y < y) i++; return A.d[i] + (y - st[i].y) / (st[i + 1].y - st[i].y) * (A.d[i + 1] - A.d[i]); };
  // the window: a rounded rectangle, its rim, its walls straight up into the case's side, and a floor
  const [hx, hd] = WINDOW.half, d0 = at(WINDOW.y), R = WINDOW.r, ring = [];
  for (const [sx, sd, f0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) { for (let k = 0; k <= 5; k++) { const f = HALF_PI * (f0 + k / 5); ring.push({ d: d0 + sd * (hd - R) + R * Math.sin(f), x: WINDOW.x + sx * (hx - R) + R * Math.cos(f), nd: Math.sin(f), nx: Math.cos(f) }); } }
  const dense = ring.flatMap((q, i) => { const p = ring[(i + 1) % ring.length], L = Math.hypot(p.d - q.d, p.x - q.x), m = Math.ceil(L / 0.8); return range(m, k => ({ d: lerp(q.d, p.d, k / m), x: lerp(q.x, p.x, k / m), nd: m > 1 && k ? q.nd : q.nd, nx: q.nx })); });
  const rim = WINDOW.rim, out = dense.map(q => [q.d + q.nd * rim, q.x + q.nx * rim, 0.45]);
  sheet(own, A, { rows: range(st.length, i => i), cols: [-1, -0.6, -0.2, 0, 0.2, 0.42, 0.7, 1], points: out, holes: [out] });
  let run = 0; const floor = [], cols = [...dense, dense[0]].map((q, j, all) => {
    if (j) run += Math.hypot(q.d - all[j - 1].d, q.x - all[j - 1].x);
    const c = range(4, k => { const f = HALF_PI * k / 3, r = rim * (1 - Math.sin(f)), p = A.at(q.d + q.nd * r), o = -rim * (1 - Math.cos(f)), c_ = Math.cos(f), s = Math.sin(f); return own.v([q.x + q.nx * r, p.y + p.ny * o, p.z + p.nz * o], [-s * q.nx, c_ * p.ny - s * q.nd * p.ty, c_ * p.nz - s * q.nd * p.tz], run / T, rim * f / T); });
    const y = own.P[c[3] * 3 + 1], n = own.N.slice(c[3] * 3, c[3] * 3 + 3); floor.push([q.x, y]);
    return [...c, own.v([q.x, y, 0.02], [n[0], n[1], 0], run / T, 1.8 / T)];
  });
  own.strips(cols);
  const hub = own.v([WINDOW.x, WINDOW.y, 0.02], [0, 0, -1], WINDOW.x / T, WINDOW.y / T), fl = floor.map(([x, y]) => own.v([x, y, 0.02], [0, 0, -1], x / T, y / T)); for (let i = 1; i < fl.length; i++) own.tri(hub, fl[i - 1], fl[i]);
  // the two sides, rounded into the face
  for (const x of [1, -1]) {
    const cs = st.map((p, i) => range(4, k => { const f = HALF_PI * k / 3, q = e * (1 - Math.sin(f)), o = -e * (1 - Math.cos(f)); return own.v([x * (H - q), p.y + p.ny * o, p.z + p.nz * o], [x * Math.sin(f), p.ny * Math.cos(f), p.nz * Math.cos(f)], (x * H + e * f) / T, A.d[i] / T); }));
    own.strips(cs);
    const flat = st.map(p => new THREE.Vector2(p.y - p.ny * e, p.z - p.nz * e)), ids = flat.map(p => own.v([x * H, p.x, p.y], [x, 0, 0], p.x / T, p.y / T));
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) own.tri(ids[t[0]], ids[t[1]], ids[t[2]]);
  }
  const base = skin.P.length / 3;     // half a turn for the one at 6
  for (let i = 0; i < own.P.length; i += 3) { skin.P.push(own.P[i] * twist, own.P[i + 1] * twist, own.P[i + 2]); skin.N.push(own.N[i] * twist, own.N[i + 1] * twist, own.N[i + 2]); }
  skin.U.push(...own.U); skin.I.push(...own.I.map(i => i + base));
  // a sliver inside the resin that makes tongue and strap one piece for the wrist view
  let far = 0; for (let i = 0; i < own.P.length; i += 3) if (own.P[i + 1] > own.P[far + 1]) far = i;
  skin.I.push(base + far / 3, base + far / 3 + 1, 0);
}
/** The steel slide pin in the window: the bar, its slotted sleeve and the little knob it is drawn back by. */
function slidePin(twist) {
  const hx = WINDOW.half[0] + 0.25, [kx, ky, kz] = PIN.knob, x = WINDOW.x, tube = (r, a, b, y, z, n = 24) => xform(lathe([[[r, a], [r, b]]], { segs: n }), { ry: HALF_PI, t: [0, y, z] });
  const capped = (r, a, b, y, z) => xform(lathe([[[r, a], [r, b - 0.06]], [[r, b - 0.06], [r - 0.06, b]], [[r - 0.06, b], [0, b]]], { segs: 24 }), { ry: HALF_PI, t: [0, y, z] });
  const parts = [tube(PIN.r, x - hx, x + hx, PIN.y, PIN.z), capped(PIN.r + 0.1, x - hx, x + 0.1, PIN.y, PIN.z), tube(0.2, x - hx, x + kx, ky, kz + 0.25, 12)];
  const knob = new THREE.SphereGeometry(PIN.knobR, 24, 16); knob.translate(x + kx, ky, kz);
  const stem = xform(lathe([[[0.22, 0], [0.22, 0.9]]], { segs: 12 }), { rx: -HALF_PI * 0.6, t: [x + kx, ky, kz] });
  const g = [merge(parts), merge([knob, stem].map(q => (q.index ? q.toNonIndexed() : q)))]; if (twist < 0) for (const q of g) q.rotateZ(Math.PI);
  return g;
}

/** The resin loop: a rounded frame round both layers, as long as STRAP.loop says, with a slot across its outer face. */
function loopSkin(S) {
  const O = STRAP, L = O.loop, skin = new Skin(), t2 = O.thick / 2, E = LOOP.edge, ro = LOOP.r, ri = LOOP.rIn, ui = [-L.long / 2, L.long / 2];
  const xo = L.half, xi = L.half - L.t, zi = O.thick + O.lapGap + t2 + LOOP.gap, zo = zi + L.t, bi = -t2 + NEST.deep - NEST.air, bo = -t2 + 0.03;    // heights off the band's middle
  // the frame's section, outer and inner line point for point, from the outer face's edge at +x round underneath to -x
  const half = (x, top, bottom, r, rb) => [...range(6, k => { const f = HALF_PI * k / 5; return [x - r + r * Math.sin(f), top - r + r * Math.cos(f), Math.sin(f), Math.cos(f)]; }),
    ...range(4, k => [x, lerp(top - r, bottom + rb, (k + 1) / 5), 1, 0]),
    ...range(6, k => { const f = HALF_PI * k / 5; return [x - rb + rb * Math.cos(f), bottom + rb - rb * Math.sin(f), Math.cos(f), -Math.sin(f)]; }), ...range(5, k => [(x - rb) * (1 - (k + 1) / 5), bottom, 0, -1])];
  const whole = (h) => [...h, ...h.slice(0, -1).reverse().map(([x, z, nx, nz]) => [-x, z, -nx, nz])], outer = whole(half(xo, zo, bo, ro, LOOP.rUnder)), inner = whole(half(xi, zi, bi, ri, ri));
  const us = [ui[0] + E, ...range(Math.ceil(L.long / ROW) - 1, k => lerp(ui[0] + E, ui[1] - E, (k + 1) / Math.ceil(L.long / ROW))), ui[1] - E];
  const place = (u, x, o, nx, no, nu = 0) => { const c = S.loop(S.keeper.u + u); return [[x, c.y + c.ny * o, c.z + c.nz * o], [nx, c.ny * no + c.ty * nu, c.nz * no + c.tz * nu]]; };
  const wall = (sec, dir) => { let run = 0; skin.strips(sec.map(([x, o, nx, no], j) => { if (j) run += Math.hypot(x - sec[j - 1][0], o - sec[j - 1][1]); return us.map(u => skin.v(...place(u, x, o, dir * nx, dir * no), run / T, u / T)); })); };
  wall(outer, 1); wall(inner, -1);
  // its outer wall: two faces and the slot
  const face = (o, x, dir) => new Track(us.map(u => { const c = S.loop(S.keeper.u + u); return { y: c.y + c.ny * o, z: c.z + c.nz * o, ny: dir * c.ny, nz: dir * c.nz, s: u, w: x, r: 0 }; }));
  const A = face(zo, xo - ro, 1), B = face(zi, xi - ri, -1), rim = LOOP.rim, a = A.of(0), b = B.of(0), slot = oblong(L.slot[0] - rim, L.slot[1] - rim, 10, 14).map(q => ({ a: a + q.d, b: b + q.d, x: q.x, na: q.nd, nb: q.nd, nx: q.nx }));
  const cols = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1], rows = range(us.length, i => i);
  sheet(skin, A, { rows, cols, points: rimOf(slot, rim, 'a'), holes: [rimOf(slot, rim, 'a')] }); sheet(skin, B, { rows, cols, points: rimOf(slot, rim, 'b'), holes: [rimOf(slot, rim, 'b')] });
  tunnel(skin, A, B, null, null, slot, rim, true);
  // its two ends
  const top = (x, z) => cols.slice(1, -1).map(c => [c * x, z, 0, 1]), so = [...outer, ...top(xo - ro, zo), outer[0]], si = [...inner, ...top(xi - ri, zi), inner[0]];
  for (const e of [0, 1]) {
    const dir = e ? 1 : -1, edge = ui[e]; let run = 0;
    const columns = so.map(([x, o, nx, no], j) => {
      const [X, O_, NX, NO] = si[j]; if (j) run += Math.hypot(x - so[j - 1][0], o - so[j - 1][1]);
      const turn = (px, po, qx, qo, r, sign) => range(4, k => { const f = HALF_PI * k / 3, q = r * (1 - Math.cos(f)), c = Math.cos(f), s = Math.sin(f); return skin.v(...place(edge - dir * E + dir * (E - r) * (k ? 1 : 0) + dir * r * s, px - sign * qx * q, po - sign * qo * q, sign * c * qx, sign * c * qo, dir * s), run / T, (sign > 0 ? r * f : 2.5 - r * f) / T); });
      return [...turn(x, o, nx, no, E, 1), ...turn(X, O_, NX, NO, E * 0.6, -1).reverse()];
    });
    skin.strips(columns);
  }
  return skin;
}

export async function buildStrap({ M, F, report }) {
  const group = new THREE.Group(), S = solveStrap(); group.name = 'strap';
  report.warnings.push(...S.failures.map(f => `strap: ${f}`));
  const add = (g, material, name) => { const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); };
  for (const [name, piece, twist] of [['12', shortPiece, 1], ['6', longPiece, -1]]) {
    const skin = piece(S); tongue(skin, S, twist); add(skin.geometry(), F.resin, `strap ${name}`);
    const [bar, knob] = slidePin(twist); add(bar, M.satin, `strap pin ${name}`); add(knob, M.polished, `strap pin knob ${name}`);
  }
  add(loopSkin(S).geometry(), F.resinSmooth, 'strap loop');
  const triangles = Object.fromEntries(group.children.map(m => [m.name, (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3]));
  report.strap = { ...S.summary, triangles };
  return { group };
}

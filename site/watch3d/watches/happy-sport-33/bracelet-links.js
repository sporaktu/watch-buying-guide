// The surfaces of the Happy Sport's bracelet: a pebble, a centre piece, the dark joint inside them, a slotted screw. bracelet.js and
// clasp.js build from these. A link's own frame: pin A at the origin, pin B at (0, len, 0), +z the outer face, x across the bracelet.
// Trick: a piece is one closed skin, its side outline carried across in columns: each column stands in by d from the outline, by t of the
// way to the line between the pins, and leans by a (radians, towards +x). The normals are worked out from the same figures, so every
// face runs into the next as polished metal does (a flank's own, column.dome, are a pillow's: no crease where the sides close), and one skin takes several finishes without a seam.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, polyNormals } from '../../kit/geo.js';
import { BAND, DEG } from './band.js';

export const POLISHED = 0, SATIN = 1, DARK = 2, TRIM = 3, TRIM_SATIN = 4, FLOOR = 5, TRIM_FLOOR = 6;     // the places of a link's materials
export const EDGE = 0.22;                 // [R] front, side: the radius of a pebble's edges
const SAG = 0.06, FLANK = 0.09;           // [E] how far a face falls from its middle to its edge: across, and on the bracelet's side
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fall = (s, half) => Math.atan(2 * s / half);

/** A piece's side outline, anticlockwise [y, z], from end to end. [R] traced on links 4 and 5 of the side picture: the outer face is one long
 *  bow, the wrist face nearly flat, and both run into the ends without a corner; within 0.1 of band.js's pieceProfile(). cut: for an end that
 *  is square at a seam, how far (radians) the seam stands off square to the piece. */
export function outline(len, end, { cut = null, steps = 13, o = BAND } = {}) {
  const L = -end, R = cut === null ? len + end : len, half = cut === null ? (R - L) / 2 : Math.min(2.6, R - L - 0.25), mid = L + half, pts = [];
  const quarter = (sy, sz, h, a, b, from) => { for (let i = 0; i < steps; i++) { const t = (from ? steps - i : i) / steps * Math.PI / 2; pts.push([mid + sy * half * Math.cos(t) ** (2 / a), sz * h * Math.sin(t) ** (2 / b)]); } };
  if (cut !== null) {
    const r = 0.14, seam = (y, z) => [y - Math.tan(cut) * z, z], arc = (cy, cz, a0) => { for (let i = 0; i <= 5; i++) { const t = (a0 + 18 * i) * DEG; pts.push(seam(cy + r * Math.cos(t), cz + r * Math.sin(t))); } };
    for (let i = 0; i < 4; i++) pts.push([mid + (R - r - mid) * i / 4, -o.down]);
    arc(R - r, -o.down + r, -90); arc(R - r, o.up - r, 0);
    for (let i = 3; i > 0; i--) pts.push([mid + (R - r - mid) * i / 4, o.up]);
  } else { quarter(1, -1, o.down, 3.2, 3, true); quarter(1, 1, o.up, 2.6, 2.6, false); }
  quarter(-1, 1, o.up, 2.6, 2.6, true); quarter(-1, -1, o.down, 3.2, 3, false);
  return pts;
}

/** A smooth line past the points given (a B-spline: its bend never jumps, so no line shows in the reflections). Gives a function that cuts pieces from it. */
export function run(pts) {
  const Q = [pts[0], pts[0], ...pts, pts[pts.length - 1], pts[pts.length - 1]], P = [], per = 80;
  for (let i = 0; i + 3 < Q.length; i++) for (let k = 0; k < per; k++) { const t = k / per, w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3]; P.push([0, 1].map((c) => w.reduce((a, v, j) => a + v * Q[i + j][c], 0) / 6)); }
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = (l) => { let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] > l) b = m; else a = m; } const k = (l - L[a]) / (L[b] - L[a] || 1); return [P[a][0] + (P[b][0] - P[a][0]) * k, P[a][1] + (P[b][1] - P[a][1]) * k]; };
  /** n + 1 points along it, from where it first passes y0 (null: its start) to where it last falls below y1. */
  return (n, y0, y1) => { const i = y0 === null ? 0 : P.findIndex((p) => p[0] > y0), j = P.length - 1 - [...P].reverse().findIndex((p) => p[0] > y1), cut = (k, y, d) => L[k] + d * Math.abs((P[k][0] - y) / ((P[k][0] - P[k + d][0]) || 1)) * Math.abs(L[k + d] - L[k]), a = i ? cut(i, y0, -1) : 0, b = j < P.length - 1 ? cut(j, y1, 1) : L[j]; return Array.from({ length: n + 1 }, (_, k) => at(a + (b - a) * k / n)); };
}

/** Corners and triangles of one link, the triangles sorted by finish. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.I = [[], [], [], [], [], [], []]; }
  put(p, n, u = 0, v = 0) { this.P.push(...p); this.N.push(...n); this.U.push(u / BRUSH_TILE, v / BRUSH_TILE); return this.P.length / 3 - 1; }
  tri(m, a, b, c) {
    const P = this.P, d = (i, j) => Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]);
    if (d(a, b) > 1e-6 && d(b, c) > 1e-6 && d(c, a) > 1e-6) this.I[m].push(a, b, c);
  }
  /** rows of corners made by put(); the first direction runs round, the second across. closed: the last row joins the first. */
  mesh(rows, matOf, closed = true) {
    for (let i = 0; i < rows.length - (closed ? 0 : 1); i++) { const p = rows[i], q = rows[(i + 1) % rows.length]; for (let j = 0; j < p.length - 1; j++) { const m = matOf(i, j); this.tri(m, p[j], q[j], p[j + 1]); this.tri(m, q[j], q[j + 1], p[j + 1]); } }
  }
  /** A ready geometry, moved by a matrix. */
  add(g, m, at = new THREE.Matrix4()) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(at), base = this.P.length / 3, flip = at.determinant() < 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(at); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.put([v.x, v.y, v.z], [w.x, w.y, w.z], u ? u.getX(i) * BRUSH_TILE : 0, u ? u.getY(i) * BRUSH_TILE : 0); }
    const at3 = (k) => base + (g.index ? g.index.getX(k) : k), n3 = g.index ? g.index.count : p.count;
    for (let k = 0; k < n3; k += 3) this.tri(m, at3(k), at3(k + (flip ? 2 : 1)), at3(k + (flip ? 1 : 2)));
  }
  /** One geometry with a group for each finish in use; used: which they are, in the order of the groups. */
  build() {
    const g = new THREE.BufferGeometry(), used = this.I.map((l, m) => (l.length ? m : -1)).filter((m) => m >= 0), index = [];
    used.forEach((m, k) => { g.addGroup(index.length, this.I[m].length, k); for (const i of this.I[m]) index.push(i); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setIndex(index);
    return { g, used };
  }
}

/**
 * Carries an outline across. section(x) gives it at x, always with as many points; cols(i, n) the columns for the i-th point, whose normal
 * is n; line [y0, y1, z] the line between the pins, where the sides close (null: flat sides, in the finish `side`); lean(y) how far a column slides along y for each millimetre
 * of x; soft(i) takes the edge radius back at a seam; seam: the y of a cut end, where a groove runs out through the end's face; matOf(n, j) the finish.
 */
export function carry(K, { o = BAND, section, cols, line, lean = null, soft = null, seam = null, side = POLISHED, matOf }) {
  const first = section(cols(0, [0, 1])[0].x), n = first.length, at = new Map(), of = (x) => { const k = x.toFixed(4); if (!at.has(k)) { const p = section(x); at.set(k, [p, polyNormals(p)]); } return at.get(k); };
  const Y = first.map((p) => p[0]), Z = first.map((p) => p[1]), box = [Y, Z].map((v) => [(Math.max(...v) + Math.min(...v)) / 2, (Math.max(...v) - Math.min(...v)) / 2]);
  const nor0 = polyNormals(first), rows = [], mids = [], ends = [[], []];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (const c of cols(i, nor0[i])) {
      const [p, nor] = of(c.sx ?? c.x), k = soft ? soft(i, first[i]) : 1, d = c.d * k;
      let y = p[i][0] - nor[i][0] * d, z = p[i][1] - nor[i][1] * d;
      if (seam !== null && nor[i][0] > 0 && first[i][0] > seam - 0.4) { y = p[i][0] - nor[i][0] * Math.min(d, 0.06); z = Math.min(o.up - d, Math.max(d - o.down, p[i][1])); }
      if (c.t) { y += (Math.min(line[1], Math.max(line[0], y)) - y) * c.t; z += (line[2] - z) * c.t; }
      const s = Math.sin(c.a), q = Math.cos(c.a), g = lean ? lean(y) : 0, N = c.dome ? [Math.sign(c.x), c.dome * (y - box[0][0]) / box[0][1], c.dome * (z - box[1][0]) / box[1][1]] : [s - g * q * nor[i][0], q * nor[i][0], q * nor[i][1]], l = Math.hypot(...N) || 1;
      if (g) y += g * (c.x - c.x0);
      row.push(K.put([c.x, y, z], N.map((v) => v / l), y, c.x + z * Math.abs(s))); ends[1][i] = [y, z, c.x]; if (row.length === 1) ends[0][i] = ends[1][i];
    }
    rows.push(row); const m = nor0[(i + 1) % n]; mids.push([(nor0[i][0] + m[0]) / 2, (nor0[i][1] + m[1]) / 2]);
  }
  K.mesh(rows, (i, j) => matOf(mids[i], j, i));
  if (!line) ends.forEach((e, k) => lid(K, side, e, e[0][2], k ? 1 : -1));     // sides that no line can close: flat
}
/** A flat side in the plane x, facing s. */
function lid(K, m, poly, x, s) {
  const v = poly.map((p) => K.put([x, p[0], p[1]], [s, 0, 0], p[0], p[1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), [])) { const up = (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[c][0] - poly[a][0]) * (poly[b][1] - poly[a][1]) > 0; if (up === s > 0) K.tri(m, v[a], v[b], v[c]); else K.tri(m, v[a], v[c], v[b]); }
}

/** The rounded edge from the face's own fall to `end` degrees: steps of [out, in, lean]. */
const edge = (r, from, end, n) => Array.from({ length: n + 1 }, (_, i) => { const f = from + (end - from) * i / n; return [r * (Math.sin(f) - Math.sin(from)), r * (Math.cos(from) - Math.cos(f)), f]; });
const flipped = (list) => list.map((c) => ({ ...c, x: -c.x, x0: -c.x0, sx: c.sx === undefined ? undefined : -c.sx, a: -c.a })).reverse();

/** The columns of an outer piece from its inner side x0 to the bracelet's flank x1, for the right (side 1) or left (-1). */
export function pebbleCols(x0, x1, side = 1, { sag = SAG, flank = FLANK, r = EDGE } = {}) {
  const half0 = (x1 - x0) / 2 - r, f0 = fall(sag, half0), round = 83 * DEG, reach = r * (Math.sin(round) - Math.sin(f0)), X0 = x0 + r * (1 - Math.sin(f0)), X1 = x1 - flank - reach;
  const mid = (X0 + X1) / 2, half = (X1 - X0) / 2, out = [], put = (x, d, a, t = 0) => out.push({ x, x0: mid, d, a, t, dome: x === x0 ? 0 : t && Math.tan(90 * DEG - round) });
  const inn = edge(r, f0, 90 * DEG, 4).reverse();
  put(x0, sag + inn[0][1], -90 * DEG, 1); for (const [q, d, a] of inn) put(X0 - q, sag + d, -a);
  for (let i = 1; i < 7; i++) { const f = -1 + i / 3.5; put(mid + f * half, sag * f * f, Math.atan(2 * sag * f / half)); }
  const e = edge(r, f0, round, 6); for (const [q, d, a] of e) put(X1 + q, sag + d, a);
  for (const t of [0.12, 0.35, 0.65, 1]) put(X1 + reach + flank * (1 - (1 - t) ** 2), sag + e[6][1], 90 * DEG, t);
  return side > 0 ? out : flipped(out);
}
const flat = (n, a) => n[1] < -0.35 && Math.abs(a) < 40 * DEG;            // the brushed wrist side: it runs up the round ends, as behind the real one

/** An outer pebble. poly from outline(); line as carry()'s. */
export function pebble(K, poly, line, x0, x1, side, { lean = null, soft = null, more = {} } = {}) {
  const cols = pebbleCols(x0, x1, side, more);
  carry(K, { section: () => poly, cols: () => cols, line, soft, lean: lean && ((y) => -side * Math.tan(lean(y))), matOf: (n, j) => (flat(n, Math.max(Math.abs(cols[j].a), Math.abs(cols[j + 1].a))) ? SATIN : POLISHED) });
}

/**
 * A centre piece of two lobes with a groove between them. g: half the groove's width; r: the radius of its shoulders; deep: how deep;
 * round: true when it runs all the way round (the hairline ones), else it dies out on the wrist side, to a point, as on the real ones. open(normal): how far it is open,
 * 0 to 1. trim: in the second metal.
 */
export function centre(K, section, line, half, { g, r, deep, round = false, trim = false, floor = FLOOR, soft = null, seam = null, sag = SAG, open = (n) => (round ? 1 : smooth(-0.96, -0.5, n[1])) }) {
  const e = edge(EDGE, 0, 90 * DEG, 5), up = [0, 25, 55, 90].map((v) => v * DEG).reverse();
  const cols = (i, n) => {
    const w = open(n), G = g * w, R = r * w, X0 = G + R, X1 = half - EDGE, mid = (X0 + X1) / 2, h = (X1 - X0) / 2;
    const d = (x) => { const a = (x - mid) / h, b = x / X1; return sag * (w * a * a + (1 - w) * b * b); }, a = (x) => Math.atan(sag * (w * 2 * (x - mid) / h / h + (1 - w) * 2 * x / X1 / X1));
    const low = d(X0) + deep * w, list = [[0, low, 0], [G, low, 0], [G, low, -90 * DEG * w]];
    for (const f of up) list.push([X0 - R * Math.sin(f), d(X0) + R * (1 - Math.cos(f)), -f * w + a(X0) * (1 - f / (90 * DEG))]);
    for (let k = 1; k < 5; k++) { const x = X0 + (X1 - X0) * k / 5; list.push([x, d(x), a(x)]); }
    const f0 = a(X1); for (const [q, s, f] of e) list.push([X1 + q, d(X1) + s, Math.max(f, f0 * (1 - f))]);
    const right = list.map(([x, dd, aa]) => ({ x, d: dd, a: aa, t: 0 })); if (line) right.push({ ...right[right.length - 1], t: 1 });
    return [...flipped(right.slice(1)), ...right];
  };
  const N = cols(0, [0, 1]).length, c = (N - 1) / 2, P = trim ? TRIM : POLISHED, S = trim ? TRIM_SATIN : SATIN;
  carry(K, { section, cols, line, soft, seam, side: S, matOf: (n, j) => {
    const k = j >= c ? j - c : c - 1 - j;                                 // counted from the middle out
    if (k === 0) return n[1] < -0.9 ? S : floor === FLOOR && trim ? TRIM_FLOOR : floor;
    return k < 2 ? P : k > 15 ? S : n[1] < -0.35 && k < 13 ? S : P;       // the sides of the centre pieces are matt too [R] side
  } });
}

/** The dark joint inside the links, from pin to pin and from x0 to x1: two round barrels on the pins and a web between them. */
export function joint(K, len, x0, x1, { r = 0.95, web = 0.6, at = [0, 0], turn = 0, gap = null } = {}) {
  const a = Math.asin(web / r) / DEG, pts = [], arc = (cy, from, to) => { for (let i = 0; i <= 10; i++) { const t = (from + (to - from) * i / 10) * DEG; pts.push([cy + r * Math.cos(t), r * Math.sin(t)]); } };
  arc(len, -180 + a, 180 - a); arc(0, a, 360 - a);
  const c = Math.cos(turn), s = Math.sin(turn), poly = pts.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]);
  prism(K, DARK, poly, x0, x1);
  // the hinge pieces: steel round each pin and along the web, dark only for `gap` in the middle, which is all a straight bracelet shows. Where a
  // small wrist opens a joint wide, steel shows and not a black hole
  if (gap !== null) for (const [cy, d] of [[0, 1], [len, -1]]) {
    const R = r + 0.03, h = web + 0.04, b = Math.asin(h / R), e = len / 2 - gap, half = [];
    for (let i = 0; i <= 14; i++) { const t = b + (2 * Math.PI - 2 * b) * i / 14; half.push([cy + d * R * Math.cos(t), R * Math.sin(t)]); }
    for (const [y, z] of [[e - 0.12, -h], [e - 0.03, 0.04 - h], [e, 0.14 - h], [e, h - 0.14], [e - 0.03, h - 0.04], [e - 0.12, h]]) half.push([cy + d * y, z]);
    const c1 = Math.cos(turn), s1 = Math.sin(turn);
    prism(K, FLOOR, (d > 0 ? half : half.reverse()).map(([y, z]) => [at[0] + y * c1 - z * s1, at[1] + y * s1 + z * c1]), x0 + 0.02, x1 - 0.02);
  }
}
/** The steel barrel that shows in the middle of a gap, with the dark of the joint on both sides of it. [R] front. */
export function barrel(K, y, x0, x1, { r = 0.21, z = 0.62 } = {}) { prism(K, POLISHED, Array.from({ length: 14 }, (_, i) => { const t = i / 14 * 2 * Math.PI; return [y + r * Math.cos(t), z + r * Math.sin(t)]; }), x0, x1); }
/** A plain bar of any outline from x0 to x1, its ends closed. */
export function prism(K, m, poly, x0, x1) {
  const nor = polyNormals(poly);
  K.mesh(poly.map((p, i) => [x0, x1].map((x) => K.put([x, ...p], [0, ...nor[i]], p[0], x))), () => m);
  lid(K, m, poly, x0, -1); lid(K, m, poly, x1, 1);
}
/** A solid of revolution whose axis is x, from a run of [r, out] with out along the side: for screw heads, marks and pin ends. */
export function turned(K, m, run, x, y, z, side, segs = 28) {
  const rows = [], nor = run.map((_, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / l * -1, (b[0] - a[0]) / l * -1]; });
  for (let j = 0; j < segs; j++) { const t = j / segs * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); rows.push(run.map(([r, h], i) => K.put([x + side * h, y + r * c, z + r * s], [side * nor[i][1], nor[i][0] * c, nor[i][0] * s], r * c, r * s))); }
  if (side < 0) rows.reverse();
  K.mesh(rows, () => m);
}
/** A slotted screw at (y, z) on the flank x: a bright ring, a dark one, and the head in two halves. turn: the slot's direction. */
export function screw(K, x, y, z, side, turn, R = BAND.screwR) {
  turned(K, DARK, [[R + 0.12, 0.004], [R - 0.05, 0.004]], x, y, z, side); turned(K, SATIN, [[R - 0.04, 0.002], [0.001, 0.002]], x, y, z, side);
  turned(K, POLISHED, [[R + 0.13, -0.12], [R + 0.09, 0.022], [R + 0.05, 0.022], [R + 0.015, 0.0]], x, y, z, side);
  const r = R - 0.03, w = 0.085, a = Math.asin(w / r), c = Math.cos(turn), s = Math.sin(turn);
  for (const h of [1, -1]) {
    const ring = (q, up) => { const l = []; for (let i = 0; i <= 14; i++) { const t = a + (Math.PI - 2 * a) * i / 14; l.push([q * Math.cos(t), Math.max(w + Math.min(0.02, r - q), q * Math.sin(t)) * h, up]); } return l; };
    const loops = [ring(r, 0.0), ring(r - 0.01, 0.035), ring(r - 0.05, 0.055), ring(r * 0.55, 0.062)], put = ([u, v, up], n) => K.put([x + side * up, y + u * c - v * s, z + u * s + v * c], [side * n[2], n[0] * c - n[1] * s, n[0] * s + n[1] * c]);
    const rows = loops.map((l, k) => l.map((p) => { const q = Math.hypot(p[0], p[1]) || 1, f = [1.3, 0.8, 0.25, 0.05][k]; return put(p, [p[0] / q * Math.sin(f), p[1] / q * Math.sin(f), Math.cos(f)]); }));
    const last = loops[3], base = last.map((p) => put([p[0], w * h, 0.063], [0, 0, 1])); rows.push(base);
    if (side * h > 0) rows.reverse();
    K.mesh(rows, () => POLISHED, false);
    const wall = [14, 0].map((i) => loops.map((l) => put(l[i], [0, -h, 0]))); if (side * h < 0) wall.reverse();
    K.mesh(wall, () => POLISHED, false);                                  // the slot's side
  }
}
/** Where a piece stands on the loop: its first pin at [y, z], its length along heading; half 1 is the 6 o'clock side. */
export const placer = ([y, z], heading, half) => new THREE.Matrix4().makeRotationZ(half * Math.PI).multiply(new THREE.Matrix4().makeTranslation(0, y, z)).multiply(new THREE.Matrix4().makeRotationX(heading));
/** A link's finishes from the version's metals, in the order of POLISHED, SATIN, ... Without metals (node) they stay empty.
 *  kind 'polished' is for the end links, which stand with the lugs in the light. */
export const finishes = (metals, model, F, kind = 'link') => { const m = metals && metals(model); return m ? [m.body[kind], m.body.satin, F && F.dark, m.trim[kind], m.trim.satin, m.body.groove, m.trim.groove] : []; };
/** One shape, placed many times: links are turned whole on a wrist (kit/wrist.js), and share their corners. */
export function links(group, K, mats, places, name) {
  const { g, used } = K.build(), o = new THREE.InstancedMesh(g, used.map((m) => mats[m]), places.length);
  places.forEach((m, i) => o.setMatrixAt(i, m)); o.name = name; group.add(o);
  return o;
}

// The butterfly clasp, closed. Outside, from pin N of one half to pin N of the other: two rows of bricks a side, laid by
// bracelet.js's own addRow() and addBars(), and the black plate with the emblem across the middle. Inside, against the wrist:
// a centre block with a push tab at each side, and two wings folded under the band. Nothing here moves.
//
// How it folds, from frames 1 to 11 of the maker's animation, which shows it open: end piece, two long arms, a narrower open
// frame, the block, then the same again. Closed, the narrow frame lies between the two arms, so a wing is one layer thick.
//
// Coordinates: the band's own, as in bracelet.js: x across, s along the band from pin 0, v out from the pin line (the wrist is
// at minus v). Distances from the middle of the clasp are called y here: y = END - s. The 12 o'clock half is built and a copy
// turned half a turn; what crosses the middle is built once.
//
// Marks: [R] read off a picture at a stated scale, [E] estimate. No picture shows this clasp closed.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as T, merge, polyArea } from '../../kit/geo.js';
import { densify, normals2, roundCorners } from '../../kit/link.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { addBars, addRow, bandPath } from './bracelet.js';
import { D } from './dims.js';

// NOT IN DIMS: all of the below. Lengths [R] are off frame 8 of the animation, 22.8 px/mm on parts/clasp-open.png from the brick
// pitch and the band's width beside it, good to about 15 % because the wings hang at an unknown angle.
const REACH = 17.3;         // [R] the far hinge from the middle: half the block (4.5) and the narrow frame (13). THE SWITCH: 7.4 keeps the wings between the two pins N
const HINGE = 1.1;          // [E] an arm's own hinge in the end piece. The arms read 18 long; here they are REACH - HINGE = 16.2, so the two halves' hinges clear each other
const ARM = [4.98, 6.12];   // [R] 12.2 over both arms; each 1.1 wide
const THICK = 1.1;          // [R] an arm's thickness
const LAYER = -1.87;        // [E] middle of the folded wing: 0.12 under the links' wrist side, 0.08 at the closest on the curve
const HINGE_V = -0.75;      // [E] the arms rise into the end piece's recess, over the tabs' necks, to a hinge at this level
const RISE = [2.4, 4.7];    // [E] between these distances from the middle
const FRAME = { x: 4.72, rail: 1.05, near: 1.4, far: 0.9, r: 0.5, arch: 1.6 };   // [R] 9.4 wide, arched inside its ends. [E] the cross-pieces
const BLOCK = { x: 4.85, y: 3.95, out: -1.42, low: -2.34, bow: 0.40 };           // [R] 9.7 by 9.0 with its hinges, and that its wrist side is curved along the band (light at one end, dark at the other); [E] its depth and how much it is curved
const ROLL = { y: 4.55, v: -1.95, r: 0.5, x: 3.75 };                             // [E] the block's hinges to the narrow frames
const TAB = { neck: 2.2, head: 3.5, x0: 8.15, x1: 10.3, bow: 0.35, out: -1.58, low: -2.6, arch: 0.36 };   // [R] neck 4.4 and head 7 along the band, 2.3 clear of its side, 0.9 to 1.2 thick; [E] arch: its ends stand this much nearer the links, the block's curve carried on
const SEAT = { x: 6.25, y: 4.9, out: -0.35, low: -BAND.thicknessDown + 0.01 };   // [R] the recess in an end piece, about 12.5 by 4.5; [E] its depth
const DEEPEST = BAND.thicknessDown + 1.6;   // nothing may reach further in than this under the pin line
// The plate, off the flat-lay picture (press/timeandwatches/ugpo002_003_bracelet.jpg turned 18 degrees): 7.14 px/mm across from the
// slits. Along it 7.24, the scale that makes the emblem's curves the circles they are on the dial. The black then runs 7.5 mm:
// from the last row's end bevel over the whole of the other half's last row.
const PLATE = { top: 1.10, rim: 0.10, bevelDrop: 0.27 };                          // [E] level with the bricks; [R] a thin bright edge
const SIGN = { r: [2.555, 1.925, 1.625, 1.025], arm: 3.27, y: 0.57, rise: 0.05 };   // [R] the four radii, the arms' length, the curves' centre; [E] how proud it stands

const UP = BAND.thicknessUp, DOWN = BAND.thicknessDown, HALF_SEAM = BAND.seam / 2, P = BAND.pitch;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

/**
 * bandPath() with a path of its own past pin N, in the same shape of result. The band arrives there 3.8 degrees off level; going
 * straight on would open the seam by 0.08 at the outer face. Here the first row takes that turn up, so the faces run on without a step.
 */
function claspPath(L) {
  const base = bandPath(L), S = base.N * P, R = P, n0 = base.at(S - 1e-6).N, turn = Math.atan2(n0[0], -n0[1]), [y0, z0] = L.pins[base.N];
  const at = (s) => {
    if (s < S) return base.at(s);
    const e = s - S, u = Math.min(1, e / R), a = turn * (1 - u) ** 2;   // the angle still to go; below, its sums along the way (it is small)
    return { P: [y0 - e + turn ** 2 * R / 10 * (1 - (1 - u) ** 5), z0 - turn * R / 3 * (1 - (1 - u) ** 3)], N: [Math.sin(a), -Math.cos(a)] };
  };
  const point = (s, v) => { const q = at(s); return [q.P[0] + q.N[0] * v, q.P[1] + q.N[1] * v]; };
  return { at, point, N: base.N, turn0: base.turn0, sOf: base.sOf };
}

// ---------------------------------------------------------------------------------------------------------------------
// Solids. Each takes `put`, which sets a point and a direction given as (x, s, v) into the watch.

/** Collects vertices and triangles; a triangle is turned to agree with its vertices' normals, so nothing can face inward. */
class Skin {
  constructor(put) { Object.assign(this, { put, P: [], N: [], U: [], C: [], I: [] }); }
  add(p, n, u, v, g) {
    const w = this.put(p, n);
    this.P.push(...w.p); this.N.push(...w.n); this.U.push(u / T, v / T); this.C.push(g, g, g);
    return this.P.length / 3 - 1;
  }
  tri(a, b, c) {
    const at = (l, i) => l.slice(i * 3, i * 3 + 3), [p, q, r] = [a, b, c].map(i => at(this.P, i)), u = q.map((k, i) => k - p[i]), w = r.map((k, i) => k - p[i]);
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...x) < 1e-10) return;
    const m = [a, b, c].map(i => at(this.N, i)), side = x.reduce((t, k, i) => t + k * (m[0][i] + m[1][i] + m[2][i]), 0);
    this.I.push(a, ...(side < 0 ? [c, b] : [b, c]));
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    return g.setIndex(this.I);
  }
}

/**
 * An outline [p, q] pushed from w = a to w = b with its edges rounded by e. `to` places it: 'plan' (p, q, w) = (x, s, v),
 * 'side' = (s, v, x). grey(w) shades the wall. The two flat ends take U along the band; the wall takes U along the outline.
 * A point may carry its own normal, [p, q, np, nq]. rows: the flat ends are cut into strips at every q of the outline, so that
 * `put` can bend them along q; for outlines that any line of constant q crosses twice.
 */
function solid(put, line, a, b, e, to, { grey = () => 1, ends = [1, 1], steps = 3, rows = false } = {}) {
  const k = new Skin(put), xyz = to === 'plan' ? (p, q, w) => [p, q, w] : (p, q, w) => [w, p, q];
  const poly = polyArea(line) < 0 ? [...line].reverse() : line, nor = normals2(poly).map((m, i) => poly[i].length > 2 ? poly[i].slice(2) : m), n = poly.length;
  const rings = [];
  for (let i = 0; i <= steps; i++) { const f = i / steps * Math.PI / 2; rings.push([e * (1 - Math.sin(f)), a + e * (1 - Math.cos(f)), Math.sin(f), -Math.cos(f)]); }
  for (let i = steps; i >= 0; i--) { const f = i / steps * Math.PI / 2; rings.push([e * (1 - Math.sin(f)), b - e * (1 - Math.cos(f)), Math.sin(f), Math.cos(f)]); }
  const at = (i, d) => [poly[i][0] - nor[i][0] * d, poly[i][1] - nor[i][1] * d];
  const id = [], len = [0];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(poly[i % n][0] - poly[i - 1][0], poly[i % n][1] - poly[i - 1][1]));
  for (let i = 0; i <= n; i++) id.push(rings.map(([d, w, out, along]) => { const j = i % n, q = at(j, d); return k.add(xyz(...q, w), xyz(nor[j][0] * out, nor[j][1] * out, along), len[i], w, grey(w)); }));
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rings.length; j++) k.quad(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
  let flat = poly.map((_, i) => at(i, e)), faces;
  if (rows) {
    const levels = flat.map(f => f[1]).sort((x, y) => x - y).filter((q, i, l) => !i || q - l[i - 1] > 1e-5), rim = flat;
    const reach = (q) => { const x = rim.flatMap((f, i) => { const g = rim[(i + 1) % n]; return (f[1] - q) * (g[1] - q) < 0 ? [lerp(f[0], g[0], (q - f[1]) / (g[1] - f[1]))] : []; }); return [Math.min(...x), Math.max(...x)]; };
    flat = []; faces = [];
    for (let i = 1; i < levels.length; i++) {
      const [q0, q1] = [levels[i - 1], levels[i]], [a0, b0] = reach(q0 + 1e-6), [a1, b1] = reach(q1 - 1e-6), k0 = flat.length;
      flat.push([a0, q0], [b0, q0], [b1, q1], [a1, q1]); faces.push([k0, k0 + 1, k0 + 2], [k0, k0 + 2, k0 + 3]);
    }
  } else faces = THREE.ShapeUtils.triangulateShape(flat.map(q => new THREE.Vector2(...q)), []);
  for (const [w, way, g] of [[a, -1, ends[0]], [b, 1, ends[1]]]) {
    const c = flat.map(q => k.add(xyz(...q, w), xyz(0, 0, way), to === 'plan' ? q[1] : q[0], to === 'plan' ? q[0] : q[1], g));
    for (const f of faces) k.tri(c[f[0]], c[f[1]], c[f[2]]);
  }
  return k.geometry();
}

/** A pin or a tube along x, about (s, v). */
const rod = (put, s, v, r, x0, x1, grey = 1) => solid(put, range(0, 2 * Math.PI, 28).slice(0, -1).map(a => [s + r * Math.cos(a), v + r * Math.sin(a)]), x0, x1, 0.08, 'side', { grey: () => grey, ends: [grey, grey], steps: 2 });

/** Points round a rectangle with round corners; two with the same counts can be joined point to point. */
function rounded(x, s0, s1, r, along) {
  const out = [], arc = (cx, cs, a) => { for (let i = 0; i <= 6; i++) { const t = a + i / 6 * Math.PI / 2; out.push([cx + r * Math.cos(t), cs + r * Math.sin(t), Math.cos(t), Math.sin(t)]); } };
  const side = (a, b, n, nx, ns) => { for (let i = 1; i < n; i++) out.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), nx, ns]); };
  arc(x - r, s1 - r, 0); side([x - r, s1], [r - x, s1], 3, 0, 1);
  arc(r - x, s1 - r, Math.PI / 2); side([-x, s1 - r], [-x, s0 + r], along, -1, 0);
  arc(r - x, s0 + r, Math.PI); side([r - x, s0], [x - r, s0], 3, 0, -1);
  arc(x - r, s0 + r, 1.5 * Math.PI); side([x, s0 + r], [x, s1 - r], along, 1, 0);
  return out;
}

/** An open frame: the band between two such lines, v0 (outer side) to v1 (wrist side), all its edges rounded by e. */
function openFrame(put, outer, inner, v0, v1, e) {
  const k = new Skin(put), n = outer.length, id = [], q = [0, 1, 2, 3].map(i => i / 3 * Math.PI / 2), m = (v0 + v1) / 2, h = Math.abs(v0 - v1) / 2;
  const sect = [];   // which line, how far in from it, the level, and the normal's share outward and along v
  for (const t of q) sect.push([outer, e * (1 - Math.cos(t)), m + h - e * (1 - Math.sin(t)), Math.cos(t), Math.sin(t)]);
  for (const t of [...q].reverse()) sect.push([inner, e * (1 - Math.cos(t)), m + h - e * (1 - Math.sin(t)), Math.cos(t), Math.sin(t)]);
  for (const t of q) sect.push([inner, e * (1 - Math.cos(t)), m - h + e * (1 - Math.sin(t)), Math.cos(t), -Math.sin(t)]);
  for (const t of [...q].reverse()) sect.push([outer, e * (1 - Math.cos(t)), m - h + e * (1 - Math.sin(t)), Math.cos(t), -Math.sin(t)]);
  sect.push(sect[0]);
  for (let i = 0, len = 0; i <= n; i++) {
    const j = i % n;
    if (i) len += Math.hypot(outer[j][0] - outer[i - 1][0], outer[j][1] - outer[i - 1][1]);
    id.push(sect.map(([line, d, v, out, up], c) => {
      const [x, s, nx, ns] = line[j], sg = line === outer ? 1 : -1;   // the inner line's normals point into the hole
      return k.add([x - sg * nx * d, s - sg * ns * d, v], [sg * nx * out, sg * ns * out, up], len, c / 4, up > 0.5 ? 0.5 : 1);
    }));
  }
  for (let i = 0; i < n; i++) for (let c = 0; c + 1 < sect.length; c++) k.quad(id[i][c], id[i + 1][c], id[i + 1][c + 1], id[i][c + 1]);
  return k.geometry();
}

/** A dark block in a seam, seen only as the dark at its bottom: x0 to x1, s0 to s1, v0 to v1. */
function darkBox(put, x0, x1, s0, s1, v0, v1, g = 0.12) {
  const k = new Skin(put), c = [[x0, x1], [s0, s1], [v0, v1]];
  for (const ax of [0, 1, 2]) for (const e of [0, 1]) {
    const [u, w] = [0, 1, 2].filter(i => i !== ax), n = [0, 0, 0]; n[ax] = e ? 1 : -1;
    const id = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const p = []; p[ax] = c[ax][e]; p[u] = c[u][i]; p[w] = c[w][j]; return k.add(p, n, p[1], p[0] + p[2], g); });
    k.quad(...id);
  }
  return k.geometry();
}

// ---------------------------------------------------------------------------------------------------------------------
// The outside

/** The clasp's two rows. addRow() cannot leave a brick out, so the last row is laid apart and its two middle bricks, where the plate lies, are dropped by where they stand. */
function rows(path, into) {
  const N = path.N, inner = rowsAt(bandWidth(N * P)).bricks[2].x1, span = (k) => [k * P + HALF_SEAM, (k + 1) * P - HALF_SEAM];
  addRow(path, into, ...span(N));
  const last = { brick: [], bevel: [], side: [] };
  addRow(path, last, ...span(N + 1));
  for (const [name, list] of Object.entries(last)) for (const g of list) {
    g.computeBoundingBox();
    if (Math.abs(g.boundingBox.min.x + g.boundingBox.max.x) / 2 > inner) into[name].push(g);
  }
  for (const k of [N, N + 1]) addBars(path, into, ...span(k));
}

/** The dark behind the rows: the bracelet's own closed tube carried on, 0.02 inside it where they overlap, and a dark block in each seam, out to the edge. */
function darkness(put, into, S, END) {
  const X = bandWidth(S) / 2 - 0.17, top = UP - 0.64, low = -0.48;
  const k = new Skin(put), ss = [S - 0.05, ...range(S, END + 0.02, 10)], sect = [[-X, top], [X, top], [X, low], [-X, low]], nor = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  for (let j = 0; j < 4; j++) {
    const [a, b] = [sect[j], sect[(j + 1) % 4]], id = ss.map(s => [a, b].map(q => k.add([q[0], s, q[1]], [nor[j][0], 0, nor[j][1]], s, q[0] + q[1], j ? 0.12 : 0.3)));
    for (let i = 1; i < ss.length; i++) k.quad(id[i - 1][0], id[i][0], id[i][1], id[i - 1][1]);
  }
  into.side.push(k.geometry());
  const half = bandWidth(S) / 2, x0 = half - BAND.sideW + 0.25, x1 = half - 0.02, past = END + 0.02;   // past: the two halves' dark must overlap in the middle
  // Pin N's seam: the bracelet closes its side of it. The seam between the two rows lies over the end piece. In the middle one the end pieces end too.
  for (const [a, b, from] of [[S + 0.01, S + 0.3, x0], [S + P - 0.3, S + P + 0.3, x0], [END - 0.3, past, x0], [END - 0.3, past, SEAT.x + 0.06]]) for (const sd of [-1, 1]) {
    const xs = [sd * from, sd * (from === x0 ? x1 : x0 + 0.01)].sort((p, q) => p - q);
    into.side.push(darkBox(put, ...xs, a, b, -DOWN + 0.15, from === x0 ? 0.97 : 0));
  }
}

/** The emblem's lines [x, y]: a round U inside an outer one of two halves that taper to a point at its foot. Arms toward y0's side. */
function sign() {
  const [r0, r1, r2, r3] = SIGN.r, bow = (r, a0, a1, n) => range(a0, a1, n).map(a => [r * Math.cos(a), r * Math.sin(a)]);
  const inner = [[-r2, -SIGN.arm], ...bow(r2, Math.PI, 0, 32), [r2, -SIGN.arm], [r3, -SIGN.arm], ...bow(r3, 0, Math.PI, 28), [-r3, -SIGN.arm]];
  const leaf = [[-r0, -SIGN.arm], ...bow(r0, Math.PI, Math.PI / 2 + 0.02, 24), ...bow(r1, Math.PI / 2 + 0.24, Math.PI, 20), [-r1, -SIGN.arm]];
  return [inner, leaf, leaf.map(([x, y]) => [-x, y])].map(line => densify(line, 1, 0.05, 0.6).map(([x, y]) => [x, y + SIGN.y]));
}

/** The plate across the middle: it belongs to the 6 o'clock half [R] and fills the other's last row. put here takes (x, y, v). */
function plate(put, into) {
  const b = rowsAt(bandWidth(1e3)).bricks, X = b[2].x1 + (BAND.slit - 0.10) / 2, e = P - HALF_SEAM, y0 = -e + BAND.bevel;   // the bricks' own feet, so the slits beside it are as wide as theirs
  // the last row's end bevel, in one piece across the plate [R]
  const k = new Skin(put), foot = PLATE.top - PLATE.bevelDrop, low = UP - 0.7, l = Math.hypot(BAND.bevel, PLATE.bevelDrop);
  const face = (pts, n, greys) => k.quad(...pts.map((p, i) => k.add(p, n, p[0], p[1] + p[2], greys[i])));
  face([[-X, -e, foot], [X, -e, foot], [X, y0, PLATE.top], [-X, y0, PLATE.top]], [0, -PLATE.bevelDrop / l, BAND.bevel / l], [0.8, 0.8, 1, 1]);
  face([[-X, -e, low], [X, -e, low], [X, -e, foot], [-X, -e, foot]], [0, -1, 0], [0.08, 0.08, 0.3, 0.3]);
  for (const sd of [-1, 1]) face([[sd * X, -e, low], [sd * X, y0 + 0.2, low], [sd * X, y0 + 0.2, PLATE.top - 0.1], [sd * X, -e, foot]], [sd, 0, 0], [0.08, 0.08, 0.6, 0.3]);
  into.bevel.push(k.geometry());
  const box = (x, a, z, r) => densify(roundCorners([[-x, a, r, 3], [x, a, r, 3], [x, z, r, 3], [-x, z, r, 3]]), 4, 0.05, 0.3);
  into.bevel.push(solid(put, box(X, y0, e, 0.12), low, PLATE.top, PLATE.rim, 'plan', { grey: (v) => lerp(0.08, 1, smooth((v - low) / (PLATE.top - 0.12 - low))) }));
  into.black.push(solid(put, box(X - 0.13, y0 + 0.02, e - 0.13, 0.08), PLATE.top - 0.05, PLATE.top + 0.02, 0.015, 'plan', { steps: 1 }));
  for (const line of sign()) into.brick.push(solid(put, line, PLATE.top - 0.02, PLATE.top + 0.02 + SIGN.rise, 0.03, 'plan', { steps: 2 }));
}

// ---------------------------------------------------------------------------------------------------------------------
// The inside

/** One wing and its end piece, for the 12 o'clock half. */
function wing(put, into, S, END) {
  // The end piece: a plate behind the two rows with a recess at the closing end, where the arms are hung [R].
  const cheek = bandWidth(S) / 2 - BAND.sideW + 0.18, a = S + HALF_SEAM, z = END - HALF_SEAM, r = 0.15;
  const line = roundCorners([[-cheek, a, r, 3], [cheek, a, r, 3], [cheek, z, r, 3], [SEAT.x, z, r, 3], [SEAT.x, END - SEAT.y, 0.3, 4], [-SEAT.x, END - SEAT.y, 0.3, 4], [-SEAT.x, z, r, 3], [-cheek, z, r, 3]]);
  into.satin.push(solid(put, densify(line, 1.2, 0.05, 0.2), SEAT.low, SEAT.out, 0.08, 'plan', { grey: (v) => lerp(1, 0.2, smooth((v - SEAT.low) / 0.6)), ends: [1, 0.2] }));
  into.polished.push(rod(put, END - HINGE, HINGE_V, 0.4, -SEAT.x - 0.2, SEAT.x + 0.2, 0.7));

  // The two arms: a bar of even thickness round this middle line, a round eye at each end.
  const h = THICK / 2, mid = (y) => lerp(HINGE_V, LAYER, smooth((y - RISE[0]) / (RISE[1] - RISE[0])));
  const ys = range(HINGE, REACH, Math.ceil((REACH - HINGE) / 0.35)), up = [], down = [];
  for (const y of ys) { const t = (mid(y + 0.01) - mid(y - 0.01)) / 0.02, l = Math.hypot(1, t); up.push([y - t / l * h, mid(y) + h / l]); down.push([y + t / l * h, mid(y) - h / l]); }
  const eye = (y, a0) => range(a0, a0 + Math.PI, 12).slice(1, -1).map(t => [y + h * Math.cos(t), mid(y) + h * Math.sin(t)]);
  const arm = [...down, ...eye(REACH, -Math.PI / 2), ...up.reverse(), ...eye(HINGE, Math.PI / 2)].map(([y, v]) => [END - y, v]);
  for (const sd of [-1, 1]) into.polished.push(solid(put, arm, ...ARM.map(x => sd * x).sort((p, q) => p - q), 0.16, 'side'));

  // The narrow frame between them, its two eyes on the block's hinge, and the far hinge that joins it to the arms.
  const y0 = ROLL.y + ROLL.r + 0.1, y1 = REACH - 0.2, F0 = FRAME, near = Math.min(F0.near, (y1 - y0) * 0.3), far = Math.min(F0.far, (y1 - y0) * 0.25);
  const arch = Math.min(F0.arch, (y1 - y0 - near - far) * 0.45), n = Math.max(2, Math.ceil((y1 - y0) / 0.6));
  const outer = rounded(F0.x, END - y1, END - y0, Math.min(F0.r, arch), n), inner = rounded(F0.x - F0.rail, END - y1 + far, END - y0 - near, arch, n);
  into.polished.push(openFrame(put, outer, inner, LAYER + h, LAYER - h, 0.16));
  into.polished.push(rod(put, END - REACH, LAYER, h, -F0.x, F0.x), rod(put, END - REACH, LAYER, 0.3, -ARM[1] - 0.05, ARM[1] + 0.05));
  const ear = [...range(-Math.PI / 2, Math.PI / 2, 10).map(t => [END - ROLL.y + ROLL.r * Math.cos(t), ROLL.v + ROLL.r * Math.sin(t)]), [END - y0 - 0.5, LAYER + 0.4], [END - y0 - 0.5, LAYER - 0.4]];
  for (const sd of [-1, 1]) into.polished.push(solid(put, densify(ear, 0.5, 0.05, 0.3), ...[ROLL.x + 0.07, F0.x].map(x => sd * x).sort((p, q) => p - q), 0.1, 'side'));
  into.polished.push(rod(put, END - ROLL.y, ROLL.v, ROLL.r, -ROLL.x, ROLL.x), rod(put, END - ROLL.y, ROLL.v, 0.25, -F0.x - 0.04, F0.x + 0.04));
}

/** The centre block and its two push tabs. No picture shows a mark on them, so they are plain. put here takes (x, y, v). */
function block(put, into) {
  // Its wrist side is an arc along the band, so the light runs from one end to the other. Each point carries its exact normal.
  const B = BLOCK, R = (B.y ** 2 + B.bow ** 2) / (2 * B.bow), cv = B.low - B.bow + R, r = 0.3, a = Math.asin((B.y - r) / (R - r)), q = 0.25;
  const arc = (y, v, rad, t0, t1, n) => range(t0, t1, n).map(t => [y + rad * Math.cos(t), v + rad * Math.sin(t), Math.cos(t), Math.sin(t)]);
  const half = Math.PI / 2, foot = cv - (R - r) * Math.cos(a);
  const line = [...arc(0, cv, R, -half - a, -half + a, 28), ...arc(B.y - r, foot, r, a - half, 0, 6).slice(1), ...arc(B.y - q, B.out - q, q, 0, half, 5), ...arc(q - B.y, B.out - q, q, half, 2 * half, 5), ...arc(r - B.y, foot, r, 2 * half, 3 * half - a, 6).slice(0, -1)];
  into.polished.push(solid(put, line, -B.x, B.x, 0.2, 'side'));
  into.polished.push(solid(put, roundCorners([[-ROLL.y, -2.15, 0], [ROLL.y, -2.15, 0], [ROLL.y, -1.75, 0], [-ROLL.y, -1.75, 0]]), -ROLL.x + 0.1, ROLL.x - 0.1, 0.02, 'side', { grey: () => 0.3, ends: [0.3, 0.3], steps: 1 }));   // it holds the two rolls
  const t = TAB, bent = ([x, y, v], [nx, ny, nv]) => {   // the arch, with the normals that go with it
    const f = t.arch / t.head ** 2, my = ny - 2 * f * y * nv, l = Math.hypot(nx, my, nv);
    return put([x, y, v + f * y * y], [nx / l, my / l, nv / l]);
  };
  for (const sd of [-1, 1]) {
    const nose = range(-1, 1, 24).slice(1, -1).map(u => [sd * (t.x1 - t.bow * u * u), u * t.head, 0]);
    const pts = [[sd * (B.x - 0.25), -t.neck, 0], [sd * t.x0, -t.neck, 0.35, 4], [sd * t.x0, -t.head, 0.35, 4], [sd * (t.x1 - t.bow), -t.head, 0.5, 6], ...nose, [sd * (t.x1 - t.bow), t.head, 0.5, 6], [sd * t.x0, t.head, 0.35, 4], [sd * t.x0, t.neck, 0.35, 4], [sd * (B.x - 0.25), t.neck, 0]];
    into.polished.push(solid(bent, densify(roundCorners(pts), 1.5, 0.05, 0.4), t.low, t.out, 0.3, 'plan', { rows: true, steps: 5 }));
  }
}

// ---------------------------------------------------------------------------------------------------------------------

export function buildClasp({ F = null, report = {} } = {}) {
  const group = new THREE.Group(), { L } = solveBand(), path = claspPath(L), S = path.N * P, END = S + BAND.head, warn = (text) => (report.warnings ??= []).push(`clasp: ${text}`);
  group.name = 'clasp';

  // Everything the wings, the block and the plate are made of passes through here, so the room they take is measured, not assumed.
  let deepest = Infinity, nearest = -Infinity, highest = -Infinity;
  const put = ([x, s, v], [nx, ns, nv]) => {
    const { N } = path.at(s), w = path.point(s, v);
    deepest = Math.min(deepest, v); highest = Math.max(highest, w[1]);
    if (s < S) nearest = Math.max(nearest, s < S - 0.06 ? v : -9);
    return { p: [x, w[0], w[1]], n: [nx, ns * N[1] + nv * N[0], -ns * N[0] + nv * N[1]] };
  };
  const z0 = path.point(END, 0)[1];
  const mid = ([x, y, v], [nx, ny, nv]) => { deepest = Math.min(deepest, v); highest = Math.max(highest, z0 - v); return { p: [x, y, z0 - v], n: [nx, ny, -nv] }; };

  const lists = () => ({ brick: [], bevel: [], side: [], polished: [], satin: [], black: [] });
  const half = lists(), once = lists();
  rows(path, half);
  darkness(put, half, S, END);
  wing(put, half, S, END);
  plate(mid, once);
  block(mid, once);

  // The black ground of the emblem: near black in the picture. Its own copy, freed below.
  const plain = F ? null : new THREE.MeshBasicMaterial({ vertexColors: true });
  const black = F ? new THREE.MeshPhysicalMaterial({ color: 0x08090a, metalness: 0, roughness: 0.32, envMapIntensity: 0.5 }) : null;
  const use = F ? { brick: F.brick, bevel: F.bevel, side: F.side, polished: F.clasp, satin: F.claspBrushed, black } : {};
  let triangles = 0;
  for (const name of Object.keys(half)) {
    const parts = [];
    if (half[name].length) { const g = merge(half[name]); parts.push(g, g?.clone().rotateZ(Math.PI)); }   // the 6 o'clock half: the same, turned
    parts.push(...once[name]);
    const g = parts.every(Boolean) ? merge(parts) : null;
    if (!g || !['position', 'normal', 'uv', 'color'].every(a => g.attributes[a] && g.attributes[a].array.every(Number.isFinite))) { warn(`the ${name} faces did not join, or hold a value that is not a number`); continue; }
    const m = new THREE.Mesh(g, use[name] || plain);
    m.name = `clasp ${name}`; m.castShadow = m.receiveShadow = true;
    group.add(m);
    triangles += g.index.count / 3;
  }

  // Checks.
  const jump = Math.max(...[UP, 0, -DOWN].map(v => { const a = path.point(S - 1e-6, v), b = path.point(S + 1e-6, v); return Math.hypot(a[0] - b[0], a[1] - b[1]); }));
  if (jump > 0.05) warn(`the rows jump ${jump.toFixed(3)} at pin N, over 0.05`);
  if (deepest < -DEEPEST) warn(`something stands ${(-deepest - DOWN).toFixed(2)} inside the links' wrist side, over 1.6`);
  if (REACH > BAND.head && nearest > -DOWN - 0.05) warn(`a wing comes within ${(-DOWN - nearest).toFixed(3)} of the links, under 0.05`);
  if (highest > D.backZ - 5) warn(`the clasp comes within ${(D.backZ - highest).toFixed(1)} of the case back`);
  if (triangles > 90000) warn(`${triangles} triangles, over the 90,000 allowed`);
  report.clasp = { triangles, meshes: group.children.length, jumpAtPinN: +jump.toFixed(4), insideTheLinks: +(-deepest - DOWN).toFixed(3), wingToLinks: REACH > BAND.head ? +(-DOWN - nearest).toFixed(3) : null, toCaseBack: +(D.backZ - highest).toFixed(2) };
  return { group, dispose: () => { black?.dispose(); plain?.dispose(); } };
}

// The rubber and the webbing strap: two pieces, their keepers, holes and stitches. Where everything runs is strapband.js's; the buckle and
// the folding clasp are buckle.js's.
//
// A piece is drawn flat in its own (x, s, h): x across, s along from the lugs, h outward from the inside face; map() lays it on the loop.
//   rubber   smooth shoulders with a facet that grows from the lugs, a sunken panel of molded canvas (every stitch is a real bump), a plain
//            strip with the holes down the middle of the long piece, H's and blocks in relief on the inside, corners cut away at the spring bar
//   webbing  a woven center of plump stitches, herringbone edges, doubled and sewn with two rows of thread at the lugs, melted round holes
// Meshes are named strap-...: the wrist view knows a strap by that, and slides the long piece through the buckle.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { solveStrap, checkStrap } from './strapband.js';
import { bricks } from './hbrick.js';
import { BANDS } from './models.js';

// Of this file, mm. [R] work/weaves.png, work/inside-rub.png, work/undersides.png (the maker's pictures); [E] estimate.
const FACET = [2.7, 1.0], FACET_S = [4.5, 15];      // [R] the facet's width and drop, and where it grows to that
const SOFT = 0.3;                                   // [E] the round at the inside edge
const TAB = { s: 4.4, x: 7.3, h: 1.9 };             // [R] the corners cut away underneath, where the spring bar's ends are
const BORDER = 1.5, RELIEF = 0.3, RELIEF0 = 7;      // [R] the plain edge round the H's, [E] their height, [R] where they begin
const STITCH = { rubber: { a: 0.94, r: 1.2, H: 0.52, sink: 0.56, rx: 0.68, rs: 0.68, wild: 0.8, joint: [9, 0.62, 0.55] }, webbing: { a: 1.04, r: 0.92, H: 0.56, sink: 0.48, rx: 0.74, rs: 0.76, wild: 0.35, joint: [0.24, 9, 0.5] } };   // [R] half a step across, a row along; the rubber's off 402990WW00_detail_wm_104 (60 px/mm)
const STRIP = 1.95, TIP_R = 3.6;                    // [R] half the plain strip with the holes; [E] the tip's corners
const SEW = { at: [4.5, 6.4], len: 2.0, gap: 0.35, r: 0.17 };   // [R] the two rows of thread, 052 px/mm

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); }, mix = (a, b, t) => a + (b - a) * t;
const span = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const hash = (i, j, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };

/** Surfaces gathered into one mesh. Each is a grid of world points with smooth normals, turned to face `out`. */
class Skin {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; }
  /** at(i, j) -> world point; out(i, j) -> any vector on the side it faces; uv(i, j); shade(i, j) 0..1. closed: j runs round. */
  grid(ni, nj, at, out, uv, shade = () => 1, closed = false) {
    const P = Array.from({ length: ni }, (_, i) => Array.from({ length: nj }, (_, j) => at(i, j))), base = this.p.length / 3;
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    let vote = 0; const N = [];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      const j0 = closed ? (j - 1 + nj) % nj : Math.max(0, j - 1), j1 = closed ? (j + 1) % nj : Math.min(nj - 1, j + 1);
      const n = cross(sub(P[Math.min(ni - 1, i + 1)][j], P[Math.max(0, i - 1)][j]), sub(P[i][j1], P[i][j0])), l = Math.hypot(...n) || 1, o = out(i, j);
      n[0] /= l; n[1] /= l; n[2] /= l; N.push(n); vote += Math.sign(n[0] * o[0] + n[1] * o[1] + n[2] * o[2]);
    }
    const s = vote < 0 ? -1 : 1;
    for (let i = 0, k = 0; i < ni; i++) for (let j = 0; j < nj; j++, k++) { const v = shade(i, j); this.p.push(...P[i][j]); this.n.push(N[k][0] * s, N[k][1] * s, N[k][2] * s); this.t.push(...uv(i, j)); this.c.push(v, v, v); }
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < (closed ? nj : nj - 1); j++) {
      const a = base + i * nj + j, b = base + (i + 1) * nj + j, c = base + (i + 1) * nj + (j + 1) % nj, d = base + i * nj + (j + 1) % nj;
      if (s > 0) this.i.push(a, b, c, a, c, d); else this.i.push(a, c, b, a, d, c);
    }
  }
  /** Holds all of it together with empty triangles. The wrist and the hand view move whatever shares corners, and would take the tall wall of a hole,
   *  a piece of its own, for a keeper. */
  tie() {
    const n = this.p.length / 3, first = new Map(), root = Array.from({ length: n }, (_, i) => { const k = `${Math.round(this.p[3 * i] * 500)},${Math.round(this.p[3 * i + 1] * 500)},${Math.round(this.p[3 * i + 2] * 500)}`; if (!first.has(k)) first.set(k, i); return first.get(k); });
    const find = (k) => { while (root[k] !== k) k = root[k] = root[root[k]]; return k; };
    for (let k = 0; k < this.i.length; k += 3) { root[find(this.i[k + 1])] = find(this.i[k]); root[find(this.i[k + 2])] = find(this.i[k]); }
    for (let k = 1; k < n; k++) if (find(k) !== find(0)) { root[find(k)] = find(0); this.i.push(0, k, k); }
    return this;
  }
  mesh(material, name, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}

/** A tile painted by height(u, v) (0..1, seamless), as a normal map; `deep` is how steep it reads. */
function reliefMap(size, height, deep, aniso = 8) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), im = g.createImageData(size, size), H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = height(x / size, y / size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const w = (a, b) => H[((b + size) % size) * size + (a + size) % size], dx = (w(x - 1, y) - w(x + 1, y)) * deep, dy = (w(x, y + 1) - w(x, y - 1)) * deep, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    im.data[k] = 128 + 127 * dx / l; im.data[k + 1] = 128 + 127 * dy / l; im.data[k + 2] = 128 + 127 / l; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
/** The same tile as a gray to lay over the color: `low` in the hollows, white on top. */
function toneMap(size, height, low, aniso = 8) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), im = g.createImageData(size, size);
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 4) { im.data[k] = im.data[k + 1] = im.data[k + 2] = 255 * (low + (1 - low) * Math.min(1, height(x / size, y / size) * 1.15)); im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
/** Seamless noise of a few sizes, 0..1. */
function noise(seed, cells) {
  const at = (n, i, j) => hash(((i % n) + n) % n, ((j % n) + n) % n, seed + n);
  return (u, v) => { let s = 0, w = 0; for (const [n, a] of cells) { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j); s += a * mix(mix(at(n, i, j), at(n, i + 1, j), f), mix(at(n, i, j + 1), at(n, i + 1, j + 1), f), g); w += a; } return s / w; };
}
/** The molded threads: ribs along each stitch, leaning a little, and ribs across in the gaps between them. A tile holds two rows of two. */
const ribs = (u, v) => {
  const { a, r, rx } = STITCH.rubber, s = u * 2 * r, x = v * 2 * a, near = (t, c, p) => t - c - p * Math.round((t - c) / p);
  const on = [[0, 0], [a, r]].map(([cx, cs]) => [near(x, cx, 2 * a), near(s, cs, 2 * r)]).sort((p, q) => Math.hypot(p[0] / a, p[1] / r) - Math.hypot(q[0] / a, q[1] / r))[0];
  const inn = smooth((rx * 0.98 - Math.abs(on[0])) / 0.08) * smooth((r / 2 + 0.05 - Math.abs(on[1])) / 0.08);
  return mix(0.5 + 0.5 * Math.cos(2 * Math.PI * near(s, 0, r) / (r / 5)), 0.5 + 0.5 * Math.cos(2 * Math.PI * (on[0] + 0.42 * on[1]) / 0.15), inn);
};
const RUB_TILE = 6, WEB_TILE = 4.8, EDGE_TILE = 4.8;   // mm a tile covers

/** One piece on the loop. map(x, s, h) -> world; out(x, s, dx, ds, dh) -> a world direction. */
function piece(S, long) {
  const { half } = S, len = long ? S.lenLong : S.lenShort, u = (s) => (long ? 2 * half - s : s);
  const lean = Math.tan(-S.o.heading0);   // the end stands upright against the case though the strap leaves it at a slope
  const map = (x, s, h) => { const q = u(s < 6 ? s - h * lean * (1 - s / 6) : s), p = S.at(q, h + (long ? S.lift(q) : 0)); return [long ? -x : x, p[0], p[1]]; };
  const out = (x, s, dx, ds, dh) => { const f = S.frame(u(s)), w = long ? -ds : ds; return [long ? -dx : dx, f.ny * dh + f.ty * w, f.nz * dh + f.tz * w]; };
  const T = (s) => S.thick(s), w = (s) => { const t = long ? Math.max(0, s - (len - T(len) / 2 - TIP_R)) : 0; return S.width(s) / 2 - (TIP_R - Math.sqrt(Math.max(0, TIP_R ** 2 - Math.min(TIP_R, t) ** 2))); };
  return { S, long, len, end: len - T(len) / 2, map, out, T, w, p: (s) => S.panel(s) / 2, holes: long ? S.holes : [] };
}
/** The ends of a run of rows with holes in it: rows between, and one square cell round each. */
const between = (a, b, holes, half) => { const cut = holes.filter((s) => s - half > a && s + half < b).sort((x, y) => x - y), out = []; let from = a; for (const s of cut) { if (s - half - from > 0.02) out.push([from, s - half]); from = s + half; } out.push([from, b]); return { runs: out, cut }; };

/** Stitches of a weave as heights over the panel: each a plump bump with its neighbors half a step on in the next row, thin threads joining them. */
function stitches(o) {
  const { a, r, rx, rs, wild, joint: [jw, jl, jh] } = o;      // joint: the thread between stitches, half its width across and along, and its height
  return (x, s) => {
    let most = 0; const row = Math.round(s / r);
    for (let k = row - 1; k <= row + 1; k++) {
      const off = ((k % 2) + 2) % 2 * a, i = Math.round((x - off) / (2 * a)), jx = (hash(i, k) - 0.5) * 0.22 * wild, js = (hash(i, k, 1) - 0.5) * 0.2 * wild, big = 1 - 0.16 * wild * hash(i, k, 2);
      const dx = (x - off - i * 2 * a - jx) / (rx * big), ds = (s - k * r - js + dx * 0.05 * wild) / (rs * big), q = 1 - Math.abs(dx) ** 2.3 - Math.abs(ds) ** 2.3;
      if (q > 0) most = Math.max(most, Math.sqrt(q) * (0.86 + 0.14 * hash(i, k, 3)));
      const e = 1 - Math.min(1, Math.abs((s - k * r) / jl)) ** 2 - Math.min(1, Math.abs((x - off - i * 2 * a) / jw)) ** 2; if (e > 0) most = Math.max(most, jh * Math.sqrt(e));   // the thread between two of them
    }
    return most;
  };
}

/** The panel's top with its holes: columns from x0 to x1, as heights top(x, s). */
function panel(skin, P, xs, rows, top, uv, shade) {
  skin.grid(rows.length, xs.length, (i, j) => P.map(xs[j], rows[i], top(xs[j], rows[i])), (i, j) => P.out(xs[j], rows[i], 0, 0, 1), (i, j) => uv(xs[j], rows[i]), (i, j) => shade(xs[j], rows[i]));
}
/** A square cell of half-width q round a hole: the face at height top (up 1) or inside (up -1), and optionally the hole's wall. square: 0 round .. 1 square. */
function holeCell(skin, P, sc, q, r, square, top, up, uv, shade, wall) {
  // a whole step falls on each corner of the cell, so that it meets the rows beside it
  const N = 40, dir = (j) => { const a = j / N * 2 * Math.PI; return [Math.cos(a), Math.sin(a)]; };
  const hole = (j) => { const [c, s] = dir(j), n = 2 + 4 * square, l = r / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n); return [c * l, s * l]; }, box = (j) => { const [c, s] = dir(j), l = q / Math.max(Math.abs(c), Math.abs(s)); return [c * l, s * l]; };
  const at = (i, j) => { const a = hole(j), b = box(j), t = [0, 0.1, 0.4, 1][i]; return [mix(a[0], b[0], t), sc + mix(a[1], b[1], t)]; }, lip = (i) => (i === 0 ? -0.12 * up : 0);
  skin.grid(4, N, (i, j) => { const [x, s] = at(i, j); return P.map(x, s, top(x, s) + lip(i)); }, (i, j) => P.out(...at(i, j), 0, 0, up), (i, j) => uv(...at(i, j)), (i, j) => shade(...at(i, j)), true);
  if (wall) skin.grid(2, N, (i, j) => { const [x, s] = at(0, j); return P.map(x, s, i ? wall(x, s) : top(x, s) - 0.12 * up); }, (i, j) => { const [x, s] = at(0, j); return P.out(x, s, -x, sc - s, 0); }, (i, j) => uv(...at(0, j)), () => 0.45, true);
}
/** A round nose closing the piece's end: the top turns over into the inside. */
function nose(skin, P, uv, shade = 0.9) {
  const R = P.T(P.len) / 2, w = P.w(P.end), n = 10, xs = span(-w, w, 2);
  const pt = (i, j) => { const a = Math.PI * i / n; return [xs[j], P.end + R * Math.sin(a), R + R * Math.cos(a)]; };
  skin.grid(n + 1, xs.length, (i, j) => P.map(...pt(i, j)), (i, j) => { const a = Math.PI * i / n; return P.out(xs[j], P.end, 0, Math.sin(a), Math.cos(a)); }, (i, j) => uv(xs[j], pt(i, j)[1]), () => shade);
  for (const m of [-1, 1]) skin.grid(2, n + 1, (i, j) => { const a = Math.PI * j / n; return P.map(m * w, P.end + i * R * Math.sin(a), R + (i ? R * Math.cos(a) : 0) + (i ? 0 : 0)); }, () => P.out(m * w, P.end, m, 0, 0), (i, j) => uv(m * w, P.end), () => shade);
}

function rubberPiece(P) {
  const k = new Skin(), cloth = new Skin(), o = STITCH.rubber, bump = stitches(o), uv = (x, s) => [s / RUB_TILE, x / RUB_TILE], uvC = (x, s) => [s / (2 * o.r), x / (2 * o.a)], { T, w, p, map, out, end, long, holes } = P, one = () => 1;
  const p0 = P.S.o.panel0, p1 = long ? end - 3.2 : end - 3, grow = (s) => smooth((s - FACET_S[0]) / (FACET_S[1] - FACET_S[0])), f = (s) => mix(0.32, FACET[0], grow(s)), d = (s) => mix(0.3, FACET[1], grow(s));
  const rows = [...new Set([...span(0, p0, 0.5), ...span(p0, 16, 0.6), ...span(16, p1, 1.4), ...span(p1, end, 0.5)])];
  const run = (from, to, a, b, n, dirs, shade = one, list = rows) => {      // between two lines across the section, both given as (s) -> [x, h]
    const rr = list.filter((s) => s >= from - 1e-6 && s <= to + 1e-6); if (rr[0] > from) rr.unshift(from); if (rr[rr.length - 1] < to) rr.push(to);
    for (const m of [-1, 1]) k.grid(rr.length, n + 1, (i, j) => { const A = a(rr[i]), B = b(rr[i]), t = j / n; return map(m * mix(A[0], B[0], t), rr[i], mix(A[1], B[1], t)); }, (i) => out(0, rr[i], m * dirs[0], 0, dirs[1]),
      (i, j) => uv(m * mix(a(rr[i])[0], b(rr[i])[0], j / n) + mix(a(rr[i])[1], b(rr[i])[1], j / n), rr[i]), (i, j) => shade(rr[i], j / n));
  };
  // shoulder, facet, flank, the soft inside edge, the plain border inside; the corners are cut away underneath beside the case
  run(0, end, (s) => [p(s), T(s)], (s) => [w(s) - f(s), T(s)], 2, [0, 1]);
  run(0, end, (s) => [w(s) - f(s), T(s)], (s) => [w(s), T(s) - d(s)], 2, [0.4, 1]);
  run(TAB.s, end, (s) => [w(s), T(s) - d(s)], (s) => [w(s), SOFT], 2, [1, 0]);
  run(TAB.s, end, (s) => [w(s), SOFT], (s) => [w(s) - SOFT, 0], 1, [1, -1]);
  const q = (s) => w(s) - BORDER;
  run(TAB.s, end, (s) => [w(s) - SOFT, 0], (s) => [q(s), 0], 1, [0, -1]);
  run(0, TAB.s, (s) => [w(s), T(s) - d(s)], (s) => [w(s), TAB.h], 2, [1, 0]);
  run(0, TAB.s, (s) => [w(s), TAB.h], () => [TAB.x, TAB.h], 1, [0, -1], () => 0.7);
  run(0, TAB.s, () => [TAB.x, TAB.h], () => [TAB.x, 0], 1, [1, 0], () => 0.8);
  for (const m of [-1, 1]) k.grid(2, 2, (i, j) => map(m * (i ? w(TAB.s) : TAB.x), TAB.s, j ? TAB.h : 0), () => out(0, TAB.s, 0, -1, 0), (i, j) => uv(i, j), () => 0.75);
  const side = [[-TAB.x, 0], [TAB.x, 0]]; k.grid(2, 2, (i, j) => map(side[i][0], 0, j ? T(0) : 0), () => out(0, 0, 0, -1, 0), (i, j) => uv(i, j), () => 0.6);   // the end against the case
  const ear = [[TAB.x, T(0)], [w(0) - f(0), T(0)], [w(0), T(0) - d(0)]]; for (const m of [-1, 1]) k.grid(3, 2, (i, j) => map(m * ear[i][0], 0, j ? ear[i][1] : TAB.h), () => out(0, 0, 0, -1, 0), (i, j) => uv(i, j), () => 0.6);   // and over the cut corners
  // the smooth top before and after the panel
  const flat = (a, b, sh = one) => { const rr = span(a, b, 0.5), xs = [-1, -0.5, 0, 0.5, 1]; k.grid(rr.length, 5, (i, j) => map(xs[j] * p(rr[i]), rr[i], T(rr[i])), (i) => out(0, rr[i], 0, 0, 1), (i, j) => uv(xs[j] * p(rr[i]), rr[i]), sh); };
  flat(0, p0); flat(p1, end);
  // the panel: a floor below the shoulders with the canvas on it, walls round it, and on the long piece the plain strip with the holes
  const z0 = long ? holes[holes.length - 1] - 5 : 1e9, z1 = long ? holes[0] + 3.2 : -1, inStrip = (s) => s > z0 && s < z1;
  const top = (x, s) => { const e = Math.min(1, (p(s) - Math.abs(x)) / 0.12, (s - p0) / 0.12, (p1 - s) / 0.12, inStrip(s) || long && s > z0 - 0.15 && s < z1 + 0.15 ? Math.max((Math.abs(x) - STRIP) / 0.12, (z0 - s) / 0.12, (s - z1) / 0.12) : 1); return T(s) - o.sink * Math.max(0, e) + o.H * bump(x, s) * Math.max(0, Math.min(1, e)); };
  const dark = (x, s) => { const e = Math.min(1, (p(s) - Math.abs(x)) / 0.12, (s - p0) / 0.12, (p1 - s) / 0.12); return e <= 0 ? 1 : 0.24 + 0.76 * Math.min(1, bump(x, s) * 1.15) ** 1.3; };
  const cols = (from, to) => { const out_ = [from, from + 0.12]; for (let i = Math.ceil((from + 0.3) / (o.a / 5)); i * o.a / 5 < to - 0.3; i++) out_.push(i * o.a / 5); return [...out_, to - 0.12, to]; };
  const lines = (from, to) => { const l = [from, from + 0.12]; for (let i = Math.ceil((from + 0.2) / (o.r / 5)); i * o.r / 5 < to - 0.2; i++) l.push(i * o.r / 5); return [...l, to - 0.12, to]; };
  const field = (from, to, x0, x1) => {   // the panel narrows, so its columns are drawn in with it
    const rr = lines(from, to), pm = p(from), xs = cols(x0, x1), sx = (x, s) => (Math.abs(Math.abs(x) - pm) < 0.2 ? Math.sign(x) * (p(s) - (pm - Math.abs(x))) : Math.sign(x) * Math.min(Math.abs(x), p(s) - 0.12));
    cloth.grid(rr.length, xs.length, (i, j) => { const x = sx(xs[j], rr[i]); return map(x, rr[i], top(x, rr[i])); }, (i, j) => out(xs[j], rr[i], 0, 0, 1), (i, j) => uvC(sx(xs[j], rr[i]), rr[i]), (i, j) => dark(sx(xs[j], rr[i]), rr[i]));
  };
  if (!long) field(p0, p1, -p(p0), p(p0));
  else {
    field(p0, z0, -p(p0), p(p0)); field(z1, p1, -p(z1), p(z1));
    field(z0, z1, -p(z0), -STRIP); field(z0, z1, STRIP, p(z0));
    const { runs, cut } = between(z0, z1, holes, STRIP), t = (x, s) => T(s);
    for (const [a, b] of runs) panel(k, P, [-STRIP, 0, STRIP], span(a, b, 1), t, uv, one);
    for (const s of cut) holeCell(k, P, s, STRIP, P.S.o.holeR, 1, t, 1, uv, one, () => 0);
  }
  // inside: low ground with the H's and blocks standing on it, up to the level of the border; plain at both ends and round the holes
  const r1 = end - (long ? 5 : 3), low = RELIEF, h0 = long ? z0 : 1e9, h1 = long ? z1 : -1, plain = (a, b, x0, x1, h, sh) => { const rr = span(a, b, 1.5); for (const m of x0 ? [-1, 1] : [1]) k.grid(rr.length, 3, (i, j) => { const hi = x1(rr[i]), lo = x0 || -hi; return map(m * mix(lo, hi, j / 2), rr[i], h); }, (i) => out(0, rr[i], 0, 0, -1), (i, j) => uv(j, rr[i]), () => sh); };
  plain(TAB.s, RELIEF0, 0, q, 0, 1); plain(0, TAB.s, 0, () => TAB.x, 0, 1); plain(r1, end, 0, q, 0, 1);
  const lowRun = (a, b, x0) => { if (b > a) plain(a, b, x0, q, low, 0.55); };
  if (!long) lowRun(RELIEF0, r1, 0);
  else {
    lowRun(RELIEF0, h0, 0); lowRun(h1, r1, 0); lowRun(h0, h1, STRIP);
    const { runs, cut } = between(h0, h1, holes, STRIP);
    for (const [a, b] of runs) { const rr = span(a, b, 1); k.grid(rr.length, 3, (i, j) => map((j - 1) * STRIP, rr[i], 0), (i) => out(0, rr[i], 0, 0, -1), (i, j) => uv(j, rr[i])); }
    for (const s of cut) holeCell(k, P, s, STRIP, P.S.o.holeR, 1, () => 0, -1, uv, one, null);
    for (const m of [-1, 1]) { const rr = span(h0, h1, 1.5); k.grid(rr.length, 2, (i, j) => map(m * STRIP, rr[i], j * low), (i) => out(0, rr[i], m, 0, 0), (i, j) => uv(j, rr[i]), () => 0.7); }
    for (const s of [h0, h1]) k.grid(2, 2, (i, j) => map((i * 2 - 1) * STRIP, s, j * low), () => out(0, s, 0, s === h0 ? -1 : 1, 0), (i, j) => uv(i, j), () => 0.7);
  }
  for (const m of [-1, 1]) { const rr = span(RELIEF0, r1, 1.5); k.grid(rr.length, 2, (i, j) => map(m * q(rr[i]), rr[i], j * low), (i) => out(0, rr[i], -m, 0, 0), (i, j) => uv(j, rr[i]), () => 0.7); }
  for (const [s, way] of [[RELIEF0, 1], [r1, -1]]) k.grid(2, 2, (i, j) => map((i * 2 - 1) * q(s), s, j * low), () => out(0, s, 0, way, 0), (i, j) => uv(i, j), () => 0.7);
  const free = (r) => !(long && r[3] > h0 && r[1] < h1 && r[0] < STRIP && r[2] > -STRIP), e = 0.09;
  for (const b of bricks(q(r1) - 0.25, RELIEF0 + 0.3, r1 - 0.3)) for (const r of b.rects) {
    if (!free(r)) continue;
    const n = b.kind === 'H' && r[3] - r[1] > 3 ? 5 : 3, ring = (g, h) => { const pts = [], [a, c, b2, d2] = [r[0] + g, r[1] + g, r[2] - g, r[3] - g]; for (const s of span(c, d2, (d2 - c) / n)) pts.push([a, s, h]); for (const s of span(c, d2, (d2 - c) / n).reverse()) pts.push([b2, s, h]); return pts; };
    const lo = ring(0, low + 0.02), hi = ring(e, 0), ss = span(r[1] + e, r[3] - e, (r[3] - r[1] - 2 * e) / n);
    k.grid(2, lo.length, (i, j) => map(...(i ? hi : lo)[j]), (i, j) => { const c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], z = lo[j]; return out(...c, z[0] - c[0], z[1] - c[1], -0.3); }, (i, j) => uv(j, i), (i) => (i ? 1 : 0.6), true);
    k.grid(ss.length, 2, (i, j) => map(j ? r[2] - e : r[0] + e, ss[i], 0), (i) => out(0, ss[i], 0, 0, -1), (i, j) => uv(j ? r[2] : r[0], ss[i]));
  }
  nose(k, P, uv);
  return { k, cloth };
}

function webbingPiece(P) {
  const mid = new Skin(), edge = new Skin(), o = STITCH.webbing, bump = stitches(o), { T, w, p, map, out, end, long, holes } = P;
  const uvM = (x, s) => [x / WEB_TILE, s / WEB_TILE], uvE = (x, s) => [Math.abs(x) / EDGE_TILE, s / EDGE_TILE], Q = 1.5;
  const melt = (x, s) => { let m = 1; for (const c of holes) m = Math.min(m, smooth((Math.hypot(x, s - c) - P.S.o.holeR - 0.12) / 0.5)); return m; };
  const pinch = (s) => { let m = 0; for (const c of SEW.at) m = Math.max(m, 1 - smooth(Math.abs(s - c) / 0.7)); return m; };   // the thread pulls the cloth in
  const top = (x, s) => T(s) - o.sink * (1 - bump(x, s) * o.H / o.sink) * melt(x, s) - 0.16 * pinch(s) - (1 - melt(x, s)) * 0.3, dark = (x, s) => 0.2 + 0.8 * Math.min(1, bump(x, s) * 1.15) ** 1.4 * (0.5 + 0.5 * melt(x, s));
  const low = (s) => T(s) - o.sink - 0.5;      // under the lowest of the center's cloth
  const lines = (from, to) => { const l = [from]; for (let i = Math.ceil((from + 0.08) / (o.r / 5)); i * o.r / 5 < to - 0.08; i++) l.push(i * o.r / 5); return [...l, to]; }, xs = []; for (let i = -Math.floor(p(0) / (o.a / 5)); i <= Math.floor(p(0) / (o.a / 5)); i++) xs.push(i * o.a / 5);
  const at = (x, s) => x * p(s) / p(0), put = (list, rr) => panel(mid, P, list, rr, (x, s) => top(at(x, s), s), uvM, (x, s) => dark(at(x, s), s));
  if (!long) put(xs, lines(0, end));
  else {
    put([...xs.filter((x) => x < -Q - 0.05), -Q], lines(0, end)); put([Q, ...xs.filter((x) => x > Q + 0.05)], lines(0, end));
    const { runs, cut } = between(0, end, holes, Q), inner = [-Q, ...xs.filter((x) => Math.abs(x) < Q - 0.05), Q];
    for (const [a, b] of runs) put(inner, lines(a, b));
    for (const s of cut) { holeCell(mid, P, s, Q, P.S.o.holeR, 0, (x, q) => top(at(x, q), q), 1, uvM, (x, q) => dark(x, q) * 0.8, () => 0.1); holeCell(mid, P, s, Q + 0.35, P.S.o.holeR + 0.05, 0, (x, q) => low(q), 1, uvM, () => 0.25, null); }
  }
  // herringbone edges: from the center's side over a rounded selvedge to the inside
  const X = xs[xs.length - 1], rr = [...new Set([...span(0, 9, 0.5), ...span(9, end, 1.2)])], sec = (s) => { const W = w(s), t = T(s) - 0.12 - 0.16 * pinch(s), r = Math.min(0.95, t / 2), l = [[X - 0.7, low(s)], [X, t], [mix(X, W - r, 0.5), t + 0.04], [W - r, t]]; for (let i = 1; i <= 8; i++) { const a = Math.PI * i / 8; l.push([W - r + r * Math.sin(a), t / 2 + t / 2 * Math.cos(a)]); } return l; };
  for (const m of [-1, 1]) edge.grid(rr.length, 12, (i, j) => { const [x, h] = sec(rr[i])[j]; return map(m * x, rr[i], h); }, (i, j) => { const [x, h] = sec(rr[i])[j]; return out(0, rr[i], m * Math.max(0, x - X - 1.5), 0, h - T(rr[i]) / 2); }, (i, j) => { const l = sec(rr[i]); let a = X; for (let q = 1; q <= j; q++) a += Math.hypot(l[q][0] - l[q - 1][0], l[q][1] - l[q - 1][1]); return uvE(a, rr[i]); }, (i, j) => (j === 0 ? 0.25 : j > 8 ? 0.8 : 1));
  const xi = (s) => w(s) - Math.min(0.95, T(s) / 2);
  const inside = (a, b, list) => { const r2 = span(a, b, 1.2); edge.grid(r2.length, list.length, (i, j) => map(list[j] === null ? 0 : list[j] * (Math.abs(list[j]) > 2 ? xi(r2[i]) / xi(0) : 1), r2[i], 0), (i) => out(0, r2[i], 0, 0, -1), (i, j) => uvE(list[j] + 20, r2[i]), () => 0.8); };
  if (!long) inside(0, end, [-xi(0), 0, xi(0)]);
  else {
    inside(0, end, [-xi(0), -Q]); inside(0, end, [Q, xi(0)]);
    const { runs, cut } = between(0, end, holes, Q); for (const [a, b] of runs) inside(a, b, [-Q, Q]);
    for (const s of cut) holeCell(edge, P, s, Q, P.S.o.holeR, 0, () => 0, -1, uvE, () => 0.7, null);
  }
  // the end against the case, closed from the inside up to the cloth
  const cut0 = xs.map((x) => [x, 0, top(x, 0)]); mid.grid(cut0.length, 2, (i, j) => map(cut0[i][0], 0, cut0[i][j + 1]), () => out(0, 0, 0, -1, 0), (i, j) => uvM(cut0[i][0], j), () => 0.5);
  const rim = sec(0), t0 = T(0) - 0.12, ends = rim.slice(1, 8).map(([x, h], i) => [x, i < 2 ? 0 : t0 - h, h]); for (const m of [-1, 1]) edge.grid(ends.length, 2, (i, j) => map(m * ends[i][0], 0, ends[i][j + 1]), () => out(0, 0, 0, -1, 0), (i, j) => uvE(ends[i][0], j), () => 0.5);
  nose(edge, P, uvE, 0.8);
  // the thread: rows of short stitches across, each a little rope lying in its own dip
  // They lie on the cloth: over the plump center, and lower along the edges, which round down to the sides.
  const flatEdge = (x, s) => { const l = sec(s), a = Math.abs(x); for (let q = 2; q < l.length; q++) if (a <= l[q][0]) return mix(l[q - 1][1], l[q][1], Math.max(0, Math.min(1, (a - l[q - 1][0]) / (l[q][0] - l[q - 1][0] || 1)))); return l[l.length - 1][1] / 2; };
  const lie = (x, c, up) => { const k = smooth((Math.abs(x) - X + 0.5) / 0.7); return mix(T(c) - 0.12 + 0.28 * up, flatEdge(x, c) - 0.12 + 0.24 * up, k); };
  const sew = new Skin(), W = w(5) - 0.6, n = Math.round(2 * W / (SEW.len + SEW.gap)), step = 2 * W / n;
  for (const c of SEW.at) for (let i = 0; i < n; i++) {
    const x0 = -W + i * step + SEW.gap / 2, l = step - SEW.gap, ds = (hash(i, c * 10) - 0.5) * 0.3, N = 17, K = 12;
    const line = (t) => { const x = x0 + l * t; return [x, c + ds * (t - 0.5), lie(x, c, Math.sin(Math.PI * t) ** 0.6)]; };
    sew.grid(N, K, (a, b) => { const t = a / (N - 1), q = line(t), f = 2 * Math.PI * b / K + t * 5, r = SEW.r * (1 + 0.18 * Math.cos(2 * f)) * (a === 0 || a === N - 1 ? 0.04 : a === 1 || a === N - 2 ? 0.75 : 1); return map(q[0], q[1] + r * Math.cos(f), q[2] + r * Math.sin(f)); }, (a, b) => { const t = a / (N - 1), f = 2 * Math.PI * b / K + t * 5; return out(0, c, 0, Math.cos(f), Math.sin(f)); }, (a, b) => [a, b], () => 1, true);
  }
  return { mid, edge, sew };
}

/** A keeper: a band round both layers. bevel: how much of its top corners is cut away. */
function keeper(skin, S, K, bevel, uvTile) {
  const X = K.x, t = K.t, r = 0.28, o = [];                 // its outline seen along the strap, (x, h), clockwise from the lower right
  const ring = (g) => { const x = X + g, lo = K.h0 - g * 0.85, hi = K.h1 + g, b = bevel + g * 0.3, c = 0.5 + g * 0.4; return [[x - c, lo], [x, lo + c], [x, hi - b * 0.62], [x - b * 1.5, hi], [-x + b * 1.5, hi], [-x, hi - b * 0.62], [-x, lo + c], [-x + c, lo]]; };
  const dense = (pts) => pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)); return Array.from({ length: n }, (_, k) => [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); });
  const inner = dense(ring(0)), at = (g) => { const R = ring(g), B = ring(0), out = []; B.forEach((a, i) => { const b = B[(i + 1) % B.length], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)), c = R[i], d = R[(i + 1) % R.length]; for (let k = 0; k < n; k++) out.push([mix(c[0], d[0], k / n), mix(c[1], d[1], k / n)]); }); return out; };
  const w = K.w / 2, sec = [[-w, 0], [-w, t - r], [-w + r * 0.3, t - r * 0.3], [-w + r, t], [0, t + 0.06], [w - r, t], [w - r * 0.3, t - r * 0.3], [w, t - r], [w, 0]];
  const L = sec.map(([, g]) => at(g)), pt = (i, j) => { const [x, h] = L[i][j], p = S.at(K.u + sec[i][0], h); return [x, p[0], p[1]]; }, mid = (K.h0 + K.h1) / 2, m = inner.length;
  skin.grid(sec.length, m, pt, (i, j) => { const f = S.frame(K.u + sec[i][0]), [x, h] = L[i][j], s = Math.sign(sec[i][0]) * (i < 2 || i > 6 ? 30 : 0); return [x * 0.4, f.ny * (h - mid) + f.ty * s, f.nz * (h - mid) + f.tz * s]; }, (i, j) => [sec[i][0] / uvTile, j * 1.2 / uvTile], (i) => (i === 0 || i === 8 ? 0.6 : 1), true);
  skin.grid(2, m, (i, j) => pt(i ? 8 : 0, j), (i, j) => { const f = S.frame(K.u), [x, h] = L[0][j]; return [-x * 0.4, -f.ny * (h - mid), -f.nz * (h - mid)]; }, (i, j) => [i, j * 1.2 / uvTile], () => 0.5, true);
}

export function buildStrap({ M, look, report }) {
  const band = BANDS[look.band], { failures, solved: S, summary } = checkStrap(band.kind), group = new THREE.Group(), aniso = M.maxAniso || 8;
  if (report) { report.bracelet = summary; reportLoop(report, 'strap', failures); }
  const color = new THREE.Color(band.color);
  if (band.kind === 'rubber') {
    const black = color.r + color.g + color.b < 0.16;      // black and dark gray: not darkened, and given more of the display case's room, or they sink into its ground
    if (!black) color.multiplyScalar(0.84);      // the swatch's color is the strap as lit; in this light the maker's orange, (222, 106, 46), needs the paint that much darker
    const n = noise(3, [[16, 1], [48, 0.9], [120, 0.7]]);
    const mat = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.66, specularIntensity: 0.4, vertexColors: true, normalMap: reliefMap(512, n, 1.3, aniso), normalScale: new THREE.Vector2(0.5, 0.5) });
    if (black) mat.userData.sparkle = { strength: 1.1 };
    const lump = noise(5, [[9, 1], [22, 0.8], [56, 0.5]]), ribbed = mat.clone(); ribbed.normalMap = reliefMap(256, (u, v) => 0.35 * ribs(u, v) + 1.6 * lump(u, v), 4, aniso); ribbed.normalScale.setScalar(0.8);
    for (const long of [false, true]) { const w = rubberPiece(piece(S, long)), n = long ? 'strap-long' : 'strap-short'; group.add(w.k.tie().mesh(mat, n), w.cloth.tie().mesh(ribbed, `${n}, canvas`)); }
    const k = new Skin(); for (const K of S.keepers) keeper(k, S, K, 1.7, RUB_TILE); group.add(k.mesh(mat, 'strap-keepers'));
  } else {
    // filaments running along each stitch, and the edges' twill: short floats, each row a step further, leaning towards the center
    const fil = noise(9, [[64, 1]]), threads = (u, v) => 0.6 * hash(Math.floor(u * 64), 1) * Math.abs(Math.sin(Math.PI * u * 64)) + 0.4 * fil(u, v * 0.2);
    const twill = (u, v) => { const x = u * 12 + 4 * v, c = Math.floor(x), a = x - c, y = v * 2 + c * 0.25, b = y - Math.floor(y); return Math.sin(Math.PI * a) ** 0.6 * Math.min(1, 7 * Math.min(b, 1 - b)) ** 0.7 * 0.85 + 0.15 * hash(Math.floor(a * 8), ((c % 4) + 4) % 4); };
    const base = { color, metalness: 0, roughness: 0.4, specularIntensity: 1, sheen: 0.25, sheenRoughness: 0.5, sheenColor: color.clone().lerp(new THREE.Color(0xffffff), 0.12), vertexColors: true };
    const a = new THREE.MeshPhysicalMaterial({ ...base, normalMap: reliefMap(512, threads, 1.0, aniso) }), b = new THREE.MeshPhysicalMaterial({ ...base, normalMap: reliefMap(512, twill, 5, aniso), map: toneMap(256, twill, 0.3, aniso) }), c = new THREE.MeshPhysicalMaterial({ ...base, color: color.clone().lerp(new THREE.Color(0x3f468c), 0.2) });
    for (const long of [false, true]) { const w = webbingPiece(piece(S, long)), n = long ? 'strap-long' : 'strap-short'; group.add(w.mid.tie().mesh(a, n), w.edge.tie().mesh(b, `${n}, edge`), w.sew.mesh(c, `${n}, thread`)); }
    const k = new Skin(); for (const K of S.keepers) keeper(k, S, K, 0.8, EDGE_TILE); group.add(k.mesh(b, 'strap-keepers'));
  }
  return { group };
}

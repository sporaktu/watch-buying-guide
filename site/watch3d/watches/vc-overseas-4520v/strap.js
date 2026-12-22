// The Overseas's supplied straps, navy rubber and navy grained calfskin: two pieces, two keepers and the quick-release
// levers. Where everything runs is strapband.js's; the folding clasp is strapclasp.js's.
//
// A piece is drawn flat, in its own (x, s, h): x across, s along from the lugs, h outward; piece.map() lays each point on
// the loop. Its surface is a set of sheets swept between loops round its outline (inside edge, flank, border), a top cut
// to fit inside them, and a flat inside face. Holes are cut out of top and inside as true polygons.
//   rubber   a border slopes to the flank all round a sunken field; the field is rows of facets, each row a line of half
//            Maltese crosses. In a cell PITCH_X by PITCH_S the lines A (0, 0) and B (1/2, 1) are low, C (1/2, 0.3) and
//            P (0, 0.75) high, and flat triangles join them.
//   leather  one height field: a rounded edge, a dip along the stitching, a little padding; the pebble grain is a small
//            tiling normal map made here; the stitches are real twisted thread.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { solveStrap, checkStrap, smooth } from './strapband.js';
import { text, cross } from './engrave.js';
import { COL } from './finish.js';

// Of this file. [R] read off strap-rubber-blue.png / strap-leather-blue-buckle.png, [E] estimate, mm.
const PITCH_S = 2.86, PITCH_X = 2.36, ROW0 = 0.6; // [R] rows and crosses of the rubber; the second row starts at ROW0
const FIELD_LOW = 0.64, FIELD_HIGH = 0.06;         // [E] valleys and crests of the field under the border's inner edge
const BORDER_DROP = 0.8;                          // [E] how far the border falls to the flank
const BORDER = [[0, 1.17], [14, 1.6]];            // [R] its width, at the lugs and from there on
const WALL = 0.35, END_BAND = 0.25, TIP_BAND = 2.0; // [R]
const BOSS_R = 1.37;                              // [R] the plain ring round a hole
const FOOT = 0.3;                                 // [E] round from flank to inside face
const EDGE_R = 0.7;                               // [E] the calfskin's turned edge
const STITCH_IN = [[0, 2.4], [40, 2.0]], STITCH0 = 6, STITCH_PITCH = 3.45, STITCH_LEN = 2.6, THREAD = 0.29; // [R]
const GRAIN_TILE = 12;                            // mm to one repeat of the calfskin's grain
// Colours, set so that the `field` view of the page gives the medians sampled on the maker's worn pictures (48 61 81 for
// the rubber, 44 56 73 for the calfskin). The rubber's is multiplied by a tiling map of mean one half; the calfskin's map
// is dark (0.15) so that its glints can stand well above it, and its colour is tripled to match. GLOW is a trace
// of light of their own: what the room would throw into the shade under the wrist, which the studio leaves black.
const RUBBER = 0x3a4557, CALF = 0x223245, THREAD_COL = 0x434955, GLOW = [0.0085, 0.0082, 0.0085];
const PRESSED = 0x202a38;                         // the rubber where the pressed map, not the speckle, lies over it
// BAKED: the maker's picture is lit hard from one side, the studio is not, so each facet of the rubber's field carries its
// own tone in the vertex colours, the same way round on both pieces as in that picture. The darks are the bluer ones.
const TONE = { wedge: [2.1, 1.95, 1.75], lit: [2.4, 2.15, 1.85], mid: [1.1, 1.08, 1.05], half: [0.8, 0.84, 0.9], dark: [0.12, 0.17, 0.26], foot: [0.16, 0.21, 0.31] };
const PRESS_LEN = 72, PRESS_W = 24;               // the inside of the short piece covered by the pressed map

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crossP = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const line = (T, s) => { const t = clamp((s - T[0][0]) / (T[1][0] - T[0][0])); return mix(T[0][1], T[1][1], t); };

/** Triangles for one mesh: positions, normals and UVs, not indexed. */
export class Soup {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.tone = [1, 1, 1]; }
  /** a, b, c: world points; n: one normal or three; uv: three pairs. Wound to face the normals. */
  tri(a, b, c, n, uv) {
    const f = crossP(sub(b, a), sub(c, a));
    if (Math.hypot(...f) < 1e-7) return;
    const N = n && Array.isArray(n[0]) ? n : null, m = N ? [N[0][0] + N[1][0] + N[2][0], N[0][1] + N[1][1] + N[2][1], N[0][2] + N[1][2] + N[2][2]] : n || f;
    const back = dot(f, m) < 0, order = back ? [0, 2, 1] : [0, 1, 2], P = [a, b, c], one = N ? null : unit(back ? f.map(v => -v) : f);
    for (const i of order) { this.p.push(...P[i]); this.n.push(...(N ? N[i] : one)); this.t.push(...(uv ? uv[i] : [0, 0])); this.c.push(...this.tone); }
  }
  /** A smooth sheet of world points rows[i][j]; ref(i, j) is any vector on the side it faces. */
  sheet(rows, ref, { uv = null, closed = false } = {}) {
    const ni = rows.length, nj = rows[0].length, nor = [];
    for (let i = 0; i < ni; i++) {
      nor.push([]);
      for (let j = 0; j < nj; j++) {
        const j0 = closed ? (j - 1 + nj) % nj : Math.max(0, j - 1), j1 = closed ? (j + 1) % nj : Math.min(nj - 1, j + 1);
        let n = null;
        for (const q of [i, i ? i - 1 : 1, i < ni - 1 ? i + 1 : ni - 2]) {   // a row drawn to a point borrows from its neighbour
          const c = crossP(sub(rows[Math.min(ni - 1, q + 1)][j], rows[Math.max(0, q - 1)][j]), sub(rows[q][j1], rows[q][j0]));
          if (Math.hypot(...c) > 1e-7) { n = unit(c); break; }
        }
        const r = ref(i, j);
        nor[i].push(!n ? unit(r) : dot(n, r) < 0 ? n.map(v => -v) : n);
      }
    }
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < (closed ? nj : nj - 1); j++) {
      const k = (j + 1) % nj, T = uv || (() => [0, 0]), k2 = uv ? j + 1 : k;   // UVs run on over the seam of a closed sheet
      const A = [rows[i][j], nor[i][j], T(i, j)], B = [rows[i + 1][j], nor[i + 1][j], T(i + 1, j)], C = [rows[i + 1][k], nor[i + 1][k], T(i + 1, k2)], E = [rows[i][k], nor[i][k], T(i, k2)];
      this.tri(A[0], B[0], C[0], [A[1], B[1], C[1]], [A[2], B[2], C[2]]);
      this.tri(A[0], C[0], E[0], [A[1], C[1], E[1]], [A[2], C[2], E[2]]);
    }
  }
  /** A closed body lofted through rings of world points, with flat ends. */
  loft(rings, caps = true) {
    const mid = rings.map(r => r.reduce((m, p) => [m[0] + p[0] / r.length, m[1] + p[1] / r.length, m[2] + p[2] / r.length], [0, 0, 0]));
    this.sheet(rings, (i, j) => sub(rings[i][j], mid[i]), { closed: true });
    if (caps) for (const [e, q] of [[0, 1], [rings.length - 1, rings.length - 2]]) {
      const r = rings[e], n = sub(mid[e], mid[q]);
      for (let j = 0; j < r.length; j++) { const a = r[j], b = r[(j + 1) % r.length], f = unit(crossP(sub(a, mid[e]), sub(b, mid[e]))); this.tri(mid[e], a, b, dot(f, n) < 0 ? f.map(v => -v) : f); }
    }
  }
  get triangles() { return this.p.length / 9; }
  mesh(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.t), 2));
    if (material.vertexColors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    const m = new THREE.Mesh(g, material);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    return m;
  }
}

/** One piece laid on the loop: map(x, s, h) -> world, up(s) -> the outward direction there. */
function layPiece(S, long) {
  const { o, half } = S, top0 = S.top(0), tan = Math.tan(o.lean), side = long ? S.long : S.short;
  const map = (x, s, h) => {
    const q = s + (top0 - h) * tan * clamp(1 - s / 3), u = side.uOf(q), p = S.at(u, h + (long ? S.lift(u) : 0));
    return [long ? -x : x, p[0], p[1]];
  };
  const up = (s) => { const f = S.frame(side.uOf(s)); return [0, f.ny, f.nz]; };
  const end = side.len, tipR = long ? o.tipCorner : 0.3;
  const half0 = (s) => {
    const e = Math.max(0, o.corner - s), t = Math.max(0, s - (end - tipR));
    return S.width(s) / 2 - (o.corner - Math.sqrt(Math.max(0, o.corner ** 2 - e * e))) - (tipR - Math.sqrt(Math.max(0, tipR ** 2 - t * t)));
  };
  return { map, up, end, long, half0, holes: long ? S.holes : [] };
}

/** Points along the flank: close together at the ends, where the outline turns. */
const flankRows = (end, step) => { const n = Math.ceil((end - 4) / step); return [0, 0.1, 0.25, 0.45, 0.7, 1.2, 2, ...span(3, end - 3, n), end - 2, end - 1.2, end - 0.8, end - 0.45, end - 0.2, end - 0.06, end]; };

/**
 * The outline of a piece drawn in from its edge: e at the tab and the end against the lugs, d(s) at the flanks, t at the far
 * end. Four runs for x > 0, meeting at the outline's corners: the tab's end, its side, the end face, the flank, the tip.
 */
function outline(piece, o, rows, e, d, t) {
  const { end, half0 } = piece, X = o.tabW / 2 - e, F = (s) => Math.max(0.05, half0(s) - d(s));
  const along = rows.map(s => e + (s / end) * (end - t - e)), xe = F(along[0]), xt = F(along[along.length - 1]);
  const lay = (s) => half0(s) > 0 ? Math.max(0.05, half0(clamp(s, 0, end)) - d(s)) : 0.05;
  return {
    tabEnd: [0, 0.5, 1].map(q => [X * q, -o.tabLen + e]), tabSide: span(-o.tabLen + e, e, 4).map(s => [X, s]),
    face: (cut) => { const m = Math.min(cut, xe); return [X, mix(X, m, 0.35), mix(X, m, 0.7), m, mix(m, xe, 0.5), xe].map(x => [x, e]); },
    flank: along.map((s, i) => [i === 0 ? xe : lay(s), s]), tip: [xt, xt * 0.6, xt * 0.25, 0].map(x => [x, end - t]),
  };
}

const RUNS = ['tabEnd', 'tabSide', 'face', 'flank', 'tip'];
const OUT = { tabEnd: [0, -1], tabSide: [1, 0], face: [0, -1], flank: [1, 0], tip: [0, 1] };
/** Sheets between loops: each { out: outline, h(run, x, s) }. They face out from the edge by `bias` and up by `lift`. */
function sweep(soup, piece, loops, cut, bias, uv, lift = 1 - bias) {
  for (const run of RUNS) for (const m of [1, -1]) {
    const pts = loops.map(l => (run === 'face' ? l.out.face(cut) : l.out[run]).map(([x, s]) => [m * x, s, l.h(run, x, s)]));
    const o = OUT[run];
    soup.sheet(pts.map(r => r.map(p => piece.map(...p))), (i, j) => {
      const [x, s, h] = pts[i][j], a = piece.map(x, s, h), b = piece.map(x + m * o[0] * 0.01 * bias, s + o[1] * 0.01 * bias, h), u = piece.up(s);
      return [(b[0] - a[0]) * 100 + u[0] * lift, (b[1] - a[1]) * 100 + u[1] * lift, (b[2] - a[2]) * 100 + u[2] * lift];
    }, { uv: uv && ((i, j) => uv(pts[i][j][0], pts[i][j][1])) });
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Flat polygons, as lists of points whose first two numbers are x and s; the rest is carried along linearly
// ---------------------------------------------------------------------------------------------------------------------

/** The part of a convex polygon where a x + b s <= c. */
function clip(poly, a, b, c) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp <= 0) out.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) { const t = dp / (dp - dq); out.push(p.map((v, k) => mix(v, q[k], t))); }
  });
  return out.length > 2 ? out : [];
}
/** A convex polygon less a regular one of n sides round (0, sc): a list of convex pieces. */
function punch(poly, sc, r, n = 24) {
  if (poly.every(p => p[1] < sc - r) || poly.every(p => p[1] > sc + r) || poly.every(p => p[0] > r) || poly.every(p => p[0] < -r)) return [poly];
  const out = [], c = Math.cos(Math.PI / n) * r;
  let rest = poly;
  for (let i = 0; i < n && rest.length; i++) {
    const t = (i + 0.5) / n * Math.PI * 2, a = Math.cos(t), b = Math.sin(t), k = c + b * sc, away = clip(rest, -a, -b, -k);
    if (away.length) out.push(away);
    rest = clip(rest, a, b, k);
  }
  return out;
}
const punchAll = (polys, holes, r) => holes.reduce((l, sc) => l.flatMap(p => punch(p, sc, r)), polys);
const ring = (sc, r, n = 24) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), sc + r * Math.sin(i / n * 2 * Math.PI)]);

/** Lay polygons on the height h(x, s) with smooth normals; dir 1 faces out, -1 faces the wrist. */
function drape(soup, piece, polys, h, dir, uv) {
  const P = (x, s) => piece.map(x, s, h(x, s)), e = 0.03, memo = new Map();
  const at = ([x, s]) => {
    const key = `${x.toFixed(4)},${s.toFixed(4)}`;
    if (!memo.has(key)) {
      const n = unit(crossP(sub(P(x + e, s), P(x - e, s)), sub(P(x, s + e), P(x, s - e))));
      memo.set(key, [P(x, s), dot(n, piece.up(s)) * dir < 0 ? n.map(v => -v) : n, uv(x, s)]);
    }
    return memo.get(key);
  };
  for (const poly of polys) for (let i = 1; i < poly.length - 1; i++) {
    const [a, b, c] = [at(poly[0]), at(poly[i]), at(poly[i + 1])];
    soup.tri(a[0], b[0], c[0], [a[1], b[1], c[1]], [a[2], b[2], c[2]]);
  }
}
/** Cells between rows of s, each row with its own columns of x. */
function cells(rows, cols) {
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const a = cols(rows[i - 1]), b = cols(rows[i]);
    for (let j = 1; j < a.length; j++) out.push([[a[j - 1], rows[i - 1]], [a[j], rows[i - 1]], [b[j], rows[i]], [b[j - 1], rows[i]]]);
  }
  return out;
}
/** The wall of a hole of radius r at sc, between two heights; inward: seen from inside the hole. */
function tube(soup, piece, sc, r, h0, h1, inward) {
  const R = ring(sc, r), val = (h, x, s) => (typeof h === 'function' ? h(x, s) : h), c = (h) => piece.map(0, sc, h);
  const rows = [h0, h1].map(h => R.map(([x, s]) => piece.map(x, s, val(h, x, s))));
  soup.sheet(rows, (i, j) => { const q = sub(rows[i][j], c(val([h0, h1][i], ...R[j]))); return inward ? q.map(v => -v) : q; }, { closed: true });
}

/** What both looks share: the inside face with its holes, and the round from it to the flank. */
function inside(soup, piece, o, rows, uv, inset = FOOT) {
  const L = outline(piece, o, rows, inset, () => inset, inset), low = (s) => (s < 0 ? -mix(o.down, o.tabDown, smooth(-s / 1.2)) : -o.down);
  const main = L.flank, at = new Map(main.map(([x, s]) => [s, x]));
  const polys = cells(main.map(p => p[1]), (s) => { const x = at.get(s); return [-x, -x / 3, x / 3, x]; });
  polys.push(...cells(span(-o.tabLen + inset, inset, 6), () => [-(o.tabW / 2 - inset), 0, o.tabW / 2 - inset]));
  drape(soup, piece, punchAll(polys, piece.holes, o.holeR), (x, s) => low(s), -1, uv);
  return low;
}
const footLoops = (piece, o, rows, low) => [90, 60, 30, 0].map(a => {
  const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), inset = FOOT * (1 - c);
  return { out: outline(piece, o, rows, inset, () => inset, inset), h: (run, x, q) => low(q) + FOOT * (1 - s) };
});

// ---------------------------------------------------------------------------------------------------------------------
// Rubber
// ---------------------------------------------------------------------------------------------------------------------

function rubberPiece(S, piece, body, under) {
  const { o } = S, { end, long } = piece, rows = flankRows(end, long ? 0.9 : 1.6), top = S.top, uv = (x, s) => [s / GRAIN_TILE, x / GRAIN_TILE];
  const low = inside(under, piece, o, rows, long ? uv : (x, s) => [s / PRESS_LEN, 0.5 + x / PRESS_W]), b = (s) => line(BORDER, s), tip = long ? TIP_BAND : 0.6, w0 = piece.half0(o.corner), cut = w0 - b(0);
  const edge = (run, x, s) => top(s) - (run === 'flank' ? BORDER_DROP : run === 'tip' ? BORDER_DROP * (long ? 1 : 0.1) : run === 'face' ? BORDER_DROP * clamp((x - cut) / (w0 - cut)) : 0);
  const out0 = outline(piece, o, rows, 0, () => 0, 0), c = 0.08;
  const outer = { out: out0, h: (r, x, s) => edge(r, x, s) - c }, bevel = { out: outline(piece, o, rows, c, () => c, c), h: (r, x, s) => edge(r, x, s) };
  const inner = { out: outline(piece, o, rows, END_BAND, b, tip), h: (r, x, s) => top(s) };
  const foot = { out: outline(piece, o, rows, END_BAND + WALL, (s) => b(s) + WALL, tip + WALL), h: (r, x, s) => top(s) - FIELD_LOW - 0.03 };
  const foots = footLoops(piece, o, rows, low);
  sweep(body, piece, foots, cut, 0.5, uv, -0.5);
  sweep(body, piece, [foots[3], outer], cut, 1, uv);
  sweep(body, piece, [outer, bevel], cut, 0.6, uv);
  sweep(body, piece, [bevel, inner], cut, 0, uv);
  body.tone = TONE.half;
  sweep(body, piece, [inner, foot], cut, 0, uv);

  // the field: rows of facets, clipped to the border's foot and round the holes
  const field = (s) => Math.max(0, piece.half0(s) - b(s) - WALL), sEnd = end - tip - WALL, tabX = o.tabW / 2 - END_BAND - WALL;
  const H = FIELD_LOW - FIELD_HIGH;
  for (let k = -1; ROW0 + k * PITCH_S < sEnd; k++) {
    const s0 = ROW0 + k * PITCH_S, V = (x, v, h) => [x * PITCH_X, s0 + v * PITCH_S, h];
    // the clipping edges bend with the outline at the middle of each row near the tip, once a row elsewhere
    const parts = k < 0 ? [[-o.tabLen + END_BAND + WALL, s0 + PITCH_S]] : [[s0, s0 + PITCH_S / 2], [s0 + PITCH_S / 2, s0 + PITCH_S]];
    for (let m = -5; m <= 5; m++) for (const q of [1, -1]) {
      const A = V(m, 0, 0), Bq = V(m + q / 2, 1, 0), C = V(m + q / 2, 0.3, H), P = V(m, 0.75, H), A1 = V(m + q / 2, 0, 0), B0 = V(m, 1, 0);
      for (const [name, ...t] of [[q < 0 ? 'lit' : 'mid', A, P, Bq], [q < 0 ? 'dark' : 'half', A, Bq, C], ['foot', P, B0, Bq], ['wedge', A, C, A1]]) for (const [a, z] of parts) {
        body.tone = TONE[name];
        let poly = clip(clip(t, 0, 1, Math.min(z, sEnd)), 0, -1, -a);
        const xa = k < 0 ? tabX : field(a), xz = k < 0 ? tabX : field(Math.min(z, sEnd)), g = (xz - xa) / (Math.min(z, sEnd) - a || 1);
        poly = clip(clip(poly, 1, -g, xa - g * a), -1, -g, xa - g * a);
        if (!poly.length) continue;
        for (const f of punchAll([poly], piece.holes, BOSS_R)) for (let i = 1; i < f.length - 1; i++) {
          const w = [f[0], f[i], f[i + 1]].map(p => piece.map(p[0], p[1], top(p[1]) - FIELD_LOW + p[2]));
          body.tri(w[0], w[1], w[2], piece.up(s0), [f[0], f[i], f[i + 1]].map(p => uv(p[0], p[1])));
        }
      }
    }
  }
  body.tone = [1, 1, 1];
  for (const sc of piece.holes) {
    const h = (x, s) => top(s) - FIELD_HIGH, R = ring(sc, BOSS_R), r = ring(sc, o.holeR), rowsB = [R, r].map(q => q.map(([x, s]) => piece.map(x, s, h(x, s))));
    body.sheet(rowsB, () => piece.up(sc), { closed: true });
    tube(body, piece, sc, BOSS_R, (x, s) => top(s) - FIELD_LOW - 0.02, h, false);
    tube(body, piece, sc, o.holeR, -o.down, h, true);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Calfskin
// ---------------------------------------------------------------------------------------------------------------------

function leatherPiece(S, piece, skin, lining, thread, underThread) {
  const { o } = S, { end, long } = piece, rows = flankRows(end, 0.8), uv = (x, s) => [s / GRAIN_TILE, x / GRAIN_TILE];
  const low = inside(lining, piece, o, rows, (x, s) => [s / PRESS_LEN, 0.5 + x / PRESS_W]);
  const sTip = end - 1.9, sLast = long ? end : end - 9;
  const from = (x, s) => { const a = piece.half0(clamp(s, 0, end)) - Math.abs(x), b = long ? end - s : 99, k = 0.6, m = Math.min(a, b); return m - k * Math.log(1 + Math.exp(-Math.abs(a - b) / k)) * (Math.abs(a - b) < 4 ? 1 : 0); };
  // the outside: full at the lugs, then a turned edge, a dip where it is sewn and a little padding between
  const h = (x, s) => {
    if (s < 0) return S.top(s);
    const d = from(x, s), st = line(STITCH_IN, s), on = smooth(s / 5), sewn = smooth((s - STITCH0 + 1) / 1) * (long ? 1 : smooth((sLast - s) / 1));
    const pad = 0.34 * (1 - smooth((d - st + 0.2) / 2.6)) - 0.12 * Math.sin(Math.PI * clamp(d / st));
    return S.top(s) - on * pad - sewn * 0.13 * Math.exp(-(((d - st) / 0.3) ** 2));
  };
  // the turned edge is rounder along the flanks than where the strap meets the lugs
  const round = (run, s) => EDGE_R * (run === 'flank' ? mix(0.6, 1, Math.min(smooth(s / 2.5), long ? 1 : smooth((end - s) / 2.5))) : long && run === 'tip' ? 1 : 0.6);
  const loops = [0, 18, 36, 54, 72, 90].map(a => {
    const t = a * Math.PI / 180, i = 1 - Math.cos(t), out = outline(piece, o, rows, i * EDGE_R * 0.6, (s) => i * round('flank', s), i * round('tip', 0));
    const inn = (run, x, s) => (run === 'flank' ? h(Math.max(0, piece.half0(s) - round('flank', s)), s) : h(x, Math.max(s, -o.tabLen)));
    return { out, h: (run, x, s) => inn(run, x, s) - round(run, s) * (1 - Math.sin(t)) };
  });
  const foots = footLoops(piece, o, rows, low);
  sweep(skin, piece, foots, 99, 0.5, uv, -0.5);
  sweep(skin, piece, [foots[3], loops[0]], 99, 1, uv);
  sweep(skin, piece, loops, 99, 0.5, uv);
  const L = loops[5].out, X = new Map(L.flank.map(([x, s]) => [s, x]));
  const cols = (s) => {
    const x = X.get(s), st = line(STITCH_IN, s) - EDGE_R, k = Math.min(1, x / 7), d = [0, 0.4, 0.8, st - 0.35, st - 0.18, st, st + 0.18, st + 0.35, st + 0.9, st + 1.7, st + 2.8].map(v => x - v * k);
    const c = d[d.length - 1], r = [...d, c * 0.66, c * 0.33, 0];
    return [...r.map(v => -v), ...r.slice(0, -1).reverse()];
  };
  const polys = cells(L.flank.map(p => p[1]), cols), e = EDGE_R * 0.6;
  polys.push(...cells(span(-o.tabLen + e, e, 6), () => span(-(o.tabW / 2 - e), o.tabW / 2 - e, 6)));
  drape(skin, piece, punchAll(polys, piece.holes, o.holeR), h, 1, uv);
  for (const sc of piece.holes) tube(skin, piece, sc, o.holeR, -o.down, h, true);

  // the stitching: down each side and, on the long piece, round the tip to its middle
  const inX = (s) => piece.half0(s) - line(STITCH_IN, s);
  for (const m of [1, -1]) {
    const path = span(STITCH0, long ? sTip : sLast, 240).map(s => [m * inX(s), s]);
    if (long) path.push([0, sTip]);
    const len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = len[len.length - 1], n = Math.round((total + STITCH_PITCH - STITCH_LEN) / STITCH_PITCH), pitch = (total + 0.4) / n;
    const at = (d) => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const t = clamp((d - len[i - 1]) / (len[i] - len[i - 1] || 1)); return [mix(path[i - 1][0], path[i][0], t), mix(path[i - 1][1], path[i][1], t)]; };
    for (let k = 0; k < n; k++) {
      const a = k * pitch, l = Math.min(STITCH_LEN * pitch / STITCH_PITCH, total - a);
      stitch(thread, piece, at, a, l, h, 1, 15, 9);
      stitch(underThread, piece, at, a + 0.5, l * 0.8, (x, s) => low(s), -1, 6, 6);
    }
  }
}

/** One stitch along at(d) from a for l: two strands twisted, sunk at both ends. */
function stitch(soup, piece, at, a, l, h, dir, ni, nj) {
  const rings = [];
  for (let i = 0; i <= ni; i++) {
    const t = i / ni, d = a + t * l, p = at(d), q = at(d + 0.05), r0 = at(d - 0.05), ang = Math.atan2(q[1] - r0[1], q[0] - r0[0]), cx = -Math.sin(ang), cs = Math.cos(ang);
    const fat = (nj > 6 ? 1 : 0.8) * THREAD * Math.pow(Math.max(0.02, 1 - Math.abs(2 * t - 1) ** 3.2), 0.5), sink = 0.3 * Math.abs(2 * t - 1) ** 4;
    rings.push(Array.from({ length: nj }, (_, j) => {
      const f = j / nj * 2 * Math.PI, R = fat * (1 + (dir > 0 ? 0.09 * Math.cos(2 * f - 5.5 * d) : 0)), x = p[0] + cx * R * Math.cos(f), s = p[1] + cs * R * Math.cos(f);
      return piece.map(x, s, h(p[0], p[1]) + dir * ((dir > 0 || nj > 6 ? 0.03 : -0.02) - sink + (nj > 6 ? 0.75 : 0.35) * R * Math.sin(f)));
    }));
  }
  soup.loft(rings);
}

// ---------------------------------------------------------------------------------------------------------------------
// Keepers and levers
// ---------------------------------------------------------------------------------------------------------------------

/** A keeper: a band of rounded section round both pieces. */
function keeper(S, k, soup, calf) {
  const n = 12, T = k.t, r0 = 0.5, prof = calf
    ? [[-0.5, 0, 0.12], [-0.5, 0, 0.7], [-0.46, 0, 0.92], [-0.4, 0, 1], [-0.33, 0, 1], [-0.31, 0, 0.9], [-0.29, 0, 1], [-0.1, 0, 1.03], [0.1, 0, 1.03], [0.29, 0, 1], [0.31, 0, 0.9], [0.33, 0, 1], [0.4, 0, 1], [0.46, 0, 0.92], [0.5, 0, 0.7], [0.5, 0, 0.12]]
    : [[-0.5, 0, 0.1], [-0.5, 0, 0.82], [-0.485, 0, 0.94], [-0.45, 0, 1], [-0.15, 0, 1], [0.15, 0, 1], [0.45, 0, 1], [0.485, 0, 0.94], [0.5, 0, 0.82], [0.5, 0, 0.1]];
  const path = (g) => {   // a rounded frame, g outside the room it holds
    const x = k.x + g, a = k.h0 - g, b = k.h1 + g, r = r0 + g, P = [];
    for (const [cx, ch, q] of [[x - r, b - r, 0], [-x + r, b - r, 1], [-x + r, a + r, 2], [x - r, a + r, 3]]) for (let i = 0; i <= n; i++) { const t = (q + i / n) * Math.PI / 2; P.push([cx + r * Math.cos(t), ch + r * Math.sin(t)]); }
    return P;
  };
  const place = (u, x, h) => { const p = S.at(u, h); return [x, p[0], p[1]]; };
  const lay = (list) => list.map(([v, , g]) => path(g * T).map(([x, h]) => place(k.u + v * k.w, x, h)));
  const mid = (i) => { const p = S.at(k.u, (k.h0 + k.h1) / 2); return [0, p[0], p[1]]; }, along = [0];
  const out = lay(prof), inn = lay([[-0.5, 0, 0.1], [0.5, 0, 0.1]]), ring0 = path(T);
  // surface coordinates in mm, as on the strap's own top: u along the strap (over the keeper's section), v round it
  for (let j = 1; j <= ring0.length; j++) { const a = ring0[j - 1], b = ring0[j % ring0.length]; along.push(along[j - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const over = [0]; for (let i = 1; i < prof.length; i++) over.push(over[i - 1] + Math.hypot((prof[i][0] - prof[i - 1][0]) * k.w, (prof[i][2] - prof[i - 1][2]) * T));
  const uv = (i, j) => [over[i] / GRAIN_TILE, along[j] / GRAIN_TILE], uvIn = (i, j) => [i * k.w / GRAIN_TILE, along[j] / GRAIN_TILE];
  soup.sheet(out, (i, j) => sub(out[i][j], mid(i)), { closed: true, uv });
  soup.sheet(inn, (i, j) => sub(mid(i), inn[i][j]), { closed: true, uv: uvIn });
}

/** The quick-release lever behind the tab: a blasted plate on the inside face, stepped, its near end bent into the slot. */
function lever(piece, o, soup) {
  const D0 = -o.down, half = 2.75;
  const path = [[3.2, 0.12, 2.0], [3.05, 0.3, 2.45], [2.7, 0.42, 2.7], [2.2, 0.48, half], [0.9, 0.48, half], [0.72, 0.36, half], [-0.2, 0.36, half], [-0.8, 0.42, half], [-1.3, 0.34, half], [-1.6, 0.15, half]];
  const rings = path.map(([s, t, w]) => {
    const hi = D0 + (s < 0 ? 0.42 : 0.1), lo = D0 - t + (s < 0 ? 0.38 * smooth(-s) : 0), c = Math.min(0.12, (hi - lo) / 3);
    return [[w - c, hi], [-w + c, hi], [-w, hi - c], [-w, lo + c], [-w + c, lo], [w - c, lo], [w, lo + c], [w, hi - c]].map(([x, h]) => piece.map(x, s, h));
  });
  soup.loft(rings);
}

// ---------------------------------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------------------------------

/** A tiling texture of n x n linear texels from px(i) -> [r, g, b] in 0..1. */
function tile(n, px) {
  const d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const c = px(i); for (let k = 0; k < 3; k++) d[4 * i + k] = 255 * clamp(c[k]); d[4 * i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/** Tiling smooth noise, 0..1, with `a` by `b` cells to the tile. */
function cloud(r, n, a, b) {
  const G = Array.from({ length: a * b }, r);
  return (x, y) => {
    const u = x / n * a, v = y / n * b, i = Math.floor(u), j = Math.floor(v), f = smooth(u - i), g = smooth(v - j), at = (p, q) => G[((q % b) + b) % b * a + ((p % a) + a) % a];
    return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), g);
  };
}
/** The rubber's matt speckle: a grey field with a few pale specks. */
function speckleMap() {
  const r = rng(210);
  return tile(256, () => { const v = 0.5 + 0.16 * (r() - 0.5) + (r() < 0.05 ? 0.3 * r() : 0); return [v, v, v * 0.99]; });
}
/**
 * The calfskin: a smooth skin with short, broken, wavy creases that run mostly along the strap (the tile's x), uneven in
 * size and spacing. Each is a shallow fold with a raised lip on one side, and the lip carries a thin pale glint.
 * Returns the normal map and the colour map.
 */
function calfMaps() {
  const n = 640, k = n / GRAIN_TILE, r = rng(4520), H = new Float32Array(n * n), G = new Float32Array(n * n);
  const wrap = (v) => ((v % n) + n) % n, soft = cloud(r, n, 15, 21), fine = cloud(r, n, 80, 106), patch = cloud(r, n, 7, 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = 0.035 * soft(x, y) + 0.008 * fine(x, y);
  const glint = new Float32Array(n * n);
  for (let c = 0; c < 240; c++) {
    let x = (c % 15 + 1.1 * r()) / 15 * GRAIN_TILE, y = (Math.floor(c / 15) + 1.1 * r()) / 16 * GRAIN_TILE;   // one to a cell, so that they do not bunch
    const big = r() < 0.55, len = big ? 0.8 + 1.0 * r() : 0.35 + 0.5 * r(), force = (big ? 0.65 + 0.35 * r() : 0.3 + 0.4 * r()) * (0.6 + 0.6 * patch(x * k, y * k));
    const lean = 0.7 * (r() - 0.4), wave = 2.5 + 3 * r(), phase = 6.28 * r(), step = 0.05, steps = Math.round(len / step), L = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let q = 0; q <= steps; q++) {
      const a = lean + 0.5 * Math.sin(phase + wave * q * step), fade = Math.max(0, Math.sin(Math.PI * q / steps)) ** 0.7 * force * (0.72 + 0.28 * Math.sin(phase * 3 + 6 * q * step));
      L.push([x, y, Math.cos(a), Math.sin(a), fade]);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      x += step * Math.cos(a); y += step * Math.sin(a);
    }
    for (let Y = Math.floor((y0 - 0.3) * k); Y <= (y1 + 0.3) * k; Y++) for (let X = Math.floor((x0 - 0.1) * k); X <= (x1 + 0.1) * k; X++) {
      const u = X / k, v = Y / k;
      let near = 1e9, e = null;
      for (const l of L) { const m = (u - l[0]) ** 2 + (v - l[1]) ** 2; if (m < near) { near = m; e = l; } }
      if (near > 0.09) continue;
      const along = (u - e[0]) * e[2] + (v - e[1]) * e[3], d = (v - e[1]) * e[2] - (u - e[0]) * e[3], fade = e[4] * Math.exp(-((Math.max(0, Math.abs(along) - step / 2) / 0.04) ** 2)), i = wrap(Y) * n + wrap(X);
      const h = fade * (0.05 * Math.exp(-(((d - 0.08) / 0.09) ** 2)) - 0.04 * Math.exp(-(((d + 0.05) / 0.05) ** 2)));
      if (Math.abs(h) > Math.abs(G[i])) G[i] = h;
      glint[i] = Math.max(glint[i], fade * Math.exp(-(((d - 0.03) / 0.033) ** 2)));
    }
  }
  for (let i = 0; i < n * n; i++) H[i] += G[i];
  const slope = k * 0.5, at = (x, y) => H[wrap(y) * n + wrap(x)];
  const normal = tile(n, (i) => {
    const x = i % n, y = (i - x) / n, dx = (at(x + 1, y) - at(x - 1, y)) * slope, dy = (at(x, y + 1) - at(x, y - 1)) * slope, l = 0.5 / Math.hypot(dx, dy, 1);
    return [0.5 - dx * l, 0.5 - dy * l, 0.5 + l];
  });
  const map = tile(n, (i) => {
    const x = i % n, y = (i - x) / n, v = 0.15 + 0.06 * (patch(x, y) - 0.5) + 0.035 * (fine(x, y) - 0.5) + 0.03 * (r() - 0.5), g = 0.6 * Math.min(1, 2 * glint[i] * clamp(2.6 * fine(x, y) - 0.6));
    return [v + g, v + g * 0.62, v + g * 0.4];
  });
  return { normal, map };
}

/** What is pressed into the inside of the short piece, white paper and dark marks: u runs along s, v across x. */
function pressed(look) {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 683;
  const g = c.getContext('2d', { willReadFrequently: true }), k = c.width / PRESS_LEN;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, -c.height / PRESS_W, 0, c.height / 2);        // now in mm: s to the right, x up
  g.fillStyle = '#8a8a8a'; g.strokeStyle = '#a8a8a8';
  // the lines read from the clasp towards the lugs, their tops towards -x
  const put = (s, x, draw) => { g.save(); g.translate(s, x); g.rotate(Math.PI); draw(); g.restore(); };
  if (look === 'rubber') {
    put(28, -1.1, () => text(g, 'VACHERON CONSTANTIN', 1.7, { fit: 22.9, t: 0.15 }));
    put(28, 1.4, () => text(g, 'GENEVE', 1.25, { fit: 6.3, t: 0.16 }));
    g.lineWidth = 0.16;
    for (const m of [1, -1]) {
      for (const [a, b, s0, s1] of [[9.2, 10.4, 0.9, 5.2], [6.0, 7.1, 0.9, 5.2], [6.0, 7.1, 9.5, 60], [3.4, 4.5, 9.5, 48]]) g.strokeRect(s0, Math.min(m * a, m * b), s1 - s0, b - a);
      g.beginPath(); g.moveTo(8, m * 9.6); g.lineTo(44, m * 7.7); g.lineTo(60, m * 7.6); g.stroke();
    }
  } else {
    put(35, 1.2, () => text(g, 'VACHERON CONSTANTIN', 2.1, { fit: 29, t: 0.15 }));
    put(35, 4.5, () => text(g, 'GENEVE', 1.5, { fit: 8, t: 0.16 }));
    put(35, -3.4, () => cross(g, 0, 0, 4.4));
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

export function buildStrap({ F, report, look = 'rubber' }) {
  const { failures, summary, solved: S } = checkStrap(look), group = new THREE.Group(), calf = look === 'leather';
  group.name = 'strap';
  const short = layPiece(S, false), long = layPiece(S, true), meshes = [];
  // both sides are drawn: a face seen exactly edge-on must not open a slit into the hollow strap
  const make = (m) => { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; return m; }, page = typeof document !== 'undefined';
  const press = page ? pressed(look) : null, marks = press ? { map: press, bumpMap: press, bumpScale: 3 } : {};
  if (press) press.colorSpace = THREE.SRGBColorSpace;
  const steel = new Soup(), body = new Soup(), underS = new Soup(), underL = new Soup();
  if (calf) {
    const thread = new Soup();
    leatherPiece(S, short, body, underS, thread, underL);
    leatherPiece(S, long, body, underL, thread, underL);
    const { normal, map } = calfMaps(), emissive = new THREE.Color(...GLOW);
    const skin = make(new THREE.MeshPhysicalMaterial({ name: 'calfskin', color: new THREE.Color(CALF).multiplyScalar(3), map, emissive, metalness: 0, roughness: 0.58, specularIntensity: 0.4, sheen: 0.1, sheenColor: 0x5d6f8c, sheenRoughness: 0.55, normalMap: normal, normalScale: new THREE.Vector2(0.75, 0.75) }));
    skin.userData.sparkle = { strength: 1.05 };   // the display case gives matt parts about half its room; this dark skin sank into the ground there
    const sewn = make(new THREE.MeshStandardMaterial({ name: 'thread', color: THREAD_COL, metalness: 0, roughness: 0.85 }));
    sewn.userData.sparkle = { strength: 1.6 };
    const lining = { color: COL.lining, metalness: 0, roughness: 0.95 };
    S.keepers.forEach(k => keeper(S, k, body, true));
    // the sewn keeper's joint is inside: two pale stitches side by side
    const k = S.keepers[0], flat = { map: (x, s, h) => { const p = S.at(k.u + s, h); return [x, p[0], p[1]]; } };
    for (const x of [-2.75, 0.15]) stitch(thread, flat, (d) => [d, 0], x, 2.6, () => k.h0 - k.t * 1.03, -1, 15, 9);
    meshes.push(body.mesh(skin, 'strap-leather'), thread.mesh(sewn, 'strap-thread'),
      underS.mesh(make(new THREE.MeshStandardMaterial({ name: 'lining pressed dark', ...lining, ...marks })), 'strap-lining-short'), underL.mesh(make(new THREE.MeshStandardMaterial({ name: 'lining dark', ...lining })), 'strap-lining-long'));
  } else {
    rubberPiece(S, short, body, underS);
    rubberPiece(S, long, body, underL);
    S.keepers.forEach(k => keeper(S, k, body, false));
    const rubber = { color: RUBBER, emissive: new THREE.Color(...GLOW), metalness: 0, roughness: 0.82, specularIntensity: 0.4, sheen: 0.12, sheenColor: 0x6d7f9c, sheenRoughness: 0.6 };
    const plain = make(new THREE.MeshPhysicalMaterial({ name: 'rubber', ...rubber, map: speckleMap(), vertexColors: true }));
    meshes.push(body.mesh(plain, 'strap-rubber'), underL.mesh(plain, 'strap-inside-long'), underS.mesh(make(new THREE.MeshPhysicalMaterial({ name: 'rubber pressed', ...rubber, ...marks, color: PRESSED })), 'strap-inside-short'));
  }
  lever(short, S.o, steel); lever(long, S.o, steel);
  const spare = F && F.lever ? null : make(new THREE.MeshPhysicalMaterial({ color: 0x8d9094, metalness: 1, roughness: 0.5 }));
  meshes.push(steel.mesh(spare || F.lever, 'strap-levers-blasted'));
  meshes.forEach(m => group.add(m));
  if (report) {
    report.strap = { ...summary, triangles: meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0), drawCalls: meshes.length };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `strap: ${f}`));
  }
  return { group };
}

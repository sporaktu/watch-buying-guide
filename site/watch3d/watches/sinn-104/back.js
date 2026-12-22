// The Sinn 104's screwed back: a brushed steel ring with its engraving and six key dimples, the flat sapphire window in it,
// and the polished seat the window rests on. movement.js owns everything inside the seat.
//
// Built facing +Z, as if it were a dial, inside a group turned half a turn about Y. So x runs to the right, y up and h
// toward the viewer AS THE BACK IS SEEN with 12 o'clock up, angles are clockwise from 12 as research/watch3d/sinn-104.md
// gives them, and the lettering is written the normal way and reads right from behind. h = -z of the watch.
//
// The tapered part of the case under the flank (z 0 to 1.32) is not here: dims.js gives the back only backR, backZ and
// backGlassR, and index.js puts the mid-case in case.js.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, polyArea, insetPoly, lathe } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { D } from './dims.js';
import { script } from './script.js';

const H = -D.backZ;               // the face with the engraving, the lowest face of the watch
const SEG = 360;                  // steps round the ring: a whole number of degrees, so the pieces share their corners
const REPS = 16;                  // tiles of the brushing round the ring
const TILE = 2 * Math.PI * 17 / REPS;   // 6.7 mm, finer than the kit's 9: the back's turned lines are closer than a link's brushing
const FINE = 0.5;                 // no edge of a flat face is longer than this, mm, so the lines stay round between its corners

// NOT IN DIMS: read off the maker's back (70.8 px/mm in measure/b_mvt.png, 82.6 px/mm across the strip bp.png)
const EDGE = 0.14;                // the rolled edge of the ring
const STEP_R = 15.7;              // the fine turned line between the engraving and the key holes
const INNER_H = H - 0.03;         // the ring inside it lies a hair lower (estimate: the pictures show only a fine line)
const HOLE_AT = 14.3, HOLE_R = 0.8, HOLES = [30, 90, 150, 210, 270, 330];
const HOLE_WALL = 0.13, HOLE_DEEP = 0.21;   // estimates, from the shading: a crisp wall and a nearly flat floor
const GLASS_H = H - 0.05;         // the window's face, all but flush
const GLASS_FLAT = D.backGlassR - 0.4, GLASS_CHAMFER = 0.34;   // its bevel, 12.9 to 12.5 on the strip
const GLASS_THICK = 1.0;          // estimate
const SEAT = [12.44, 12.36];      // the polished seat under the glass: its inner edge at the glass and at the bottom

// The lettering: capitals from 16.78 to 18.45, tops outward, each word's middle and the angle it takes up.
const CAP = 1.67, TEXT_R = 17.615, HALF = 0.125, CUT = 0.11;   // HALF and CUT: half the groove's width, its depth (estimate)
const WORDS = [['EDELSTAHL', 52.2, 31.9], ['WASSERDICHT', 115, 40.8], ['20 BAR', 180.4, 19.5], ['AUTOMATIK', 243.5, 32.6], ['104.18700', 304.4, 30.9]];
const SCRIPT = { width: 6.32, r: 17.4, deg: 359, half: 0.085 };   // half: how far its walls run in, its strokes being thinner at the ends

// ------------------------------------------------------------------------------------------- the letters

// Narrow single-stroke capitals, as the maker's engraving machine cuts them: centre lines in a box 1 tall; the third number
// of a point rounds its corner, `c` closes the line. Drawn from looking at the pictures; WIDE sets how broad they are (laid
// over the maker's back, where the capitals nearly touch).
const WIDE = 1.33;
const GLYPHS = {
  E: { w: 0.3, s: [{ p: [[0.3, 1], [0, 1], [0, 0], [0.3, 0]] }, { p: [[0, 0.52], [0.27, 0.52]] }] },
  D: { w: 0.36, s: [{ c: 1, p: [[0, 0], [0.36, 0, 0.26], [0.36, 1, 0.26], [0, 1]] }] },
  L: { w: 0.28, s: [{ p: [[0, 1], [0, 0], [0.28, 0]] }] },
  S: { w: 0.37, s: [{ p: [[0.37, 0.76], [0.37, 1, 0.185], [0, 1, 0.185], [0, 0.6, 0.17], [0.37, 0.42, 0.17], [0.37, 0, 0.185], [0, 0, 0.185], [0, 0.24]] }] },
  T: { w: 0.36, s: [{ p: [[0, 1], [0.36, 1]] }, { p: [[0.18, 1], [0.18, 0]] }] },
  A: { w: 0.42, s: [{ p: [[0, 0], [0.21, 1], [0.42, 0]] }, { p: [[0.065, 0.31], [0.355, 0.31]] }] },
  H: { w: 0.35, s: [{ p: [[0, 0], [0, 1]] }, { p: [[0.35, 0], [0.35, 1]] }, { p: [[0, 0.53], [0.35, 0.53]] }] },
  W: { w: 0.6, s: [{ p: [[0, 1], [0.15, 0], [0.3, 1], [0.45, 0], [0.6, 1]] }] },
  R: { w: 0.37, s: [{ p: [[0, 0], [0, 1], [0.35, 1, 0.2], [0.35, 0.5, 0.2], [0, 0.5]] }, { p: [[0.14, 0.5], [0.35, 0.5, 0.14], [0.37, 0]] }] },
  I: { w: 0, s: [{ p: [[0, 0], [0, 1]] }] },
  C: { w: 0.37, s: [{ p: [[0.37, 0.72], [0.37, 1, 0.185], [0, 1, 0.185], [0, 0, 0.185], [0.37, 0, 0.185], [0.37, 0.28]] }] },
  B: { w: 0.37, s: [{ p: [[0, 0], [0, 1], [0.34, 1, 0.2], [0.34, 0.53, 0.2], [0, 0.53]] }, { p: [[0.1, 0.53], [0.37, 0.53, 0.21], [0.37, 0, 0.21], [0, 0]] }] },
  U: { w: 0.37, s: [{ p: [[0, 1], [0, 0, 0.185], [0.37, 0, 0.185], [0.37, 1]] }] },
  O: { w: 0.38, s: [{ c: 1, p: [[0, 0, 0.19], [0.38, 0, 0.19], [0.38, 1, 0.19], [0, 1, 0.19]] }] },
  M: { w: 0.5, s: [{ p: [[0, 0], [0, 1], [0.25, 0.1], [0.5, 1], [0.5, 0]] }] },
  K: { w: 0.37, s: [{ p: [[0, 0], [0, 1]] }, { p: [[0.35, 1], [0, 0.36]] }, { p: [[0.12, 0.58], [0.37, 0]] }] },
  0: { w: 0.36, s: [{ c: 1, p: [[0, 0, 0.18], [0.36, 0, 0.18], [0.36, 1, 0.18], [0, 1, 0.18]] }] },
  1: { w: 0.17, s: [{ p: [[0, 0.8], [0.17, 1], [0.17, 0]] }] },
  2: { w: 0.37, s: [{ p: [[0, 0.74], [0, 1, 0.18], [0.36, 1, 0.18], [0.36, 0.6, 0.3], [0, 0], [0.37, 0]] }] },
  4: { w: 0.42, s: [{ p: [[0.25, 1], [0, 0.25], [0.42, 0.25]] }, { p: [[0.31, 0.46], [0.31, 0]] }] },
  7: { w: 0.35, s: [{ p: [[0, 1], [0.35, 1], [0.1, 0]] }] },
  8: { w: 0.36, s: [{ c: 1, p: [[0.02, 0.54, 0.16], [0.34, 0.54, 0.16], [0.34, 1, 0.16], [0.02, 1, 0.16]] }, { c: 1, p: [[0, 0, 0.18], [0.36, 0, 0.18], [0.36, 0.54, 0.18], [0, 0.54, 0.18]] }] },
  '.': { w: 0, s: [{ p: [[0, 0], [0, 0.01]] }] },
  '-': { w: 0.24, s: [{ p: [[0, 0.45], [0.24, 0.45]] }] },
  '+': { w: 0.5, s: [{ p: [[0, 0.5], [0.5, 0.5]] }, { p: [[0.25, 0.25], [0.25, 0.75]] }] },
  ' ': { w: 0.08, s: [] },
};

/** A stroke's corners rounded; a closed one comes back with its first point repeated at the end. */
function bent({ p, c }) {
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = p[i], a = p[(i + n - 1) % n], b = p[(i + 1) % n];
    if (!r || (!c && (i === 0 || i === n - 1))) { out.push([x, y]); continue; }
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y);
    const u = [(a[0] - x) / la, (a[1] - y) / la], v = [(b[0] - x) / lb, (b[1] - y) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    const d = Math.min(r / Math.tan(half), la * 0.5, lb * 0.5), rr = d * Math.tan(half), m = Math.hypot(u[0] + v[0], u[1] + v[1]);
    const cx = x + (u[0] + v[0]) / m * rr / Math.sin(half), cy = y + (u[1] + v[1]) / m * rr / Math.sin(half);
    const s0 = Math.atan2(y + u[1] * d - cy, x + u[0] * d - cx);
    let turn = Math.atan2(y + v[1] * d - cy, x + v[0] * d - cx) - s0;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    for (let k = 0; k <= 8; k++) out.push([cx + rr * Math.cos(s0 + turn * k / 8), cy + rr * Math.sin(s0 + turn * k / 8)]);
  }
  if (c) out.push(out[0].slice());
  return out;
}

const toSegment = (x, y, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};

// Which edges of a grid cell the outline crosses, by which corners lie inside, inside to the left of travel.
// Edges: 0 bottom, 1 right, 2 top, 3 left.
const CROSS = { 1: [[0, 3]], 2: [[1, 0]], 3: [[1, 3]], 4: [[2, 1]], 6: [[2, 0]], 7: [[2, 3]], 8: [[3, 2]], 9: [[0, 2]], 11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]] };

/**
 * The outlines of a set of strokes `half` to either side of their centre lines: every point that far from the nearest
 * stroke, followed over a fine grid. This joins crossing strokes into one shape and leaves the insides of A, B, D, O open.
 * Closed loops, the shape to the left of travel (outer ones anticlockwise, openings clockwise).
 */
export function outlines(strokes, half, step = 0.035) {
  const all = strokes.flat(), pad = half + 2 * step;
  const x0 = Math.min(...all.map(p => p[0])) - pad, y0 = Math.min(...all.map(p => p[1])) - pad;
  const nx = Math.ceil((Math.max(...all.map(p => p[0])) + pad - x0) / step), ny = Math.ceil((Math.max(...all.map(p => p[1])) + pad - y0) / step);
  const f = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    let d = Infinity;
    for (const s of strokes) for (let k = 1; k < s.length; k++) d = Math.min(d, toSegment(x0 + i * step, y0 + j * step, s[k - 1], s[k]));
    f.push(half - d + 1e-7);
  }
  const F = (i, j) => f[j * (nx + 1) + i], next = new Map(), at = new Map();
  const edge = (i, j, e) => {   // the name of a cell's edge, shared with the cell on its other side, and where it is crossed
    const [ax, ay, bx, by] = [[i, j, i + 1, j], [i + 1, j, i + 1, j + 1], [i, j + 1, i + 1, j + 1], [i, j, i, j + 1]][e];
    const key = `${ax},${ay},${bx - ax}`;
    if (!at.has(key)) { const a = F(ax, ay), t = a / (a - F(bx, by)); at.set(key, [x0 + (ax + (bx - ax) * t) * step, y0 + (ay + (by - ay) * t) * step]); }
    return key;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = [F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j + 1)], k = c.reduce((s, v, n) => s + (v > 0 ? 1 << n : 0), 0);
    if (k === 0 || k === 15) continue;
    const mid = c[0] + c[1] + c[2] + c[3] > 0;
    const runs = k === 5 ? (mid ? [[0, 1], [2, 3]] : [[0, 3], [2, 1]]) : k === 10 ? (mid ? [[3, 0], [1, 2]] : [[1, 0], [3, 2]]) : CROSS[k];
    for (const [a, b] of runs) next.set(edge(i, j, a), edge(i, j, b));
  }
  const loops = [];
  while (next.size) {
    const loop = [], first = next.keys().next().value;
    for (let k = first; next.has(k);) { loop.push(at.get(k)); const n = next.get(k); next.delete(k); k = n; }
    if (loop.length > 5) loops.push(thinned(loop, 0.0025));
  }
  return loops;
}

/** A closed loop with the points left out that lie within `tol` of the line between their neighbours. */
function thinned(loop, tol) {
  const half = loop.length >> 1, keep = (from, to) => {
    let far = 0, at = -1;
    for (let i = from + 1; i < to; i++) { const d = toSegment(...loop[i % loop.length], loop[from % loop.length], loop[to % loop.length]); if (d > far) { far = d; at = i; } }
    return far > tol ? [...keep(from, at), ...keep(at, to)] : [loop[from % loop.length]];
  };
  return [...keep(0, half), ...keep(half, loop.length)];
}

/** A line of the narrow capitals `cap` tall, as [{ x, strokes }] each centred on its own x; `fit` is the length it fills. */
export function lineOf(text, cap, half, fit) {
  const missing = [...text].filter(ch => !GLYPHS[ch]);
  if (missing.length) throw new Error(`no engraved letter for ${missing.join(' ')}`);
  const k = cap - 2 * half, glyphs = [...text].map(ch => ({ w: GLYPHS[ch].w * WIDE, s: GLYPHS[ch].s.map(({ p, c }) => ({ c, p: p.map(([a, b, r = 0]) => [a * WIDE, b, r * WIDE]) })) }));
  const wide = glyphs.map(g => g.w * k + 2 * half), gap = (fit - wide.reduce((a, b) => a + b, 0)) / (glyphs.length - 1);
  let x = -fit / 2;
  return glyphs.map((g, i) => {
    const mid = x + wide[i] / 2; x += wide[i] + gap;
    return { x: mid, strokes: g.s.map(s => bent(s).map(([a, b]) => [(a - g.w / 2) * k, (b - 0.5) * k])) };
  });
}

// ------------------------------------------------------------------------------------------- the ring

/** Halve a triangle's longest side until none is longer than FINE: two triangles that share a side always halve it alike. */
function split(a, b, c, give) {
  const l = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])), k = l.indexOf(Math.max(...l));
  if (l[k] <= FINE) { give(a); give(b); give(c); return; }
  const [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  split(p, m, r, give); split(m, q, r, give);
}

/**
 * Collects the brushed parts of the ring in one mesh. Every point gets the brushing's coordinates (U round the ring, V
 * across it) and the direction of the grain as a tangent: faces cut round the letters are made of triangles of all sizes,
 * and without a tangent of its own each would mirror the room in its own direction.
 */
function collector() {
  const P = [], N = [], U = [], T = [], C = [];
  const put = (p, n, shade, near) => {
    const r = Math.hypot(p[0], p[1]), a = Math.atan2(p[1], p[0]);
    // the angle nearest the piece's own middle, so a piece never runs over the place where angles start again
    const turn = a + TAU * Math.round((near - a) / TAU);
    P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(shade, shade, shade);
    U.push(turn / TAU * REPS, -r / TILE); T.push(-Math.sin(a), Math.cos(a), 0, 1);
  };
  const out = {
    /** A flat face at height h inside `outer`, with `holes` left open. */
    flat(outer, holes, h, shade, near) {
      const loops = [outer, ...holes], all = loops.flat(), v = l => l.map(p => new THREE.Vector2(p[0], p[1]));
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(outer), holes.map(v))) {
        const [A, B, Q] = [all[a], all[b], all[c]], up = (B[0] - A[0]) * (Q[1] - A[1]) - (Q[0] - A[0]) * (B[1] - A[1]) > 0;
        split(...(up ? [A, B, Q] : [A, Q, B]), p => put([p[0], p[1], h], [0, 0, 1], shade, near));
      }
    },
    /** A band between two closed loops of equal length, the first above; normals lean from n0 to n1 (up part of the normal). */
    band(l0, h0, l1, h1, nz0, nz1, s0, s1, near) {
      const n = l0.length, side = l0.map((p, i) => {
        const a = l0[(i + n - 1) % n], b = l0[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];   // to the left of travel: into the letter
      });
      const lean = (i, nz) => { const k = Math.sqrt(1 - nz * nz); return [side[i][0] * k, side[i][1] * k, nz]; };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, A = [...l0[i], h0], B = [...l0[j], h0], E = [...l1[j], h1], G = [...l1[i], h1];
        for (const [p, k, nz, s] of [[A, i, nz0, s0], [B, j, nz0, s0], [E, j, nz1, s1], [A, i, nz0, s0], [E, j, nz1, s1], [G, i, nz1, s1]]) put(p, lean(k, nz), s, near);
      }
    },
    /** A turned surface: [r, h, nr, nh, shade] points from the outside in, between two clock angles (whole degrees). */
    turned(run, c0 = 0, c1 = SEG) {
      for (let c = c0; c < c1; c++) for (let k = 0; k + 1 < run.length; k++) {
        const near = Math.PI / 2 - (c + 0.5) * DEG;
        const at = (q, deg) => { const [x, y] = polar(1, deg); return [[x * q[0], y * q[0], q[1]], [x * q[2], y * q[2], q[3]], q[4], near]; };
        const A = at(run[k], c), B = at(run[k], c + 1), E = at(run[k + 1], c + 1), G = at(run[k + 1], c);
        for (const v of [A, E, B, A, G, E]) put(...v);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['tangent', T, 4], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
      return g;
    },
  };
  return out;
}

/** A piece of the ring's flat between two radii and two clock angles (whole degrees), as an outline. */
function cell(r0, r1, c0, c1) {
  const out = [];
  for (let c = c0; c <= c1; c++) out.push(polar(r1, c));
  for (let c = c1; c >= c0; c--) out.push(polar(r0, c));
  return out;
}

/**
 * Cut a shape into the face: the walls round each loop, rolled like a stamped groove, and the floor go to `cut`; the islands
 * left standing inside a letter to `ring`.
 */
function engrave(ring, cut, loops, h, near, half) {
  const w1 = loops.map(l => insetPoly(l, half * 0.3)), w2 = loops.map(l => insetPoly(l, half * 0.62));
  loops.forEach((l, i) => {
    cut.band(l, h, w1[i], h - CUT * 0.66, 0.42, 0.5, 1, 0.8, near);
    cut.band(w1[i], h - CUT * 0.66, w2[i], h - CUT, 0.5, 0.97, 0.8, 0.64, near);
  });
  const outer = w2.filter(l => polyArea(l) > 0), inner = w2.filter(l => polyArea(l) < 0);
  outer.forEach((l, i) => cut.flat(l, i ? [] : inner, h - CUT, 0.64, near));   // only a letter of one outline has openings
  for (const l of loops) if (polyArea(l) < 0) ring.flat(l.slice().reverse(), [], h, 1, near);
}

export function buildBack({ M, F = {}, report }) {
  const warn = line => report.warnings.push(`back: ${line}`);
  const group = new THREE.Group(), seen = new THREE.Group();
  seen.name = 'back, as seen from behind';
  seen.rotation.y = Math.PI;
  group.add(seen);
  const mesh = (geometry, material, name) => { const m = new THREE.Mesh(geometry, material); m.name = name; m.castShadow = false; m.receiveShadow = true; seen.add(m); return m; };

  // ---- the ring
  const ring = collector(), cut = collector(), R = D.backR, s = Math.SQRT1_2;
  const inside = D.backGlassR + 0.02, LETTERS = [16.15, 18.72];   // the flat the words are cut in lies between these
  // the side, run a little up into the case, and the rolled edge
  ring.turned([[R, -0.15, 1, 0, 0.45], [R, 0.06, 1, 0, 0.9], [R, H - EDGE, 1, 0, 1]]);
  ring.turned([[R, H - EDGE, 0.94, 0.34, 1], [R - EDGE * 0.3, H - EDGE * 0.3, s, s, 1], [R - EDGE, H, 0.34, 0.94, 1]]);
  ring.turned([[R - EDGE, H, 0, 1, 1], [LETTERS[1], H, 0, 1, 1]]);
  ring.turned([[LETTERS[0], H, 0, 1, 1], [STEP_R + 0.05, H, 0, 1, 1]]);
  // the turned line: a fine groove, its outer wall steep, coming up to the lower inner ring
  ring.turned([[STEP_R + 0.05, H, -0.7, 0.71, 0.85], [STEP_R, H - 0.075, -0.7, 0.71, 0.45]]);
  ring.turned([[STEP_R, H - 0.075, 0.6, 0.8, 0.5], [STEP_R - 0.05, INNER_H, 0.6, 0.8, 1]]);
  // the inner ring, dimples cut out of the band they lie in
  const HOLED = [HOLE_AT - HOLE_R - 0.12, HOLE_AT + HOLE_R + 0.12];
  ring.turned([[STEP_R - 0.05, INNER_H, 0, 1, 1], [HOLED[1], INNER_H, 0, 1, 1]]);
  ring.turned([[HOLED[0], INNER_H, 0, 1, 1], [inside + 0.06, INNER_H, 0, 1, 1]]);
  ring.turned([[inside + 0.06, INNER_H, -0.34, 0.94, 1], [inside, INNER_H - 0.06, -0.94, 0.34, 0.9]]);
  ring.turned([[inside, INNER_H - 0.06, -1, 0, 0.6], [inside, H - GLASS_THICK - 0.1, -1, 0, 0.3]]);
  const dish = [];
  HOLES.forEach((deg, i) => {
    const [x, y] = polar(HOLE_AT, deg), near = Math.PI / 2 - deg * DEG, rim = [];
    for (let k = 0; k < 40; k++) rim.push([x + HOLE_R * Math.cos(TAU * k / 40), y + HOLE_R * Math.sin(TAU * k / 40)]);
    ring.flat(cell(...HOLED, deg - 5, deg + 5), [rim], INNER_H, 1, near);
    ring.turned([[HOLED[1], INNER_H, 0, 1, 1], [HOLED[0], INNER_H, 0, 1, 1]], deg + 5, HOLES[(i + 1) % 6] + (i === 5 ? 360 : 0) - 5);
    dish.push([x, y]);
  });

  // ---- the words
  const taken = [], cuts = [];
  for (const [text, deg, span] of WORDS) {
    const loops = [], line = lineOf(text, CAP, HALF, span * DEG * TEXT_R);
    for (const { x, strokes } of line) {
      if (!strokes.length) continue;
      const c = (deg + x / TEXT_R / DEG) * DEG, [px, py] = polar(TEXT_R, c / DEG);
      loops.push(outlines(strokes, HALF).map(l => l.map(([a, b]) => [px + a * Math.cos(c) + b * Math.sin(c), py - a * Math.sin(c) + b * Math.cos(c)])));
    }
    if (loops.length !== text.replace(/ /g, '').length) warn(`${text} has ${loops.length} letters`);
    cuts.push([Math.floor(deg - span / 2 - 1), Math.ceil(deg + span / 2 + 1), loops, text]);
  }
  {
    const c = SCRIPT.deg * DEG, [px, py] = polar(SCRIPT.r, SCRIPT.deg);
    const loops = script('sinn', SCRIPT.width).map(({ pts }) => {
      const l = pts.map(([a, b]) => [px + a * Math.cos(c) + b * Math.sin(c), py - a * Math.sin(c) + b * Math.cos(c)]);
      return [polyArea(l) < 0 ? l.reverse() : l];
    });
    cuts.push([SCRIPT.deg - 14, SCRIPT.deg + 14, loops, 'Sinn']);
  }
  for (const [c0, c1, letters, text] of cuts) {
    const near = Math.PI / 2 - (c0 + c1) / 2 * DEG;
    for (const p of letters.flat(2)) {
      const r = Math.hypot(p[0], p[1]), a = ((Math.atan2(p[0], p[1]) / DEG - c0) % 360 + 360) % 360;
      if (r < LETTERS[0] + 0.02 || r > LETTERS[1] - 0.02 || a < 0.1 || a > c1 - c0 - 0.1) { warn(`${text} runs out of its place on the ring (r ${r.toFixed(2)}, ${a.toFixed(1)} degrees in)`); break; }
    }
    ring.flat(cell(...LETTERS, c0, c1), letters.flatMap(ls => ls.filter(l => polyArea(l) > 0)), H, 1, near);
    for (const ls of letters) engrave(ring, cut, ls, H, near, text === 'Sinn' ? SCRIPT.half : HALF);
    taken.push([c0, c1]);
  }
  // the plain ring between the words
  taken.sort((a, b) => a[0] - b[0]);
  taken.forEach(([, c1], i) => {
    const to = i + 1 < taken.length ? taken[i + 1][0] : taken[0][0] + 360;
    if (to < c1) warn('two words of the engraving run into each other');
    ring.turned([[LETTERS[1], H, 0, 1, 1], [LETTERS[0], H, 0, 1, 1]], c1, to);
  });
  const turned = M.brushedAO.clone();
  turned.normalScale.set(0.26, 0.26);   // a finer, calmer grain than a link's, as the photographs show it
  mesh(ring.geometry(), turned, 'back ring');
  // the grooves are smooth and lie in their own shade, so the words read against bright steel and dark alike
  const groove = new THREE.MeshPhysicalMaterial({ color: 0x9a9b9e, metalness: 1, roughness: 0.3, vertexColors: true });
  mesh(cut.geometry(), groove, 'back engraving');

  // ---- the dimples: a crisp rim and a shallow dish, left matt by the cutter
  const matt = new THREE.MeshPhysicalMaterial({ color: 0xa3a2a2, metalness: 1, roughness: 0.55 });
  {
    const run = [], n = 9;
    for (let k = 0; k <= n; k++) { const t = k / n, r = (HOLE_R - 0.05) * (1 - t); run.push([Math.max(r, 1e-4), -HOLE_DEEP + (HOLE_DEEP - HOLE_WALL) * (1 - t) ** 2]); }
    const pieces = dish.map(([x, y]) => {
      const g = lathe([[[HOLE_R, 0], [HOLE_R - 0.05, -HOLE_WALL]], run], { segs: 40 });
      return g.translate(x, y, INNER_H);
    });
    const P = [], N = [], I = [];
    for (const g of pieces) { const at = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + at); g.dispose(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    mesh(g, matt, 'back key dimples');
  }

  // ---- the window's seat, polished: a flat under the glass's edge and a wall down past the rotor
  const under = GLASS_H - GLASS_THICK;
  mesh(lathe([[[inside + 0.1, under], [SEAT[0] + 0.05, under]], [[SEAT[0] + 0.05, under], [SEAT[0], under - 0.05]], [[SEAT[0], under - 0.05], [SEAT[1], -1.9]]], {
    segs: 240, shade: (r, z) => (z < under - 0.1 ? 0.6 : 0.9),
  }), F.steelAO || M.polishedAO, 'back seat');

  // ---- the window: flat, with a ground bevel round it that shows as a pale ring in every picture
  const pane = M.crystal.clone();
  pane.specularIntensity = M.crystal.specularIntensity * 0.35;   // the movement must read through it
  mesh(new THREE.CircleGeometry(GLASS_FLAT, 180).translate(0, 0, GLASS_H), pane, 'crystal back').renderOrder = 3;
  // STATED TRICK: a bevel on clear sapphire bends the light of the whole room into it; it is drawn as a thin veil of grey
  const veil = new THREE.MeshPhysicalMaterial({ color: 0xc3cccf, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.45, depthWrite: false, specularIntensity: 0.6 });
  mesh(lathe([[[D.backGlassR, GLASS_H - GLASS_CHAMFER], [GLASS_FLAT, GLASS_H]]], { segs: 240 }), veil, 'crystal back edge').renderOrder = 2;

  if (under < -D.mvtBackZ + 0.1) warn(`the window's inner face (h ${under.toFixed(2)}) touches the movement at ${(-D.mvtBackZ).toFixed(2)}`);
  if (GLASS_H > H) warn('the window stands proud of the steel');
  const dispose = () => { for (const m of [turned, groove, matt, veil, pane]) m.dispose(); };
  return { group, dispose };
}

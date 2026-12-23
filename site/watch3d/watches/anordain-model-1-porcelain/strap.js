// The Model 1's leather strap: smooth calf over a tan lining, in two pieces, with painted edges, waxed stitches, punched
// holes, a fixed and a sliding loop, and the little steel levers of the spring bars. Where it runs and how thick it is come
// from S (strapband.js); the pin buckle on its end is buckle.js.
// From porcelain-main-white-giedra-black.webp (39.85 px a mm: pores, stitches, painted edge), wornwound-hand-bag.jpg (the
// buckle end), strap-page-dsc02597 (the tip, the loops' pressed lines) and look/back-solid.jpg (lining, fold, lever).
//
// Each piece is swept along its line. The leather has one coordinate p all along: 0 to the end on the outside, below 0 round
// the spring bar and on along the inside to where the fold's end is glued down, and on the short piece past its end round the
// buckle's bar. Two sets of maps: a small tile (pores and grain) and one plan of both pieces along p (stitch holes, creases,
// the pressed line by the edge), which the leather's own shader adds to the tile.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, merge, rng } from '../../kit/geo.js';
import { kept as saved } from '../../kit/kept.js';
import { smooth } from './strapband.js';
import { WORDMARK, drawWordmark, soften } from './back.js';

const RT = 0.55, RB = 0.3;                // NOT IN DIMS: [R] 0.45 of painted edge shows from above; the lining's corner [E]
const FOLD = 8, STEP = 0.24;              // NOT IN DIMS: [R] the leather comes 8 mm back inside, look/back-solid.jpg; its thickness [E]
const ROW_END = 20.5, ROW_BAR = 4.9;      // NOT IN DIMS: [R] the two rows across, this far short of the buckle's bar, wornwound-hand-bag.jpg at its stitches' 20.4 px a mm
const THREAD = 0.27;                      // NOT IN DIMS: [R] half a thread's width: 0.55 on the front picture
const LEVER = { in: 2.3, at: 1.3, r: 0.85, slot: 3.4 };   // NOT IN DIMS: [R] mainspring-caseback.jpg: from the side, from the bar; the knob; its slot's length
const STAMP = { x: 3.9, from: 11 };       // NOT IN DIMS: [R] the stamped word's x-height, look/back-solid.jpg; where it begins [E]
const TILE = 16, SIDE = 12;               // mm to a tile of the leather's grain; steps along one side of the square round a hole

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };

/** gridGeo wound to face the way `out` points at its middle. */
export function sheet(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), k = ((ni >> 1) * nj + (nj >> 1)) * 3, n = g.attributes.normal.array;
  return n[k] * out[0] + n[k + 1] * out[1] + n[k + 2] * out[2] < 0 ? gridGeo(ni, nj, pos, uv, { flip: true }) : g;
}

export async function buildStrap({ id, M, F, S, look, report }) {
  const o = S.o, group = new THREE.Group(); group.name = 'strap';
  const add = (list, mat, name) => { const m = new THREE.Mesh(merge(list), mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const leather = [], lining = [], stamped = [], edge = [], thread = [], steel = [], tube = [];

  // the plan of both pieces, the short one's row above the long one's: mm along p from p0, and half a piece's width
  const loose = S.uP + Math.PI * o.foldR + FOLD + 2, PLAN = { w: 4096, h: 1024, p0: -(Math.PI * o.barWrap + FOLD + 1), half: o.width / 2 + 0.6 };       // the loops lie past `loose`
  PLAN.len = Math.max(o.long, loose + 1.4 * (o.width + 6)) + 1 - PLAN.p0;

  // ---------------------------------------------------------------- the two pieces: line, faces, outline
  const lines = { short: S.shortLine, long: S.longLine }, end = { short: S.uP, long: o.long }, kept = new Map();
  const line = (piece, s) => { const key = piece + s; let q = kept.get(key); if (!q) kept.set(key, q = lines[piece](s)); return q; };
  const at = (piece, s, x, off, out) => { const q = line(piece, s); out[0] = x; out[1] = q.P[0] + q.N[0] * off; out[2] = q.P[1] + q.N[1] * off; };
  /** Unit normal of the face `off` out of the line, on `side`: worked out from the curve, so that strips and hole squares meet without a crease. */
  const normals = new Map();
  const normalAt = (piece, s, off, side) => {
    const key = `${piece}${side}${s.toFixed(4)}`; let v = normals.get(key); if (v) return v;
    const a = [0, 0, 0], b = [0, 0, 0], lim = piece === 'short' ? S.uP : o.long, s0 = Math.max(0, s - 0.15), s1 = Math.min(lim, s + 0.15); at(piece, s0, 0, side * off(s0), a); at(piece, s1, 0, side * off(s1), b);
    const l = Math.hypot(b[1] - a[1], b[2] - a[2]), N = line(piece, s).N; v = [0, (b[2] - a[2]) / l, (a[1] - b[1]) / l]; if ((v[1] * N[0] + v[2] * N[1]) * side < 0) v = v.map((c) => -c);
    normals.set(key, v); return v;
  };
  const facing = (piece, s, k) => { const q = line(piece, s); return [0, q.N[0] * k, q.N[1] * k]; };
  /** The faces: on the short piece both swell to the fold round the buckle's bar; the lining lies a leather's thickness in from the fold's end. */
  const top = (piece, s) => { const t = S.faces(s).top; return piece === 'long' ? t : t + (o.foldR - t) * smooth((s - S.uP + 6.5) / 6.5); };
  const folded = (piece, s) => s <= FOLD || (piece === 'short' && s >= S.uP - FOLD - 1);
  const under = (piece, s) => {
    const u = S.faces(s).under;
    if (piece === 'long') return folded(piece, s) ? u : u - STEP * (1 - smooth((s - FOLD) / 9));
    if (folded(piece, s)) return s <= FOLD ? u : u + (o.foldR - u) * smooth((s - S.uP + 6.5) / 6.5);
    return u - STEP * Math.max(1 - smooth((s - FOLD) / 9), smooth((s - S.uP + FOLD + 10) / 9));
  };
  const slot0 = S.uP - o.slotBack, slotAt = (s) => { const d = s - slot0; return d <= 0 ? 0 : d >= o.slot ? o.slot : Math.sqrt(o.slot ** 2 - (o.slot - d) ** 2); };
  const CELL = 1.6, tip0 = o.long - o.tip;                                 // half the square of leather round a punched hole
  const stations = {
    short: [...range(0, FOLD, 9), FOLD + 0.01, ...range(FOLD + 1, S.uP - FOLD - 2, 46), S.uP - FOLD - 1.01, S.uP - FOLD - 1, ...range(S.uP - FOLD, slot0 - 0.4, 5), ...range(0, 1, 14).map((t) => slot0 + o.slotBack * t * t)],
    long: (() => {
      const s = [...range(0, FOLD, 9), FOLD + 0.01, ...range(FOLD + 1, S.holeS[0] - CELL - 1, 38)];
      S.holeS.forEach((h, i) => { s.push(...range(h - CELL, h + CELL, SIDE)); const n = S.holeS[i + 1]; if (n) s.push(...range(h + CELL, n - CELL, 4).slice(1, -1)); });
      const last = s[s.length - 1]; if (last < tip0 - 1) s.push(...range(last, tip0, Math.ceil(tip0 - last)).slice(1));
      const from = s[s.length - 1]; return [...s, ...range(0, 1, 40).slice(1).map((t) => from + (o.long - from) * (1 - (1 - t) ** 2.2))];
    })(),
  };
  /** The outline: s, half width, and the outward normal along s and x. Only the tip leans; the sides count as straight. */
  const outline = (piece) => stations[piece].map((s, i, all) => {
    const half = piece === 'short' ? (v) => S.width(v) / 2 : S.longHalf, h = half(s);
    if (piece === 'short' || s < tip0) return { s, h, ns: 0, nx: 1 };
    if (i === all.length - 1) return { s, h: 0, ns: 1, nx: 0 };
    const a = all[i - 1], b = all[i + 1], dh = half(b) - half(a), l = Math.hypot(b - a, dh);
    return { s, h, ns: -dh / l, nx: (b - a) / l };
  });
  const inset = (q, d) => [q.s - q.ns * d, Math.max(0.004, q.h - q.nx * d)];

  // ---------------------------------------------------------------- maps' coordinates
  const tileUV = (p, x, t) => { t[0] = p / TILE; t[1] = x / TILE; };
  /** Give a piece of leather its place on the plan: uv holds (p, x) in tiles. */
  const onPlan = (g, piece) => { const uv = g.attributes.uv, b = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { b[i * 2] = (uv.getX(i) * TILE - PLAN.p0) / PLAN.len; b[i * 2 + 1] = (piece === 'short' ? 0.75 : 0.25) + uv.getY(i) * TILE / (4 * PLAN.half); } g.setAttribute('uv1', new THREE.BufferAttribute(b, 2)); return g; };

  // ---------------------------------------------------------------- the pieces
  const C9 = range(0, 1, 9), wrapAt = { bar: Math.PI * o.barWrap, buckle: Math.PI * o.foldR };
  for (const piece of ['short', 'long']) {
    const first = leather.length, O = outline(piece), skinRow = O.map((q) => inset(q, RT)), backRow = O.map((q) => inset(q, RB));
    const middle = (h) => Math.min(CELL, 0.3 * h);
    /** One face of the piece between two rows, `off` out of the line on the `side` it lies; uvp gives the leather's p. */
    const panel = (list, rows, i0, i1, cols, x, off, side, uvp) => { if (i1 <= i0) return;
      const g = sheet(i1 - i0 + 1, cols, (i, j, out) => at(piece, rows[i0 + i][0], x(rows[i0 + i], j), side * off(rows[i0 + i][0]), out),
        (i, j, t) => tileUV(uvp(rows[i0 + i][0]), x(rows[i0 + i], j), t), facing(piece, rows[(i0 + i1) >> 1][0], side));
      for (let i = i0; i <= i1; i++) for (let j = 0; j < cols; j++) g.attributes.normal.setXYZ((i - i0) * cols + j, ...normalAt(piece, rows[i][0], off, side));
      list.push(g); };
    const last = O.length - 1, iFold = stations[piece].indexOf(FOLD), iBack = piece === 'short' ? stations.short.indexOf(S.uP - FOLD - 1) : -1;
    const inside = (s) => (s <= FOLD ? -wrapAt.bar - s : S.uP + wrapAt.buckle + (S.uP - s));      // p on the folded-in leather
    const holeAt = (rows, h) => rows.findIndex((r) => Math.abs(r[0] - (h - CELL)) < 1e-6);
    for (const side of [1, -1]) {
      const from = piece === 'short' ? (r) => slotAt(r[0]) : (r) => middle(r[1]), x = (r, j) => side * (from(r) + (r[1] - from(r)) * C9[j]);
      panel(leather, skinRow, 0, last, 10, x, (s) => top(piece, s), 1, (s) => s);
      panel(leather, backRow, 0, iFold, 10, x, (s) => under(piece, s), -1, inside);
      panel(lining, backRow, iFold + 1, piece === 'short' ? iBack - 1 : last, 10, x, (s) => under(piece, s), -1, (s) => s);
      if (piece === 'short') panel(leather, backRow, iBack, last, 10, x, (s) => under(piece, s), -1, inside);
      // the painted edge: a rounded corner, the wall, a smaller corner
      const A = range(0, 90, 6).map((a) => [Math.cos(a * DEG), Math.sin(a * DEG)]), prof = [...A.map(([c, n]) => [RT * (1 - n), 1, RT * (1 - c)]), ...A.slice().reverse().map(([c, n]) => [RB * (1 - n), -1, RB * (1 - c)])];
      edge.push(sheet(O.length, prof.length, (i, j, out) => { const [d, k, drop] = prof[j], [s, h] = inset(O[i], d); at(piece, s, side * h, k > 0 ? top(piece, s) - drop : drop - under(piece, O[i].s), out); }, null, [side, 0, 0]));
      if (piece === 'short') {     // the walls of the tang's slot
        const s = range(0, 1, 16).map((t) => slot0 + o.slotBack * t * t);
        edge.push(sheet(s.length, 2, (i, j, out) => at(piece, s[i], side * slotAt(s[i]), j ? top(piece, s[i]) : -under(piece, s[i]), out), null, [-side, 0, 0]));
      }
    }
    if (piece === 'long') {        // the middle strip, whole between the holes and cut round each of them
      const strip = (r, j) => middle(r[1]) * (j / 4 - 1), R = o.holeR;
      for (const [list, rows, off, side, begin, uvp] of [[leather, skinRow, (s) => top(piece, s), 1, 0, (s) => s], [lining, backRow, (s) => under(piece, s), -1, iFold + 1, (s) => s]]) {
        let i0 = begin;
        for (const h of S.holeS) {
          const i = holeAt(rows, h); panel(list, rows, i0, i, 9, strip, off, side, uvp); i0 = i + SIDE;
          // from the square's rim in to the hole, whose lip is pressed down a little
          const steps = [[1, 0], [0.6, 0], [0.25, 0], [0.12, -0.02], [0.03, -0.07], [0, -0.16]];
          const spot = (a, f) => { const q = a % (4 * SIDE), e = Math.floor(q / SIDE), t = (q % SIDE) / SIDE * 2 - 1, [u, v] = [[1, t], [-t, 1], [-1, -t], [t, -1]][e], c = CELL * f + R * (1 - f) / Math.hypot(u, v); return [h + u * c, v * c]; };
          const g = sheet(4 * SIDE + 1, steps.length, (a, j, out) => {
            const [f, dip] = steps[j], [s, y] = spot(a, f); at(piece, s, y, side > 0 ? top(piece, s) + dip : -under(piece, s) - dip, out);
          }, (a, j, uv) => tileUV(...spot(a, steps[j][0]), uv), facing(piece, h, side));
          for (let a = 0; a <= 4 * SIDE; a++) for (let j = 0; j < 3; j++) g.attributes.normal.setXYZ(a * steps.length + j, ...normalAt(piece, spot(a, steps[j][0])[0], off, side));
          list.push(g);
        }
        panel(list, rows, i0, last, 9, strip, off, side, uvp);
      }
      panel(leather, backRow, 0, iFold, 9, strip, (s) => under(piece, s), -1, inside);
      for (const h of S.holeS) tube.push(gridGeo(49, 2, (a, j, out) => { const b = TAU * a / 48, s = h + R * Math.cos(b); at(piece, s, R * Math.sin(b), j ? top(piece, s) - 0.15 : 0.15 - under(piece, s), out); }));
    }
    // round the spring bar, and the short piece round the buckle's bar
    for (const w of [{ s: 0, R: o.barWrap, dir: -1, x0: 0, cap: true }, ...(piece === 'short' ? [{ s: S.uP, R: o.foldR, dir: 1, x0: o.slot }] : [])]) {
      const q = line(piece, w.s), h = S.width(w.s) / 2, A = range(0, Math.PI, 18);
      const put = (a, r, x, out) => { const c = Math.cos(a) * r, t = Math.sin(a) * r * w.dir; out[0] = x; out[1] = q.P[0] + q.N[0] * c + q.T[0] * t; out[2] = q.P[1] + q.N[1] * c + q.T[1] * t; };
      const outward = [0, q.T[0] * w.dir, q.T[1] * w.dir];
      for (const side of [1, -1]) {
        const inner = (a) => h - RT + (RT - RB) * a / Math.PI, x = (i, j) => side * (w.x0 + (inner(A[i]) - w.x0) * j / 9);
        leather.push(sheet(A.length, 10, (i, j, out) => put(A[i], w.R, x(i, j), out), (i, j, t) => tileUV(w.s + w.dir * A[i] * w.R, x(i, j), t), outward));
        const cp = [...range(0, 90, 6).map((a) => [1 - Math.sin(a * DEG), 1 - Math.cos(a * DEG)]), [0, 1.6], [0, 99]];
        edge.push(sheet(A.length, cp.length, (i, j, out) => { const r = h - inner(A[i]), [d, e] = cp[j]; put(A[i], Math.max(0.03, w.R - r * e), side * (h - r * d), out); }, null, [side, 0, 0]));
        if (w.x0) edge.push(sheet(A.length, 2, (i, j, out) => put(A[i], j ? w.R : 0.03, side * w.x0, out), null, [-side, 0, 0]));
      }
    }
    // the cut end of the folded-in leather, standing on the lining
    for (const [s, k, on] of [[FOLD, 1, true], [S.uP - FOLD - 1, -1, piece === 'short']]) if (on) {
      const h = S.width(s) / 2 - RB, q = line(piece, s);
      edge.push(sheet(9, 2, (i, j, out) => at(piece, s, h * (i / 4 - 1), -S.faces(s).under + j * (STEP + 0.02), out), null, [0, q.T[0] * k, q.T[1] * k]));
    }
    for (const g of leather.slice(first)) onPlan(g, piece);
  }

  // ---------------------------------------------------------------- the stitches, on both faces, each from hole to hole
  const holes = { short: [], long: [] }, troughs = { short: [], long: [] };
  const sew = (piece, path, tack) => {
    const acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = acc[acc.length - 1], n = Math.round(total / o.stitch);
    const point = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); return path[i - 1].map((v, k) => v + (path[i][k] - v) * t); };
    const one = (a, b, off, face) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], NI = face > 0 ? 17 : 10, NJ = face > 0 ? 11 : 8;
      thread.push(sheet(NI, NJ, (i, j, out) => {
        const t = i / (NI - 1), b0 = TAU * ((j - (NJ >> 1)) / (NJ - 1) + 0.25), w = Math.sin(Math.PI * Math.min(1, Math.max(0, 0.06 + 0.88 * t))) ** 0.35;
        // the thread leaves one hole on one side and enters the next on the other
        const r = THREAD * w, y = off + 0.13 * (1 - 2 * t) + r * Math.cos(b0), g = 0.1 + 0.8 * t;
        const s = a[0] + d[0] * l * g + e[0] * y, x = a[1] + d[1] * l * g + e[1] * y;
        const z = -0.34 + 0.34 * Math.sin(Math.PI * t) ** 0.45 + r * 0.85 * Math.sin(b0);
        at(piece, s, x, face > 0 ? top(piece, s) + z : -under(piece, s) - z, out);
      }, (i, j, t) => { t[0] = 5 * i / (NI - 1); t[1] = 2 * j / (NJ - 1); }, facing(piece, a[0], face)));
    };
    for (let k = 0; k <= n; k++) holes[piece].push(point(total * k / n));
    for (let k = 0; k < n; k++) { const a = point(total * k / n), b = point(total * (k + 1) / n), twice = tack && (k === 0 || k === n - 1);
      for (const face of [1, -1]) for (const off of twice ? [-0.27, 0.27] : [0]) one(a, b, off, face); }
    troughs[piece].push(path);
  };
  for (const side of [1, -1]) sew('short', range(o.stitchAt, S.uP - ROW_END, 40).map((s) => [s, side * (S.width(s) / 2 - o.stitchIn)]), true);
  for (const back of [ROW_END, ROW_BAR]) { const s = S.uP - back, h = S.width(s) / 2 - o.stitchIn; sew('short', range(-h, h, 12).map((x) => [s, x]), false); }
  const half = outline('long').map((q) => [q.s - q.ns * o.stitchIn, q.h - q.nx * o.stitchIn]).filter((q) => q[0] >= o.stitchAt && q[1] > 0);
  half.unshift([o.stitchAt, S.longHalf(o.stitchAt) - o.stitchIn]);
  sew('long', [...half, ...half.slice().reverse().map(([s, x]) => [s, -x])], true);

  // ---------------------------------------------------------------- the loops
  const pieces = leather.length, seams = [loose];
  for (const back of o.loops) {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, hx = S.width(u) / 2 + 0.3, R = 1.25, T = o.loopT, w = o.loopW / 2, bev = 0.32;
    const low = -under('short', u) - 0.12, hi = S.lift(s) + top('long', s) + 0.1;
    const path = [];               // once round the inside, anticlockwise from the middle of the underside, with its outward normal
    const put = (x, y, nx, ny) => path.push([x, y, nx, ny]), corner = (cx, cy, a0) => { for (const a of range(a0, a0 + 90, 8)) put(cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)); };
    for (const x of [0, 0.04, 0.08, 0.2, ...range(1.2, hx - R - 0.8, 5)]) put(x, low, 0, -1);
    corner(hx - R, low + R, 270); corner(hx - R, hi - R, 0); for (const x of range(hx - R - 0.8, -(hx - R - 0.8), 12)) put(x, hi, 0, 1);
    corner(-hx + R, hi - R, 90); corner(-hx + R, low + R, 180); for (const x of [...range(-(hx - R - 0.8), -1.2, 5), -0.2, -0.08, -0.04, 0]) put(x, low, 0, -1);
    const run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])); });
    seams.push(loose + run[run.length - 1] * 0.6);
    const pos = (i, a, t, out) => { const p = path[i], seam = p[3] < -0.99 ? 0.2 * Math.max(0, 1 - Math.abs(p[0]) / 0.08) : 0, d = Math.max(0, t - seam * (t / T)), y = p[1] + p[3] * d; out[0] = p[0] + p[2] * d; out[1] = q.P[0] + q.N[0] * y + q.T[0] * a; out[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const mid = path.findIndex((p) => p[3] > 0.99) + 6, up = [0, q.N[0], q.N[1]];
    // the outside with a line pressed along each edge, the bevelled and painted edges, and the inside
    const across = [...new Set([...range(-1, 1, 8).map((a) => a * (w - bev)), ...[-1, 1].flatMap((k) => [0.62, 0.72, 0.82, 0.92, 1.02].map((d) => k * (w - d)))])].sort((a, b) => a - b);
    const faceSheet = (cols, t, list, dir) => { const g = sheet(path.length, cols.length, (i, j, out) => pos(i, cols[j], t(cols[j]), out), (i, j, v) => { v[0] = (loose + run[i] * 0.6) / TILE; v[1] = cols[j] / TILE; }, [0, 0, 0]);
      const n = g.attributes.normal, k = mid * cols.length + (cols.length >> 1); list.push((n.getY(k) * up[1] + n.getZ(k) * up[2]) * dir < 0 ? gridGeo(path.length, cols.length, (i, j, out) => pos(i, cols[j], t(cols[j]), out), (i, j, v) => { v[0] = (loose + run[i] * 0.6) / TILE; v[1] = cols[j] / TILE; }, { flip: true }) : g); };
    faceSheet(across, (a) => T - 0.07 * Math.max(0, 1 - Math.abs(w - 0.82 - Math.abs(a)) / 0.12), leather, 1);
    faceSheet([-w + 0.05, 0, w - 0.05], () => 0, lining, -1);
    for (const k of [1, -1]) { const e = [[w - bev, T], [w - bev * 0.4, T - bev * 0.22], [w, T - bev], [w, 0.12], [w - 0.05, 0]];
      const make = (flip) => gridGeo(path.length, e.length, (i, j, out) => pos(i, k * e[j][0], e[j][1], out), null, { flip }), g = make(false), n = g.attributes.normal, m = mid * e.length + 2;
      edge.push((n.getY(m) * q.T[0] + n.getZ(m) * q.T[1]) * k < 0 ? make(true) : g); }
  }

  for (const g of leather.slice(pieces)) onPlan(g, 'short');        // the plan is plain past the short piece's end

  // ---------------------------------------------------------------- the levers of the quick-release bars, on the inside of the folds
  const lever = { short: S.width(0) / 2 - LEVER.in, long: -(S.width(0) / 2 - LEVER.in) };      // towards the crown at 12, away from it at 6
  for (const piece of ['short', 'long']) {
    const g = lathe([[[LEVER.r * 0.5, -0.5], [LEVER.r * 0.5, 0.05]], [[LEVER.r * 0.5, 0.05], [LEVER.r, 0.12], ...range(0, 90, 7).map((a) => [LEVER.r * Math.cos(a * DEG) ** 0.8, 0.22 + 0.42 * Math.sin(a * DEG)])]], { segs: 28 });
    const q = line(piece, LEVER.at), n = new THREE.Vector3(0, -q.N[0], -q.N[1]), t = [0, 0, 0]; at(piece, LEVER.at, lever[piece], -under(piece, LEVER.at), t);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)); g.translate(...t); steel.push(g);
  }

  // ---------------------------------------------------------------- the leather's tile and the plan of both pieces
  const shell = !!look.shine, own = [], N = 1024, Q = 512, LT = 8;
  const data = (size, fill, srgb) => { const t = new THREE.DataTexture(fill, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; own.push(t); return t; };
  /** Normal and grey colour bytes from a tiling height field (mm) and a tiling grey one. */
  const mapBytes = (size, mm, ht, grey) => {
    const n = new Uint8Array(size * size * 4), c = new Uint8Array(size * size * 4), k = size / mm / 2, w = (v) => (v + size) % size;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const a = -(ht[y * size + w(x + 1)] - ht[y * size + w(x - 1)]) * k, b = -(ht[w(y + 1) * size + x] - ht[w(y - 1) * size + x]) * k, l = Math.hypot(a, b, 1), e = (y * size + x) * 4;
      n[e] = (a / l * 0.5 + 0.5) * 255; n[e + 1] = (b / l * 0.5 + 0.5) * 255; n[e + 2] = (0.5 / l + 0.5) * 255; n[e + 3] = c[e + 3] = 255; c[e] = c[e + 1] = c[e + 2] = Math.max(0, Math.min(255, grey[y * size + x] * 255));
    }
    return [{ data: n, width: size, height: size }, { data: c, width: size, height: size }];
  };
  const maps = (size, mm, ht, grey) => { const [n, c] = mapBytes(size, mm, ht, grey); return { normalMap: data(size, n.data), map: data(size, c.data, true) }; };
  const k = STAMP.x / 195, sw = (WORDMARK.width + 60) * k, sh = 330 * k;
  const [tileNrm, tileCol, pc, napNrm, napCol, sc, nc] = await saved(id, 'strap', [look.strap, shell], () => {
    const r = rng(1838);
    /** Smooth tiling noise: cells across the tile. */
    const noise = (size, cells) => { const g = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1), out = new Float32Array(size * size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x / size * cells, v = y / size * cells, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j), q = (p, s) => g[(s % cells) * cells + p % cells]; out[y * size + x] = (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }
      return out; };
    const ht = new Float32Array(N * N), grey = new Float32Array(N * N).fill(0.94), soft = noise(N, 24), fine = noise(N, 170), broad = noise(N, 7);
    for (let i = 0; i < ht.length; i++) ht[i] = shell ? broad[i] * 0.02 + soft[i] * 0.0015 : soft[i] * 0.006 + fine[i] * 0.003;     // [R] shell cordovan: M1-Large-Plum-Fume-black-cord.webp, no pores, a few broad rolls
    if (!shell) {                                 // [R] the front picture: fine round pores, 0.1 mm across and 0.3 apart
      const cells = 54, step = N / cells;
      for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
        const cx = (i + 0.5 * (j % 2) + r() * 0.8) * step, cy = (j + r() * 0.8) * step, a = 0.5 + (r() - 0.5) * 1.6, big = r(), wide = 1.7 + big * 0.9, long = wide * (1 + r() * 0.6), deep = 0.009 + big * 0.009, c = Math.cos(a), s = Math.sin(a);
        for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const u = (x * c + y * s) / long, v = (y * c - x * s) / wide, g = Math.exp(-(u * u + v * v)), k = ((Math.round(cy) + y + N) % N) * N + (Math.round(cx) + x + N) % N; if (g > 0.02) { ht[k] -= deep * g; grey[k] -= 0.55 * g; } }
      }
    }
    const [tn, tc] = mapBytes(N, TILE, ht, grey);
    // the plan: red is shade, green and blue the slopes of what is pressed into the leather
    const [, x] = canvas(PLAN.w, PLAN.h), [planCv, z] = canvas(PLAN.w, PLAN.h), kx = PLAN.w / PLAN.len, ky = PLAN.h / (4 * PLAN.half), rowY = { short: PLAN.h * 0.25, long: PLAN.h * 0.75 };
    const plan = (g, piece, draw) => { g.save(); g.beginPath(); g.rect(0, rowY[piece] - PLAN.h / 4, PLAN.w, PLAN.h / 2); g.clip(); g.translate(-PLAN.p0 * kx, rowY[piece]); g.scale(kx, -ky); draw(); g.restore(); };
    const blank = (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, PLAN.w, PLAN.h); g.lineCap = g.lineJoin = 'round'; };
    /** The canvas as millimetres down from the face, black being 0.25. */
    const depth = () => { const p = x.getImageData(0, 0, PLAN.w, PLAN.h).data, d = new Float32Array(PLAN.w * PLAN.h); for (let i = 0; i < d.length; i++) d[i] = (255 - p[i * 4]) / 255 * 0.25; return d; };
    const dent = (g, s, v, rad, dark) => { const f = g.createRadialGradient(s, v, 0, s, v, rad); f.addColorStop(0, `rgba(0,0,0,${dark})`); f.addColorStop(0.45, `rgba(0,0,0,${dark * 0.8})`); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.beginPath(); g.arc(s, v, rad, 0, TAU); g.fill(); };
    const stroke = (g, path, wide, style) => { g.strokeStyle = style; g.lineWidth = wide; g.beginPath(); path.forEach(([s, v], i) => (i ? g.lineTo(s, v) : g.moveTo(s, v))); g.stroke(); };
    blank(x); blank(z);
    for (const piece of ['short', 'long']) plan(x, piece, () => { for (const path of troughs[piece]) stroke(x, path, 0.8, 'rgba(0,0,0,0.36)'); });       // the thread draws the leather down along its row
    const down = soften(depth(), PLAN.w, PLAN.h, [11, 9, 7]);
    // [R] the front picture: smooth near the lugs but for a few broad, shallow creases, here added straight to the depths
    if (!shell) for (const [row, a, b, n] of [['short', 2, 20, 5], ['short', 32, 44, 2], ['long', 2, 22, 5], ['long', 67, 77, 2]]) for (let i = 0; i < n; i++) {
      const l = 4 + r() * 6, v0 = (r() - 0.5) * (o.width - 6 - l), s0 = a + (i + r()) / n * (b - a), deep = 0.006 + r() * 0.006, wide = 0.35 + r() * 0.3, w1 = r() * TAU, w2 = r() * TAU;
      for (let j = Math.round(rowY[row] - (v0 + l / 2) * ky); j <= rowY[row] - (v0 - l / 2) * ky; j++) {
        const v = (rowY[row] - j) / ky - v0, c = (s0 + 0.35 * Math.sin(v * 0.6 + w1) + 0.12 * Math.sin(v * 1.7 + w2) - PLAN.p0) * kx, fade = Math.cos(Math.PI * v / l) ** 2, reach = Math.ceil(3 * wide * kx);
        for (let q = -reach; q <= reach; q++) down[j * PLAN.w + Math.round(c) + q] += deep * fade * Math.exp(-(((Math.round(c) + q - c) / kx / wide) ** 2));
      }
    }
    blank(x);
    for (const piece of ['short', 'long']) {
      const rim = outline(piece).map((q) => inset(q, RT + 0.42));
      plan(x, piece, () => {          // x: what is pressed in sharply
        for (const [s, v] of holes[piece]) dent(x, s, v, 0.75, 0.75);
        for (const k of [1, -1]) stroke(x, rim.map(([s, h]) => [s, k * h]), 0.1, 'rgba(0,0,0,0.16)');
        // the slot the lever slides in, open to the bar
        const p = -wrapAt.bar - LEVER.at, v = lever[piece], d = -Math.sign(v); stroke(x, [[p, v], [p, v + d * LEVER.slot]], 1.1, 'rgba(0,0,0,0.95)');
      });
      plan(z, piece, () => {          // z: the shade
        if (piece === 'short') for (const p of seams) stroke(z, [[p, -4], [p, 4]], 0.14, 'rgba(0,0,0,0.9)');
        for (const [s, v] of holes[piece]) dent(z, s, v, 0.55, 0.95);
        const p = -wrapAt.bar - LEVER.at, v = lever[piece], d = -Math.sign(v); z.lineCap = 'round'; stroke(z, [[p, v], [p, v + d * LEVER.slot]], 1.0, 'rgba(0,0,0,0.93)');
      });
    }
    const pressed = soften(depth(), PLAN.w, PLAN.h, [1, 1]), im = z.getImageData(0, 0, PLAN.w, PLAN.h), W = PLAN.w, last = PLAN.h - 1;
    for (let i = 0; i < down.length; i++) down[i] += pressed[i];
    for (let j = 0; j <= last; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, along = (down[i < W - 1 ? k + 1 : k] - down[i ? k - 1 : k]) / 2 * kx, across = (down[j ? k - W : k] - down[j < last ? k + W : k]) / 2 * ky;
      im.data[k * 4 + 1] = 127 + r() + 100 * along; im.data[k * 4 + 2] = 127 + r() + 100 * across;       // dithered, for the creases are only a few steps deep
    }
    z.putImageData(im, 0, 0);
    // the lining: a short nap, and the maker's name stamped into the short piece without ink
    const nap = new Float32Array(Q * Q), tone = new Float32Array(Q * Q), coarse = noise(Q, 14), mid = noise(Q, 60);
    for (let k = 0; k < Q * 26; k++) { const cx = r() * Q, cy = r() * Q, a = r() * TAU, l = 3 + r() * 9, v = (r() - 0.45) * 0.012; for (let t = 0; t < l; t++) nap[((Math.floor(cy + Math.sin(a) * t) + Q) % Q) * Q + (Math.floor(cx + Math.cos(a) * t) + Q) % Q] += v; }
    for (let i = 0; i < nap.length; i++) { nap[i] += mid[i] * 0.006; tone[i] = 0.92 + coarse[i] * 0.02 + mid[i] * 0.03 + nap[i] * 3; }
    const [nn, nc2] = mapBytes(Q, LT, nap, tone);
    const dots = Q / LT * 0.75, Y = { width: Math.ceil(sw * dots), height: Math.ceil(sh * dots) }, [, y] = canvas(Y.width, Y.height);
    y.fillStyle = '#000'; y.fillRect(0, 0, Y.width, Y.height); y.fillStyle = '#fff'; y.setTransform(dots, 0, 0, -dots, Y.width / 2, Y.height / 2); drawWordmark(y, k);
    const word = y.getImageData(0, 0, Y.width, Y.height).data, [scCv, sx] = canvas(Y.width, Y.height), si = sx.createImageData(Y.width, Y.height), [ncCv, nx] = canvas(Y.width, Y.height), ni = nx.createImageData(Y.width, Y.height);
    const wd = (i, j, w = 3) => { let s = 0, n = 0; for (let b = -w; b <= w; b += w) for (let a = -w; a <= w; a += w) { s += word[(Math.min(Y.height - 1, Math.max(0, j + b)) * Y.width + Math.min(Y.width - 1, Math.max(0, i + a))) * 4]; n++; } return s / n / 255; };
    for (let j = 0; j < Y.height; j++) for (let i = 0; i < Y.width; i++) {
      const e = (j * Y.width + i) * 4, a = (wd(i + 2, j) - wd(i - 2, j)) / 4 * dots * 0.22, b = (wd(i, j - 2) - wd(i, j + 2)) / 4 * dots * 0.22, l = Math.hypot(a, b, 1), c = wd(i, j);
      ni.data.set([(a / l * 0.5 + 0.5) * 255, (b / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], e);
      const rim = Math.min(1, Math.hypot(a, b) * 1.2); si.data.set([0, 0, 0, Math.min(255, 255 * (0.16 * c + 0.34 * rim))], e);
    }
    nx.putImageData(ni, 0, 0); sx.putImageData(si, 0, 0);
    return [tn, tc, planCv, nn, nc2, scCv, ncCv];
  });
  const tile = { normalMap: data(N, tileNrm.data), map: data(N, tileCol.data, true) };
  const planMap = new THREE.CanvasTexture(pc); planMap.channel = 1; planMap.anisotropy = M.maxAniso;

  const calf = new THREE.MeshPhysicalMaterial({ color: look.leather, ...tile, aoMap: planMap, metalness: 0, clearcoatMap: tile.map, roughness: shell ? 0.36 : 0.52, clearcoat: shell ? 0.6 : 0.24, clearcoatRoughness: shell ? 0.16 : 0.42 });
  calf.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 pressed = texture2D( aoMap, vAoMapUv ).rgb;\ndiffuseColor.rgb *= pressed.r;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + tbn * vec3( ( pressed.gb - 0.5 ) * 2.55, 0.0 ) );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( 0.95, roughnessFactor, pressed.r );')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= pressed.r;');
  };
  calf.customProgramCacheKey = () => 'model-1 calf';

  const strand = new Float32Array(64 * 64), white = new Float32Array(64 * 64).fill(1); for (let i = 0; i < strand.length; i++) strand[i] = 0.05 * Math.abs(Math.sin(Math.PI * ((i % 64) + Math.floor(i / 64)) / 64));       // twisted to the left, a strand every half millimetre
  const suede = { color: look.lining, metalness: 0, roughness: 0.94 }, napMaps = { normalMap: data(Q, napNrm.data), map: data(Q, napCol.data, true) };
  const rescale = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TILE / LT, uv.getY(i) * TILE / LT); return g; };
  const pic = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = M.maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // the stamp lies on the lining as a skin of shade and slopes; [R] it reads towards the bar, look/back-solid.jpg
  const s0 = STAMP.from, nI = Math.ceil(sw), stampMat = new THREE.MeshStandardMaterial({ color: look.lining, map: pic(sc, true), normalMap: pic(nc), roughness: 0.94, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  stamped.push(sheet(nI + 1, 9, (i, j, out) => at('short', s0 + sw * i / nI, sh * (j / 8 - 0.5), -under('short', s0 + sw * i / nI) - 0.012, out), (i, j, t) => { t[0] = 1 - i / nI; t[1] = 1 - j / 8; }, facing('short', s0 + sw / 2, -1)));

  add(leather, calf, 'strap-leather');
  add(lining.map(rescale), new THREE.MeshStandardMaterial({ ...suede, ...napMaps }), 'strap-lining');
  const skin = add(stamped, stampMat, 'strap-stamp'); skin.castShadow = false; skin.renderOrder = 2;
  add(edge, new THREE.MeshPhysicalMaterial({ color: 0x101213, metalness: 0, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }), 'strap-edges');
  add(tube, new THREE.MeshStandardMaterial({ color: new THREE.Color(look.lining).multiplyScalar(0.35), metalness: 0, roughness: 0.95, side: THREE.DoubleSide }), 'strap-holes');
  add(thread, new THREE.MeshPhysicalMaterial({ color: look.thread, normalMap: maps(64, 0.5, strand, white).normalMap, metalness: 0, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.35 }), 'strap-stitches');
  add(steel, F.steel, 'strap-levers');
  let triangles = 0; group.traverse((m) => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.strap = { ...S.summary, triangles };
  return { group };
}

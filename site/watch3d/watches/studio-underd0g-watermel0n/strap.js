// The strap: black Epsom calf by The Strap Tailor, in two pieces, with painted edges, sunk black stitches, punched holes, a fixed and a
// free loop. Where it runs and how thick it is come from S (band.js); the buckle is buckle.js.
// From 01WMB_1.png (54 px a mm, the grain and the stitches), the maker's product card of this strap (19 px a mm, straight on: how a stitch
// lies, the doubled first one) and ww-gen3-four-watches-straps.jpg (flat: the buckle end, the loops, the holes, the tip).
//
// Each piece is swept along its line. The leather has one coordinate p all along: 0 to the end on the outside, below 0 round the spring
// bar and on along the inside to where the fold's end is glued down, and on the short piece past its end round the buckle's bar. Two sets
// of maps: a tile of the pressed grain, always at its true size, and one plan of both pieces along p (stitch holes, the groove the thread
// pulls), which the leather's own shader adds to the tile. No canvas here, so node can build the strap and check it.
// Every mesh belongs to one piece, 'strap short, ...' or 'strap long, ...': the wrist view slides the long one through the buckle.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, merge, rng } from '../../kit/geo.js';
import { kept as saved } from '../../kit/kept.js';
import { smooth } from './band.js';
import { COL } from './finish.js';

const RT = 0.3, RB = 0.25;                // NOT IN DIMS: [R] the painted edge is a line of 0.15 to 0.2 from above, 01WMB_1.png; the lining's corner [E]
const FOLD = 8, STEP = 0.24;              // NOT IN DIMS: [E] how far the leather comes back inside, and its thickness
const PAD = 0.3, PAD_IN = 4.6;            // NOT IN DIMS: [E] the padding: the face is this much lower at the edge, and flat from here in
const SEW_IN = 2.35;                      // NOT IN DIMS: [R] the row's distance from the edge: 2.3 on the product card, 2.3 to 2.6 on 01WMB_1.png
const SEW_AT = 3.4;                       // NOT IN DIMS: [R] the first hole, along the strap from the bar: 2.7 (card), 3.6 (01WMB_1.png), 3.9 (flat picture)
const CROSS = 12.9;                       // NOT IN DIMS: [R] the row across, between the loops, this far short of the buckle's bar: brown strap of the flat picture, 13.3
const BARS = [5.3, 5.95], BAR_IN = 2.7;   // NOT IN DIMS: [R] beside the fixed loop two threads run in from each edge, this far short of the bar, this long
const THREAD = 0.33, SLANT = 0.22;        // NOT IN DIMS: [R] half a stitch's width, and how far each end stands off the row: product card
const TILE = 32, SIDE = 12;               // mm to a tile of the grain; steps along one side of the square round a hole
const SHIFT = [13.7, 5.3];                // the long piece takes its grain from another place on the tile, so 12 and 6 o'clock differ

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** The pressed grain of Epsom calf as a tile of heights (mm, 0 at a pebble's top) and creases (0 deep in one, 1 on a pebble). */
function epsom(S, mm, r) {
  const N = S / 2;
  const ACROSS = 2.0, ALONG = 1.6, NX = mm / ACROSS, NY = mm / ALONG;
  const wave = (cells) => { const g = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1); return (u, v) => { const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, a = s * s * (3 - 2 * s), b = t * t * (3 - 2 * t), m = i % cells, m1 = (i + 1) % cells, n = (j % cells) * cells, n1 = ((j + 1) % cells) * cells; return (g[n + m] * (1 - a) + g[n + m1] * a) * (1 - b) + (g[n1 + m] * (1 - a) + g[n1 + m1] * a) * b; }; };
  const bendA = wave(7), bendB = wave(7), fineA = wave(23), fineB = wave(23), fold = wave(96), folds = wave(61), roll = wave(40), open = wave(11), pore = wave(260);
  // the pebbles stand on two families of diagonals: cell (a, b) has its middle at a + b half steps across and a - b along
  const K = 12, P = 2 * NX, Q = 2 * NY, seed = new Float32Array(P * Q * K), wrap = (v, n) => { const w = v % n; return w < 0 ? w + n : w; };   // v and n are whole numbers
  for (let k = 0; k < seed.length; k++) seed[k] = r();
  /** How deep the crease between two pebbles is, 0 to 1: most are full, about one in six is barely there, so that the two read as one long one. */
  const between = (k, m) => { const x = Math.sin((Math.min(k, m) + 1) * 12.9898 + (Math.max(k, m) + 1) * 0.078233) * 43758.5453, q = x - Math.floor(x); return q < 0.16 ? 0.12 + q : 0.55 + 0.45 * q; };
  const ease = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
  const h = new Float32Array(N * N), crease = new Float32Array(N * N), pts = new Float64Array(3 * 40), JIT = 0.32, PITCH = 1 / Math.hypot(1 / ACROSS, 1 / ALONG);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, along = (u + 0.016 * bendA(u, v) + 0.0035 * fineA(u, v)) * NY, across = (v + 0.016 * bendB(u, v) + 0.0035 * fineB(u, v)) * NX, a = across + along, b = across - along, ia = Math.floor(a) | 0, ib = Math.floor(b) | 0;      // whole numbers kept as such wrap much faster
    let n = 0, best = 0, bd = 9;
    for (let m = -1; m <= 1; m++) for (let o = -1; o <= 1; o++) {
      const ca = ia + m, cb = ib + o, k = (wrap(ca - cb, Q) * P + wrap(ca + cb, P)) * K, x = ca + 0.5 + JIT * (seed[k] - 0.5), y = cb + 0.5 + JIT * (seed[k + 1] - 0.5), split = seed[k + 2] < 0.07 ? 0.25 : 0;
      for (let e = split ? -1 : 0, last = split ? 1 : 0; e <= last; e += 2) { const px = x + e * split, py = y - e * split * (seed[k + 2] < 0.05 ? 1 : -1), d = (px - a) ** 2 + (py - b) ** 2; pts[n] = px; pts[n + 1] = py; pts[n + 2] = k; if (d < bd) { bd = d; best = n; } n += 3; }
    }
    let edge = 9, second = 9, k1 = 0, k2 = 0; const x0 = pts[best], y0 = pts[best + 1], k0 = pts[best + 2];
    for (let k = 0; k < n; k += 3) if (k !== best) { const dx = pts[k] - x0, dy = pts[k + 1] - y0, l = Math.hypot(dx, dy), e = ((pts[k] + x0) / 2 - a) * dx / l + ((pts[k + 1] + y0) / 2 - b) * dy / l; if (e < edge) { second = edge; k2 = k1; edge = e; k1 = pts[k + 2]; } else if (e < second) { second = e; k2 = pts[k + 2]; } }
    // a cushion: a broad top, soft shoulders over the last third, rounded where two creases meet
    const w1 = Math.exp(-edge * 11), w2 = Math.exp(-second * 11), near = Math.max(0, -Math.log(w1 + w2) / 11) * PITCH, full = (between(k0, k1) * w1 + between(k0, k2) * w2) / (w1 + w2);
    const da = a - x0, db = b - y0, p = (da - db) / 2 * ALONG, q = (da + db) / 2 * ACROSS, wide = 0.36 + 0.07 * open(u, v), dip = (1 - Math.min(1, near / wide)) ** 2.3 * full, k = i + j * N;
    // one pebble in three is cut by a short shallow wrinkle or two, mostly across the strap
    let cut = 0;
    if (seed[k0 + 3] < 0.36) for (let n = 0; n < (seed[k0 + 3] < 0.14 ? 2 : 1); n++) { const c = (seed[k0 + 4 + n] - 0.5) * 0.7, m = (seed[k0 + 6 + n] - 0.5) * 0.9, d = p - c - q * (seed[k0 + 8] - 0.5) * 0.6 - 0.05 * Math.sin(q * 6 + 9 * c); cut = Math.max(cut, Math.exp(-((d / 0.09) ** 2)) * ease((0.85 - Math.abs(q - m)) / 0.45)); }
    crease[k] = 1 - Math.max(dip, 0.35 * cut);
    h[k] = -0.19 * dip - 0.055 * cut - 0.13 * (p * p / 0.64 + q * q) + ((seed[k0 + 9] - 0.5) * p + (seed[k0 + 10] - 0.5) * q) * 0.14 + 0.05 * roll(u, v) + 0.03 * seed[k0 + 11];
  }
  // the ridges of the sum are worn round
  // one pass along the rows and one down the columns, round the tile's edges; the two points at the ends of a row are done apart
  const soft = (f, n) => {
    const g = new Float32Array(N * N);
    for (let t = 0; t < n; t++) {
      g.set(f);
      for (let o = 0; o < N * N; o += N) {
        f[o] = 0.5 * g[o] + 0.25 * (g[o + 1] + g[o + N - 1]);
        for (let k = o + 1; k < o + N - 1; k++) f[k] = 0.5 * g[k] + 0.25 * (g[k + 1] + g[k - 1]);
        f[o + N - 1] = 0.5 * g[o + N - 1] + 0.25 * (g[o] + g[o + N - 2]);
      }
      g.set(f);
      for (let j = 0; j < N; j++) {
        const o = j * N, next = ((j + 1) % N) * N, prev = ((j - 1 + N) % N) * N;
        for (let i = 0; i < N; i++) f[o + i] = 0.5 * g[o + i] + 0.25 * (g[next + i] + g[prev + i]);
      }
    }
  };
  soft(h, 14); soft(crease, 2);
  // twice as fine, with the skin's own wrinkles of 0.2 to 0.4 mm and its pores over everything
  const twice = (f, more) => { const g = new Float32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i >> 1, y = j >> 1, x1 = (x + (i & 1)) % N, y1 = (y + (j & 1)) % N; g[j * S + i] = (f[y * N + x] + f[y * N + x1] + f[y1 * N + x] + f[y1 * N + x1]) / 4 + (more ? more(i / S, j / S) : 0); } return g; };
  return { h: twice(h, (u, v) => 0.009 * Math.hypot(fold(u, v), 0.25) + 0.008 * Math.hypot(folds(u, v), 0.25) + 0.0025 * pore(u, v)), crease: twice(crease) };
}

/** gridGeo wound to face the way `out` points at its middle. */
export function sheet(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), k = ((ni >> 1) * nj + (nj >> 1)) * 3, n = g.attributes.normal.array;
  return n[k] * out[0] + n[k + 1] * out[1] + n[k + 2] * out[2] < 0 ? gridGeo(ni, nj, pos, uv, { flip: true }) : g;
}

export async function buildStrap({ M, S, renderer, report }) {
  const most = renderer ? renderer.capabilities.maxTextureSize : 4096;   // the kit lowers it on phones and tablets
  const o = S.o, group = new THREE.Group(); group.name = 'strap';
  const add = (list, mat, name) => { const g = merge(list); for (const p of list) if (p !== g) p.dispose(); const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const both = () => ({ short: [], long: [] }), leathers = both(), linings = both(), edges = both(), threads = both(), tube = [], inLoop = [];

  // the plan of both pieces, the short one's row above the long one's: mm along p from p0, and half a piece's width
  const PLAN = { w: Math.min(4096, most), h: Math.min(1024, most / 2), p0: -(Math.PI * o.barWrap + FOLD + 1), half: o.width / 2 + 0.6 };
  PLAN.len = Math.max(o.long, S.uP + Math.PI * o.foldR + FOLD) + 1.5 - PLAN.p0;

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
  /** The padding: how much lower the outside lies at d from the edge. None where the leather is folded round a bar. */
  const padded = (piece, s) => PAD * smooth((s - 1) / 7) * (piece === 'short' ? smooth((S.uP - 2 - s) / 6) : 1);
  const drop = (piece, s, d) => padded(piece, s) * (1 - smooth(d / PAD_IN)), slope = (piece, s, d) => { const t = d / PAD_IN; return t >= 1 ? 0 : padded(piece, s) * 6 * t * (1 - t) / PAD_IN; };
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
  /** The outline drawn in by d. Near the point the drawn-in rows would run back over each other, so none passes the last. */
  const inset = (O, d) => { const far = O[O.length - 1], end = far.s - far.ns * d; return O.map((q, i) => { const s = q.s - q.ns * d; return [far.ns ? Math.min(s, end - (O.length - 1 - i) * 0.0005) : s, Math.max(0.004, q.h - q.nx * d)]; }); };

  // ---------------------------------------------------------------- maps' coordinates
  const tileUV = (p, x, t) => { t[0] = p / TILE; t[1] = x / TILE; };
  /** Give a piece of leather its place on the plan: uv holds (p, x) in tiles. */
  const onPlan = (g, piece) => { const uv = g.attributes.uv, b = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { const p = uv.getX(i), v = uv.getY(i); b[i * 2] = (p * TILE - PLAN.p0) / PLAN.len; b[i * 2 + 1] = (piece === 'short' ? 0.75 : 0.25) + v * TILE / (4 * PLAN.half); if (piece === 'long') uv.setXY(i, p + SHIFT[0] / TILE, v + SHIFT[1] / TILE); } g.setAttribute('uv1', new THREE.BufferAttribute(b, 2)); return g; };

  // ---------------------------------------------------------------- the pieces
  const C9 = range(0, 1, 9), wrapAt = { bar: Math.PI * o.barWrap, buckle: Math.PI * o.foldR };
  for (const piece of ['short', 'long']) {
    const leather = leathers[piece], lining = linings[piece], edge = edges[piece], O = outline(piece), skinRow = inset(O, RT), backRow = inset(O, RB);
    const middle = (h) => Math.min(CELL, 0.3 * h);
    /** One face of the piece between two rows, `off` out of the line on the `side` it lies; uvp gives the leather's p. */
    const panel = (list, rows, i0, i1, cols, x, off, side, uvp) => { if (i1 <= i0) return;
      const g = sheet(i1 - i0 + 1, cols, (i, j, out) => { const r = rows[i0 + i], v = x(r, j); at(piece, r[0], v, side * off(r[0]) - (side > 0 ? drop(piece, r[0], r[1] + RT - Math.abs(v)) : 0), out); },
        (i, j, t) => tileUV(uvp(rows[i0 + i][0]), x(rows[i0 + i], j), t), facing(piece, rows[(i0 + i1) >> 1][0], side));
      for (let i = i0; i <= i1; i++) for (let j = 0; j < cols; j++) { const n = normalAt(piece, rows[i][0], off, side), v = x(rows[i], j), k = side > 0 ? slope(piece, rows[i][0], rows[i][1] + RT - Math.abs(v)) * Math.sign(v) : 0, l = Math.hypot(1, k); g.attributes.normal.setXYZ((i - i0) * cols + j, k / l, n[1] / l, n[2] / l); }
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
      const rims = prof.map(([d]) => inset(O, d));
      edge.push(sheet(O.length, prof.length, (i, j, out) => { const [, k, dip] = prof[j], [s, h] = rims[j][i]; at(piece, s, side * h, k > 0 ? top(piece, s) - dip - drop(piece, s, RT) : dip - under(piece, s), out); }, null, [side, 0, 0]));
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
    for (const g of leather) onPlan(g, piece);
  }

  // ---------------------------------------------------------------- the stitches, on both faces, each from hole to hole
  const holes = both(), troughs = both();
  /** One stitch from a to b on a face: it leaves one hole on one side of the row and enters the next on the other, x growing with s. */
  const one = (piece, a, b, off, face, slant = SLANT) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], turn = d[0] < -0.02 ? -1 : 1, e = [-d[1] * turn, d[0] * turn], NI = face > 0 ? 13 : 8, NJ = face > 0 ? 9 : 7;
    threads[piece].push(sheet(NI, NJ, (i, j, out) => {
      const t = i / (NI - 1), b0 = TAU * ((j - (NJ >> 1)) / (NJ - 1) + 0.25), w = Math.sin(Math.PI * Math.min(1, Math.max(0, 0.06 + 0.88 * t))) ** 0.16;
      const y = off + slant * (2 * t - 1) * turn + THREAD * w * Math.cos(b0), g = 0.03 + 0.94 * t;
      const s = a[0] + d[0] * l * g + e[0] * y, x = a[1] + d[1] * l * g + e[1] * y, z = -0.18 + 0.08 * Math.sin(Math.PI * t) ** 0.4 + THREAD * 0.55 * w * Math.sin(b0);
      at(piece, s, x, face > 0 ? top(piece, s) - drop(piece, s, (piece === 'short' ? S.width(s) / 2 : S.longHalf(s)) - Math.abs(x)) + z : -under(piece, s) - z, out);
    }, (i, j, t) => { t[0] = i / (NI - 1); t[1] = 2 * j / (NJ - 1); }, facing(piece, a[0], face)));
  };
  const sew = (piece, path, doubled) => {
    const acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = acc[acc.length - 1], n = Math.round(total / o.stitch);
    const point = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); return path[i - 1].map((v, k) => v + (path[i][k] - v) * t); };
    // a hole is round and soft, and the thread's end lies over half of it; the doubled stitch ends in two
    for (let k = 0; k <= n; k++) { const c = point(total * k / n), two = (k === 0 && doubled.includes(0)) || (k === n && doubled.includes(1)); for (const x of two ? [-0.33, 0.33] : [0]) holes[piece].push([c[0], c[1] + x]); }
    for (let k = 0; k < n; k++) { const a = point(total * k / n), b = point(total * (k + 1) / n), twice = (k === 0 && doubled.includes(0)) || (k === n - 1 && doubled.includes(1));
      for (const face of [1, -1]) for (const off of twice ? [-0.33, 0.33] : [0]) one(piece, a, b, off, face, twice ? 0.16 : SLANT); }
    troughs[piece].push(path);
  };
  const crossS = S.uP - CROSS, crossX = S.width(crossS) / 2 - SEW_IN;
  for (const side of [1, -1]) sew('short', range(SEW_AT, crossS, 40).map((s) => [s, side * (S.width(s) / 2 - SEW_IN)]), [0]);
  sew('short', range(-crossX, crossX, 12).map((x) => [crossS, x]), []);
  for (const back of BARS) for (const side of [1, -1]) { const s = S.uP - back, h = S.width(s) / 2, a = [s, side * (h - 0.25)], b = [s, side * (h - BAR_IN)]; one('short', a, b, 0, 1, 0); troughs.short.push([a, b]); holes.short.push(b); }
  const half = outline('long').map((q) => [q.s - q.ns * SEW_IN, q.h - q.nx * SEW_IN]).filter((q) => q[0] > SEW_AT && q[1] > 0);
  half.unshift([SEW_AT, S.longHalf(SEW_AT) - SEW_IN]);
  sew('long', [...half, ...half.slice().reverse().map(([s, x]) => [s, -x])], [0, 1]);

  // ---------------------------------------------------------------- the loops
  o.loops.forEach((back, nth) => {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, hx = S.width(u) / 2 + 0.45, R = 1, T = o.loopT, w = o.loopW[nth] / 2, bev = 0.32;
    const low = -under('short', u) - 0.12, hi = S.lift(s) + top('long', s) + 0.1;
    const path = [];               // once round the inside, anticlockwise from the middle of the underside, with its outward normal
    const put = (x, y, nx, ny) => path.push([x, y, nx, ny]), corner = (cx, cy, a0) => { for (const a of range(a0, a0 + 90, 8)) put(cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)); };
    for (const x of [0, 0.04, 0.08, 0.2, ...range(1.2, hx - R - 0.8, 5)]) put(x, low, 0, -1);
    corner(hx - R, low + R, 270); corner(hx - R, hi - R, 0); for (const x of range(hx - R - 0.8, -(hx - R - 0.8), 12)) put(x, hi, 0, 1);
    corner(-hx + R, hi - R, 90); corner(-hx + R, low + R, 180); for (const x of [...range(-(hx - R - 0.8), -1.2, 5), -0.2, -0.08, -0.04, 0]) put(x, low, 0, -1);
    const run = [0];      // along the outside, where the grain is seen
     path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0] + T * (p[2] - path[i - 1][2]), p[1] - path[i - 1][1] + T * (p[3] - path[i - 1][3]))); });
    const pos = (i, a, t, out) => { const p = path[i], seam = p[3] < -0.99 ? 0.2 * Math.max(0, 1 - Math.abs(p[0]) / 0.08) : 0, d = Math.max(0, t - seam * (t / T)), y = p[1] + p[3] * d; out[0] = p[0] + p[2] * d; out[1] = q.P[0] + q.N[0] * y + q.T[0] * a; out[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const mid = path.findIndex((p) => p[3] > 0.99) + 6, up = [0, q.N[0], q.N[1]];
    // the outside, the rounded and painted edges, and the inside
    const outsides = [], edge = edges.short;
    const across = range(-w + bev, w - bev, 8);
    const faceSheet = (cols, t, list, dir) => { const g = sheet(path.length, cols.length, (i, j, out) => pos(i, cols[j], t(cols[j]), out), (i, j, v) => { v[0] = (cols[j] + 9 + 14 * nth) / TILE; v[1] = (run[i] + 3) / TILE; }, [0, 0, 0]);
      const n = g.attributes.normal, k = mid * cols.length + (cols.length >> 1); list.push((n.getY(k) * up[1] + n.getZ(k) * up[2]) * dir < 0 ? gridGeo(path.length, cols.length, (i, j, out) => pos(i, cols[j], t(cols[j]), out), (i, j, v) => { v[0] = (cols[j] + 9 + 14 * nth) / TILE; v[1] = (run[i] + 3) / TILE; }, { flip: true }) : g); };
    faceSheet(across, () => T, outsides, 1);
    faceSheet([-w + 0.05, 0, w - 0.05], () => 0, inLoop, -1);
    for (const k of [1, -1]) { const e = [[w - bev, T], [w - bev * 0.62, T - bev * 0.08], [w - bev * 0.29, T - bev * 0.29], [w - bev * 0.08, T - bev * 0.62], [w, T - bev], [w, 0.12], [w - 0.05, 0]];
      const make = (flip) => gridGeo(path.length, e.length, (i, j, out) => pos(i, k * e[j][0], e[j][1], out), null, { flip }), g = make(false), n = g.attributes.normal, m = mid * e.length + 2;
      edge.push((n.getY(m) * q.T[0] + n.getZ(m) * q.T[1]) * k < 0 ? make(true) : g); }
    // the plan is plain where the fold ends inside: a loop has no stitches
    for (const g of outsides) { const n = g.attributes.uv.count, b = new Float32Array(2 * n); for (let i = 0; i < n; i++) { b[2 * i] = 0.4 / PLAN.len; b[2 * i + 1] = 0.75; } g.setAttribute('uv1', new THREE.BufferAttribute(b, 2)); leathers.short.push(g); }
  });


  // ---------------------------------------------------------------- the grain's tile and the plan of both pieces
  const own = [], N = Math.min(2048, most), { w: W, h: H } = PLAN, Q = 512, LT = 8;
  const data = (w, h, fill, wrap = THREE.RepeatWrapping) => { const t = new THREE.DataTexture(fill, w, h); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; t.needsUpdate = true; own.push(t); return t; };
  /** Normal-map bytes from a tiling height field (mm). */
  const reliefBytes = (size, mm, ht) => {
    const n = new Uint8Array(size * size * 4), k = size / mm / 2, m = size - 1;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const a = -(ht[y * size + ((x + 1) & m)] - ht[y * size + ((x - 1) & m)]) * k, b = -(ht[((y + 1) & m) * size + x] - ht[((y - 1) & m) * size + x]) * k, l = Math.hypot(a, b, 1), e = (y * size + x) * 4;
      n[e] = (a / l * 0.5 + 0.5) * 255; n[e + 1] = (b / l * 0.5 + 0.5) * 255; n[e + 2] = (0.5 / l + 0.5) * 255; n[e + 3] = 255;
    }
    return n;
  };
  const relief = (size, mm, ht) => data(size, size, reliefBytes(size, mm, ht));
  const [grainNrm, lookPic, plannedPic, poresPic] = await saved('studio-underd0g-watermel0n', 'strap', [N, W, H], () => {
    const r = rng(1901), { h: ht, crease } = epsom(N, TILE, r), look = new Uint8Array(N * N * 4);
    // red: how much light reaches the place, dark in the creases. green: roughness, a pebble's top being rubbed glossier than its sides
    for (let i = 0; i < ht.length; i++) { const c = crease[i], high = Math.min(1, Math.max(0, 1 + ht[i] / 0.22)); look[4 * i] = 255 * (0.3 + 0.26 * c + 0.44 * high); look[4 * i + 1] = 255 * (0.92 - 0.12 * c - 0.14 * high); look[4 * i + 3] = 255; }
    // the plan of both pieces: red is shade, green and blue the slopes of what is pressed in
    const deep = new Float32Array(W * H), shade = new Float32Array(W * H).fill(1), kx = W / PLAN.len, ky = H / (4 * PLAN.half), rowY = { short: H * 0.75, long: H * 0.25 };
    /** Presses a line from a to b into the plan: deep mm at its middle, falling off over rad; dark is how much of the light it takes. */
    const press = (piece, a, b, rad, mm, dark) => {
      const X = (p) => (p - PLAN.p0) * kx, Y = (v) => rowY[piece] + v * ky, d = [b[0] - a[0], b[1] - a[1]], l2 = d[0] ** 2 + d[1] ** 2 || 1, reach = rad * 2.2;
      for (let j = Math.max(0, Math.floor(Y(Math.min(a[1], b[1]) - reach))); j <= Math.min(H - 1, Y(Math.max(a[1], b[1]) + reach)); j++) for (let i = Math.max(0, Math.floor(X(Math.min(a[0], b[0]) - reach))); i <= Math.min(W - 1, X(Math.max(a[0], b[0]) + reach)); i++) {
        const p = i / kx + PLAN.p0 - a[0], v = (j - rowY[piece]) / ky - a[1], t = Math.min(1, Math.max(0, (p * d[0] + v * d[1]) / l2)), f = Math.exp(-(((p - d[0] * t) ** 2 + (v - d[1] * t) ** 2) / rad ** 2)), k = j * W + i;
        deep[k] = Math.max(deep[k], mm * f); shade[k] = Math.min(shade[k], 1 - dark * f);
      }
    };
    for (const piece of ['short', 'long']) {
      for (const path of troughs[piece]) for (let i = 1; i < path.length; i++) press(piece, path[i - 1], path[i], 0.7, 0.16, 0.35);      // the thread draws the leather down along its row
      for (const c of holes[piece]) press(piece, c, c, 0.24, 0.12, 0.6);
    }
    const planned = new Uint8Array(W * H * 4), byte = (v) => Math.max(0, Math.min(255, v));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, along = (deep[i < W - 1 ? k + 1 : k] - deep[i ? k - 1 : k]) / 2 * kx, across = (deep[j < H - 1 ? k + W : k] - deep[j ? k - W : k]) / 2 * ky;
      planned[4 * k] = byte(255 * shade[k]); planned[4 * k + 1] = byte(127.5 + 80 * along); planned[4 * k + 2] = byte(127.5 + 80 * across); planned[4 * k + 3] = 255;
    }
    const nap = new Float32Array(Q * Q);
    for (let k = 0; k < 9000; k++) { const x = Math.floor(r() * Q), y = Math.floor(r() * Q), d = 0.004 + 0.006 * r(); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) nap[((y + j + Q) % Q) * Q + (x + i + Q) % Q] -= d * Math.exp(-(i * i + j * j) / 1.6); }
    return [
      { data: reliefBytes(N, TILE, ht), width: N, height: N },
      { data: look, width: N, height: N },
      { data: planned, width: W, height: H },
      { data: reliefBytes(Q, LT, nap), width: Q, height: Q },
    ];
  });
  const planMap = data(W, H, plannedPic.data, THREE.ClampToEdgeWrapping); planMap.channel = 1;

  // ---------------------------------------------------------------- materials
  const mats = [], mat = (m) => { mats.push(m); return m; };
  /** The studio's key lamp is warm, and on black leather its reflection is most of what is seen: it came out brown. The photograph's black is
   *  cool in light and shade alike, so what these materials send back keeps its brightness and takes most of that cast. The display case
   *  lights the strap's lower half so little that it was lost against the case's black: there it is lifted. */
  const cool = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) * vec3( 1.0, 0.985, 1.07 ), 0.85 );\n#ifdef USE_ENVMAP\noutgoingLight *= mix( 1.7, 1.0, step( 0.6, envMapIntensity ) );\n#endif\n#include <opaque_fragment>'); };
  const cooled = (m) => { m.onBeforeCompile = cool; m.customProgramCacheKey = () => 'watermel0n cool black'; return mat(m); };
  const calf = mat(new THREE.MeshPhysicalMaterial({ color: 0x1d1d1f, specularIntensity: 0.65, normalScale: new THREE.Vector2(1.55, 1.55), normalMap: data(N, N, grainNrm.data), roughnessMap: data(N, N, lookPic.data), aoMap: planMap, metalness: 0, roughness: 1 }));
  calf.onBeforeCompile = (s) => {
    cool(s);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 pressed = texture2D( aoMap, vAoMapUv ).rgb;\nfloat open = pressed.r * texture2D( roughnessMap, vRoughnessMapUv ).r;\ndiffuseColor.rgb *= open;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + tbn * vec3( ( pressed.gb - 0.5 ) * 3.19, 0.0 ) );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( 0.95, roughnessFactor, pressed.r );')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= open;\nmaterial.specularColorBlended *= open;\nmaterial.specularF90 *= open;');
  };
  calf.customProgramCacheKey = () => 'watermel0n epsom';
  // the lining: smooth calf with fine pores
  const strand = new Float32Array(64 * 64);
  for (let i = 0; i < strand.length; i++) strand[i] = 0.05 * Math.abs(Math.sin(Math.PI * 2 * ((i >> 6) + (i % 64) / 2) / 64));       // two plies side by side, slowly twisted
  const pores = data(Q, Q, poresPic.data), smoothCalf = cooled(new THREE.MeshPhysicalMaterial({ color: 0x131314, metalness: 0, roughness: 0.8, specularIntensity: 0.4, normalMap: pores }));
  const loopSkin = mat(new THREE.MeshStandardMaterial({ color: 0x52392a, metalness: 0, roughness: 0.8, normalMap: pores }));       // [E] a light tan shows inside the loops in the flat picture, a few pixels of it
  const paint = cooled(new THREE.MeshPhysicalMaterial({ color: 0x141416, metalness: 0, roughness: 0.5 }));
  const cord = cooled(new THREE.MeshPhysicalMaterial({ color: 0x272729, normalMap: relief(64, 0.6, strand), metalness: 0, roughness: 0.75, specularIntensity: 0.5 }));
  const wall = mat(new THREE.MeshStandardMaterial({ color: 0x23150e, metalness: 0, roughness: 0.95, side: THREE.DoubleSide }));       // [R] the cut leather inside a hole is a dark red-brown
  const rescale = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TILE / LT, uv.getY(i) * TILE / LT); return g; };
  for (const piece of ['short', 'long']) {
    add(leathers[piece], calf, `strap ${piece}, leather`);
    add(linings[piece].map(rescale), smoothCalf, `strap ${piece}, lining`);
    add(edges[piece], paint, `strap ${piece}, edges`);
    add(threads[piece], cord, `strap ${piece}, stitches`);
  }
  add(inLoop.map(rescale), loopSkin, 'strap short, inside of the loops');
  add(tube, wall, 'strap long, holes');
  let triangles = 0; group.traverse((m) => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.strap = { ...S.summary, triangles };
  return { group, dispose() { for (const t of own) t.dispose(); for (const m of mats) m.dispose(); } };
}

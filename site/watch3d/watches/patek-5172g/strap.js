// Both straps of the 5172G, from one file: the navy calfskin with a nubuck finish of the 001 and the glossy brown alligator of the 010 (look.strap in
// faces.js). The same cut for both: two padded pieces, the leather folded round the spring bars and turned over the edges, a pale calfskin lining, a
// row of thick hand stitches along each side, punched holes in the long piece, two loops on the short one. Where it runs is band.js's.
//
// Each piece is swept along its line. Its leather has one coordinate p all along: 0 to the end on the outside, below 0 round the spring bar and on to
// where it stops on the wrist side, and on the short piece past its end round the clasp's bar and back. Across, x runs on over the edge by the length
// of the leather, so nothing is stretched there. All of a version's leathers, its linings, loops and thread are painted in mm into one sheet: a colour
// map (its alpha: how glossy, or for the nubuck how much nap) and a relief map (red and green the slopes, blue the shade in the hollows, alpha the
// slopes' square, by which a far view, where the relief has averaged away, is made duller).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, rng, polyArea } from '../../kit/geo.js';
import { smooth } from './band.js';
import { widest } from './finish.js';
import { Skin, calatrava } from './clasp.js';

// "back" is maker-001-back-04 and Monochrome's picture of the strap's inside, "macro" the maker's two clasp pictures, "front" maker-*-front-01
const TURN = 1.6;            // NOT IN DIMS: back: the leather comes 3.25 round the fold to the lining's edge
const BACK = 9;              // NOT IN DIMS: [E] as far does it come back inside at the clasp's bar
const EDGE = 0.6;            // NOT IN DIMS: side: the lining's own edge, pale, under the leather's
const PAD = 0.9, PAD_END = 0.35;     // NOT IN DIMS: side: the middle 0.9 to 1.0 higher than the edges beside the lugs; macro: little is left of it at the clasp
const CORNER = 0.85, CORNER_END = 0.6, FOLD = 0.34, RB = 0.22;      // NOT IN DIMS: macro: how round the leather's edge is; [E] at the folds, and the lining's
const PITCH = { nubuck: 3.2, alligator: 2.7 };          // NOT IN DIMS: macro: seven stitches of the 010 where the 001 has six
const ROPE = { strand: 0.3, off: 0.125, turns: 2.2 };   // NOT IN DIMS: macro: 0.85 thick in all, two strands laid close, four to five bulges in a stitch
const PRESSED = 1.05;        // NOT IN DIMS: macro (001): the line pressed along the edge, this far in
const STAMP = { at: 14.2, size: 4.6 };                  // NOT IN DIMS: back: the cross 9.2 across, 12.6 from the lining's edge, on the 12 o'clock piece of both versions
const RELEASE = { x: 6.2, s: 0.35 };                    // NOT IN DIMS: back: the quick-release knob near the lug, at 3 o'clock on the upper piece, at 9 on the lower
const CELL = 1.9, SIDE = 8;  // half the square cut out round a hole, and the steps along its side

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); }, bell = (d, w) => Math.exp(-(d * d) / (w * w));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// ------------------------------------------------------------------ the sheet, in mm: three rows of leather and a strip of thread
const SHEET = { w: 4096 / 36, h: 3072 / 36 }, ROW = 25, HALF = ROW / 2, P0 = -7.5, CUTS = 75.3, LAP = 1;
const TILE = 20, TILE0 = { long: 1.8, short: 4.2 };     // the lining is one 20 mm piece mirrored again and again; the short piece's first one carries the stamp
const PLACE = {
  long: { x: 0.25, y: HALF, from: P0, to: CUTS + LAP }, long2: { x: 0.25, y: 5 * HALF, from: CUTS - LAP, to: 121 }, short: { x: 0.25, y: 3 * HALF, from: P0, to: 84 },
  plain: { x: 85.3, y: HALF, from: -0.4, to: TILE + 0.4 }, stamped: { x: 92.9, y: 3 * HALF, from: -0.4, to: TILE + 0.4 },
  loops: [{ x: 49, y: 54.6, from: 0, to: 60 }, { x: 49, y: 63.2, from: 0, to: 60 }], patch: { x: 49, y: 68, w: 10, h: 6.4 }, thread: { x: 0.25, y: 75.4, w: 113, h: 9.4 },
};
const sheetUV = (q, p, x) => [(q.x + p - q.from) / SHEET.w, (q.y + x) / SHEET.h];
const patchUV = (k) => [(PLACE.patch.x + k * (PLACE.patch.w + 1) + PLACE.patch.w / 2) / SHEET.w, (PLACE.patch.y + PLACE.patch.h / 2) / SHEET.h];
const RAW = 0, DARK = 1, CORE = 2;           // the patches: the lining's cut edge, shadow, the leather's inside in a punched hole

/** The strap's shape: every surface as a function of its own coordinates, and where the stitches go. */
function shape(S, kind) {
  const o = S.o, L = { short: S.uP, long: o.long }, tip0 = o.long - o.tip, line0 = { short: S.shortLine, long: S.longLine };
  const fold = (up, down, reach) => { const n = 90, run = [0]; for (let i = 1; i <= n; i++) { const f = (k) => { const a = Math.PI * k / n, c = Math.cos(a); return [reach * Math.sin(a), c * (c > 0 ? up : down)]; }, a = f(i - 1), b = f(i); run.push(run[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); } return { up, down, reach, len: run[n], angle: (d) => { let i = 1; while (i < n && run[i] < d) i++; return Math.PI / n * (i - 1 + clamp((d - run[i - 1]) / (run[i] - run[i - 1]))); } }; };
  const bar = fold(o.wrapUp, o.wrapDown, o.wrapY), nose = fold(o.foldTop, o.foldDown, o.foldR), end = { short: L.short + nose.len + BACK, long: L.long };
  const memo = (f) => { const m = { short: new Map(), long: new Map() }; return (pc, s) => { let v = m[pc].get(s); if (v === undefined) m[pc].set(s, v = f(pc, s)); return v; }; };
  const line = memo((pc, s) => line0[pc](s)), half = (pc, s) => (pc === 'long' ? S.longHalf(s) : S.width(s) / 2);
  const top = (s) => S.faces(s).top + (o.wrapUp - S.faces(0).top) * (1 - smooth(s / 7)), under = (s) => S.faces(s).under;
  const lean = (s) => { if (s >= o.long - 1e-6) return { p: s, h: 0, ns: 1, nx: 0 }; const d = 1e-3, dh = (S.longHalf(Math.min(o.long, s + d)) - S.longHalf(s - d)) / (2 * d), l = Math.hypot(1, dh); return { p: s, h: S.longHalf(s), ns: -dh / l, nx: 1 / l }; };
  const frame = memo((pc, p) => {
    const on = (q, a, b) => [q.P[0] + q.N[0] * a + q.T[0] * b, q.P[1] + q.N[1] * a + q.T[1] * b];
    if (p >= 0 && p <= L[pc]) {
      const q = line(pc, p), k = smooth((p - 14) / 40), near = pc === 'short' ? smooth((p - L.short + 7) / 6) : 0;
      return { O: on(q, top(p), 0), n: q.N, c: mix(mix(0.05, mix(PAD, PAD_END, k), smooth((p - 0.8) / 8)), 0.05, near), r: mix(mix(FOLD, mix(CORNER, CORNER_END, k), smooth(p / 6)), FOLD, near), h: half(pc, p), s: p, nx: pc === 'long' && p > tip0 ? lean(p).nx : 1 };
    }
    const w = p < 0 ? bar : nose, s0 = p < 0 ? 0 : L.short, dir = p < 0 ? -1 : 1, d = p < 0 ? -p : p - L.short;
    if (d <= w.len) { const a = w.angle(d), q = line(pc, s0), c = Math.cos(a), n = Math.sin(a), e = c > 0 ? w.up : w.down, g = unit([c / e, n / w.reach]); return { O: on(q, c * e, dir * n * w.reach), n: [q.N[0] * g[0] + q.T[0] * dir * g[1], q.N[1] * g[0] + q.T[1] * dir * g[1]], c: 0.05, r: FOLD, h: half(pc, s0), s: s0, nx: 1 }; }
    // turned in: under the lining's edge at the lugs, over the lining at the clasp's bar
    const b = d - w.len, s = s0 - dir * b, q = line(pc, s), low = p < 0 ? mix(w.down, w.down - 0.25, smooth(b / 1.3)) : mix(w.down, w.down - 0.04, smooth(b / 3));
    return { O: on(q, -low, 0), n: [-q.N[0], -q.N[1]], c: 0.05, r: FOLD * 0.8, h: half(pc, s), s, nx: 1, low };
  });
  const row = (f, x) => (f.h - Math.abs(x)) * f.nx;                // how far a point lies in from the edge
  /** How far the face lies under its middle: the padding falls to the row of stitches, which draws the leather down; outside it the edge is level. */
  const crown = (f, x) => { const e = row(f, x), t = clamp((e - o.stitchIn) / 7.4); return f.c * (1 - t) ** 2.2 + (f.c > 0.12 ? 0.1 * bell(e - o.stitchIn, 0.36) : 0); };
  const outer = { pos: (pc, p, x, drop = 0) => { const f = frame(pc, p), d = crown(f, x) + drop; return [x, f.O[0] - f.n[0] * d, f.O[1] - f.n[1] * d]; }, face: (pc, p) => frame(pc, p).n, lim: (pc) => [-bar.len - TURN, end[pc]] };
  const inner = { pos: (pc, s, x, drop = 0) => { const q = line(pc, s), d = under(s) - drop; return [x, q.P[0] - q.N[0] * d, q.P[1] - q.N[1] * d]; }, face: (pc, s) => line(pc, s).N.map((v) => -v), lim: (pc) => [0, L[pc]] };
  /** What a stitch lies on inside: the lining, or at the clasp's bar the leather turned in over it. */
  const inside = { pos: (pc, s, x, drop = 0) => inner.pos(pc, s, x, drop - (pc === 'short' && s > L.short - BACK ? frame('short', L.short + nose.len + L.short - s).low - under(s) : 0)), face: inner.face, lim: inner.lim };
  const normal = (sf, pc, p, x) => {
    const [a, b] = sf.lim(pc), A = sf.pos(pc, Math.min(b, p + 0.04), x), B = sf.pos(pc, Math.max(a, p - 0.04), x), C = sf.pos(pc, p, x + 0.02), G = sf.pos(pc, p, x - 0.02), u = A.map((v, i) => v - B[i]), w = C.map((v, i) => v - G[i]), f = sf.face(pc, p);
    const n = unit([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); return n[1] * f[0] + n[2] * f[1] < 0 ? n.map((v) => -v) : n;
  };
  // the stitches: each a pair of holes, along both edges, round the tip of the long piece
  const pitch = PITCH[kind], tail = range(0, 1, 40).slice(1).map((t) => tip0 + o.tip * (1 - (1 - t) ** 2.1));
  const sew = (path) => {
    const run = [0]; path.forEach((q, i) => { if (i) run.push(run[i - 1] + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1])); });
    const total = run[run.length - 1], even = path[path.length - 1][0] === path[0][0], n = even ? 2 * Math.round(total / pitch / 2) : Math.round(total / pitch);
    return range(0, total, n).map((d) => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; const t = clamp((d - run[i - 1]) / (run[i] - run[i - 1])); return path[i - 1].map((v, k) => mix(v, path[i][k], t)); });
  };
  const edgeRow = [...range(o.stitchAt, tip0, 60).map((s) => ({ p: s, h: S.longHalf(s), ns: 0, nx: 1 })), ...tail.map(lean)].map((q) => [q.p - q.ns * o.stitchIn, q.h - q.nx * o.stitchIn]).filter((q, i) => i < 61 || (q[1] > 0.4 && q[0] < o.long - 2.9));
  edgeRow.push([o.long - 2.7, 0]);
  const rows = { long: [sew([...edgeRow, ...edgeRow.slice(0, -1).reverse().map(([s, x]) => [s, -x])])], short: [1, -1].map((e) => sew(range(o.stitchAt, S.uP - 2.4, 60).map((s) => [s, e * (half('short', s) - o.stitchIn)]))) };
  return { S, o, L, tip0, bar, nose, end, line, half, top, under, lean, frame, row, crown, outer, inner, inside, normal, rows, tail };
}

// ------------------------------------------------------------------ paint
const TN = 512;               // the small repeating noises
/** A repeating noise from -1 to 1: layers of [cells along, cells across, share]. */
function noise(r, layers) {
  const out = new Float32Array(TN * TN);
  for (const [cu, cv, a] of layers) {
    const g = Float32Array.from({ length: cu * cv }, () => (r() * 2 - 1) * a), iu = new Int32Array(TN), ju = new Int32Array(TN), fu = new Float32Array(TN);
    for (let i = 0; i < TN; i++) { const u = i * cu / TN, k = Math.floor(u), f = u - k; iu[i] = k; ju[i] = (k + 1) % cu; fu[i] = f * f * (3 - 2 * f); }
    for (let y = 0; y < TN; y++) { const v = y * cv / TN, k = Math.floor(v), f = v - k, s = f * f * (3 - 2 * f), a0 = k * cu, a1 = ((k + 1) % cv) * cu; for (let i = 0; i < TN; i++) { const p = g[a0 + iu[i]], q = g[a0 + ju[i]], m = g[a1 + iu[i]], n = g[a1 + ju[i]], t = fu[i], b = p + (q - p) * t; out[y * TN + i] += b + (m + (n - m) * t - b) * s; } }
  }
  return out;
}
/** Dots of a random size and strength on a repeating tile, about `cells` across: the pores, 0 to 1. */
function dots(r, cells, r0, r1) {
  const out = new Float32Array(TN * TN), step = TN / cells;
  for (let a = 0; a < cells; a++) for (let b = 0; b < cells; b++) {
    if (r() < 0.12) continue; const cx = (a + 0.08 + 0.84 * r()) * step, cy = (b + 0.08 + 0.84 * r()) * step, R = mix(r0, r1, r() ** 1.5), long = 1 + 0.7 * r(), w = Math.PI * r(), c = Math.cos(w), s = Math.sin(w), k = 0.45 + 0.55 * r(), n = Math.ceil(R * long * 1.7);
    for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const u = (x * c + y * s) / long, v = -x * s + y * c, d = (u * u + v * v) / (R * R); if (d > 3) continue; const e = (((Math.round(cy) + y) % TN + TN) % TN) * TN + ((Math.round(cx) + x) % TN + TN) % TN; out[e] = Math.max(out[e], k * Math.exp(-d * 1.3)); }
  }
  return out;
}

/** The two maps of one version. */
function paint(G, look, kind, W, aniso) {
  const began = performance.now(), px = W / SHEET.w, H = Math.round(W * 0.75), col = new Uint8Array(W * H * 4), rel = new Uint8Array(W * H * 4), r = rng(kind === 'nubuck' ? 5172 : 1839), hide = kind === 'nubuck', o = G.o;
  const raw = rgb(look.leather), base = hide ? raw : raw.map((v) => mix(v, 50, 0.2)), deep = rgb(look.dark), yarn = hide ? rgb(look.thread) : blend(rgb(look.thread), deep, 0.22), tan = blend(rgb(look.lining), [186, 170, 160], hide ? 0.6 : 0.25), N = TN - 1, one = 36 / px;       // `one`: the noises keep their size in mm when the sheet is smaller
  for (let i = 0; i < W * H; i++) { rel[i * 4] = rel[i * 4 + 1] = 128; rel[i * 4 + 2] = 255; }
  const nap = hide ? noise(r, [[250, 170, 0.5], [120, 90, 0.4], [44, 40, 0.3]]) : noise(r, [[200, 200, 0.25], [64, 64, 0.5], [30, 30, 0.45]]);
  const grain = hide ? noise(r, [[128, 108, 0.66], [236, 210, 0.42], [52, 46, 0.16]]) : null, pores = dots(r, hide ? 40 : 22, hide ? 1.3 : 0.9, hide ? 2.7 : 1.8), wrinkle = noise(r, [[22, 16, 0.6], [51, 43, 0.35], [105, 97, 0.2]]), ragged = noise(r, [[34, 34, 0.6], [80, 80, 0.4]]), fleck = noise(r, [[30, 66, 0.55], [64, 128, 0.45], [12, 22, 0.35]]), streak = noise(r, [[70, 9, 0.5], [130, 17, 0.35], [31, 7, 0.45]]);
  const cloud = Float32Array.from({ length: 64 * 64 }, () => r() * 2 - 1), rowOf = [new Float32Array(W), new Float32Array(W), new Float32Array(W)];
  /** A slow noise along one line of pixels: cells cp long and cx wide, in mm. */
  const slow = (out, w, p0, x, cp, cx, seed) => { const v = x / cx + seed * 7.3 + 640, iv = Math.floor(v), f = v - iv, s = f * f * (3 - 2 * f), a = (iv & 63) << 6, b = ((iv + 1) & 63) << 6; for (let i = 0; i < w; i++) { const u = (p0 + i / px) / cp + seed * 11.7 + 640, k = Math.floor(u), t = u - k, g = t * t * (3 - 2 * t), i0 = k & 63, i1 = (k + 1) & 63, m = cloud[a | i0] + (cloud[a | i1] - cloud[a | i0]) * g, n = cloud[b | i0] + (cloud[b | i1] - cloud[b | i0]) * g; out[i] = m + (n - m) * s; } return out; };
  const buf = new Float32Array(W * Math.ceil(ROW * px + 4));
  /** Fill part of the sheet: each(j, x, w, hgt, k, e) paints one line of w pixels at x mm across; then marks; then the heights become slopes. */
  const area = (X, Y, wide, high, x0, line, marks) => {
    const i0 = Math.round(X * px), j0 = Math.round(Y * px), w = Math.min(W - i0, Math.round(wide * px)), h = Math.min(H - j0, Math.round(high * px)); buf.fill(0, 0, w * h);
    for (let j = 0; j < h; j++) line(j, x0 + (j + 0.5) / px, w, j * w, ((j0 + j) * W + i0) * 4);
    if (marks) marks(i0, j0, w, h);
    const g = px / 2 * 127.5 / 1.5;
    for (let j = 0; j < h; j++) { const a = Math.max(0, j - 1) * w, b = Math.min(h - 1, j + 1) * w, c = j * w; let e = ((j0 + j) * W + i0) * 4; for (let i = 0; i < w; i++, e += 4) { const l = i ? i - 1 : 0, m = i < w - 1 ? i + 1 : i, u = (buf[c + m] - buf[c + l]) * g, v = (buf[b + i] - buf[a + i]) * g; rel[e] = u > 127 ? 255 : u < -127 ? 0 : 127.5 + u + 0.5; rel[e + 1] = v > 127 ? 255 : v < -127 ? 0 : 127.5 + v + 0.5; const q = (u * u + v * v) * 0.0156863; rel[e + 3] = q > 255 ? 255 : q; } }       // (slope / 1.5)^2
  };
  const put = (e, c, k, gloss) => { col[e] = clamp(c[0] * k, 0, 255); col[e + 1] = clamp(c[1] * k, 0, 255); col[e + 2] = clamp(c[2] * k, 0, 255); col[e + 3] = 255 * gloss; };
  /** Hollows and dark spots at the stitches: [p, x, radius, depth, shade]. */
  const press = (list, q) => (i0, j0, w, h) => { for (const [p, x, R, d, k] of list) {
    if (p < q.from - 2 || p > q.to + 2) continue; const ci = (p - q.from) * px, cj = (x + HALF) * px, n = Math.ceil(R * 2.2 * px);
    for (let j = Math.max(0, Math.floor(cj - n)); j <= Math.min(h - 1, cj + n); j++) for (let i = Math.max(0, Math.floor(ci - n)); i <= Math.min(w - 1, ci + n); i++) { const t = Math.exp(-((i - ci) ** 2 + (j - cj) ** 2) / (R * R * px * px)); buf[j * w + i] -= d * t; const e = ((j0 + j) * W + i0 + i) * 4 + 2; rel[e] *= 1 - k * t; }
  } };
  const marks = (pc) => { const list = []; for (const row of G.rows[pc]) row.forEach(([p, x], i) => { list.push([p, x, 0.34, 0.13, 0.6]); if (i) { const q = row[i - 1]; for (let k = 1; k < 6; k++) list.push([mix(q[0], p, k / 6), mix(q[1], x, k / 6), 0.52, 0.02, 0.15]); } }); return list; };
  // per column: half the width there and how the edge leans, for the distance in from the edge
  const columns = (pc, q) => { const w = Math.round((q.to - q.from) * px), h = new Float32Array(w), n = new Float32Array(w); for (let i = 0; i < w; i++) { const p = q.from + i / px, f = p < 0 ? { h: G.half(pc, 0), nx: 1 } : pc === 'long' ? (p >= G.L.long ? { h: G.L.long - p, nx: 1 } : G.lean(Math.max(p, 0.01))) : { h: G.half(pc, Math.min(p, G.L.short)), nx: 1 }; h[i] = f.h; n[i] = f.nx; } return { h, n }; };

  // ---- the nubuck: a short soft nap, clouded and faintly brushed, with fine dark pores, and a line pressed along the edge
  const grey = base.reduce((a, v) => a + v / 3, 0), lit = base.map((v) => mix(v, grey, 0.42) * 1.62), low = deep.map((v) => mix(v, grey * 0.5, 0.5) * 0.9);
  const nubuck = (pc, q, seed) => {
    const { h, n } = columns(pc, q), off = Math.floor(q.from * 36) & N;
    return (j, x, w, b, e) => {
      const [c1, c2, c3] = rowOf; slow(c1, w, q.from, x, 7, 4.2, seed); slow(c2, w, q.from, x, 2.3, 1.3, seed + 3); slow(c3, w, q.from, x, 5, 0.5, seed + 5);
      const y = Math.floor(j * one), t0 = (y & N) * TN, t1 = ((y * 5 >> 2) + 77 & N) * TN, ax = Math.abs(x);
      for (let i = 0; i < w; i++, e += 4) {
        const k = Math.floor(i * one) + off, m = nap[t0 | (k & N)], gr = grain[t0 | (k & N)] * 0.75 + grain[t1 | (k + 201 & N)] * 0.4, po = pores[t0 | (k & N)], d = (h[i] - ax) * n[i], c = c1[i] * 0.55 + c2[i] * 0.3 + c3[i] * 0.22, pit = gr < -0.12 ? Math.min(1, (-0.12 - gr) * 2.6) : 0;
        let t = 0.5 + c * 0.22 + gr * 0.44 + m * 0.3, z = gr * 0.042 + m * 0.016 - po * 0.034 - pit * 0.034, s = (1 - 0.5 * po) * (1 - 0.42 * pit);
        if (d < 1.7 && d > 0.3) { const g = d - PRESSED, v = Math.exp(-g * g * 60), u = Math.exp(-(g + 0.26) * (g + 0.26) * 40); z -= v * 0.12; s *= 1 - 0.55 * v; t += 0.13 * u; }
        if (d < 0.2) t += 0.08 * (d < -0.6 ? Math.max(0, 1 - (-0.6 - d) / 1.2) : 1);
        t = t < 0 ? 0 : t > 1 ? 1 : t; const f = 1 - 0.35 * po;
        col[e] = (low[0] + (lit[0] - low[0]) * t) * f; col[e + 1] = (low[1] + (lit[1] - low[1]) * t) * f; col[e + 2] = (low[2] + (lit[2] - low[2]) * t) * f; col[e + 3] = 255 * (1 - 0.3 * po) * (1 - 0.4 * pit); rel[e + 2] = 255 * s; buf[b + i] = z;
      }
    };
  };

  // ---- the alligator: rows of large scales, their long borders thin grooves, and between the rows a band of small folds
  const BANDS = {      // [middle, half its width, how far it leans]: front, macro; between them the borders along the strap, [x at the row's start, at its end]
    long: { at: [[-9.5, 0.6, 0], [7.6, 1.05, 0.25], [19.5, 1.0, -0.3], [31.5, 1.1, 0.3], [45.5, 1.0, -0.2], [62.6, 1.15, 0.9], [99.5, 1.0, -0.4], [111.5, 0.9, 0.3], [130, 1, 0]], rows: [[[-2.1, -2.2], [6.1, 6.0]], [[-2.2, -1.6], [-8.6, -8.9], [6.6, 6.3]], [[-1.5, -1.9], [6.9, 7.2]], [[-2.6, -3.1], [6.6, 6.9]], [[-4.3, -4.8], [7.0, 6.6]], [[-5.0, -5.3], [6.9, 6.7]], [[-4.9, -4.4], [6.5, 6.0]], [[-3.8, -2]]] },
    short: { at: [[-9.5, 0.6, 0], [7.8, 1.1, -0.35], [18.6, 1.0, 0.3], [30.2, 1.1, -0.2], [43.4, 1.0, 0.3], [57, 1.1, -0.3], [76, 1, 0.2], [95, 1, 0]], rows: [[[-7.5, -7.4], [-0.8, -0.9], [7.1, 7.2]], [[-0.9, -0.4], [7.3, 7.0]], [[-1.2, -1.8], [6.8, 6.6], [-8.2, -8.0]], [[-2.4, -2.0], [6.6, 6.8]], [[-3.6, -4.1], [6.4, 6.6]], [[-4.4, -4.9], [6.2, 6.0]], [[-4.9, -5], [6.0, 6.2]]] },
  };
  const pale = rgb('#a07a66'), red = base.map((v, i) => v * [1.42, 1.26, 1.14][i]), dusk = blend(deep, base, 0.18);
  const scales = (pc, q, seed) => {
    const { h, n } = columns(pc, q), B = BANDS[pc], off = Math.floor(q.from * 36) & N, W0 = h.length, rowAt = new Uint8Array(W0), lines = [new Float32Array(W0), new Float32Array(W0), new Float32Array(W0)], worn = new Float32Array(W0), R = 0.8;
    const wave = (v, s) => Math.sin(v * 1.31 + s * 2.1) * 0.6 + Math.sin(v * 2.77 + s * 4.7) * 0.4;
    for (let i = 0; i < W0; i++) { const p = q.from + i / px; let k = 0; while (k < B.at.length - 2 && p > B.at[k + 1][0]) k++; rowAt[i] = k; const t = clamp((p - B.at[k][0]) / (B.at[k + 1][0] - B.at[k][0])), list = B.rows[Math.min(k, B.rows.length - 1)]; for (let m = 0; m < 3; m++) lines[m][i] = list[m] ? mix(list[m][0], list[m][1], t) + 0.16 * wave(p * 0.8, k * 3 + m) : 99; worn[i] = 0.12 + 0.88 * smooth((p - 26) / 30); }
    const mid = new Float32Array(B.at.length), wid = new Float32Array(B.at.length);
    return (j, x, w, b, e) => {
      const [c1, c2, c3] = rowOf; slow(c1, w, q.from, x, 6, 5, seed); slow(c2, w, q.from, x, 1.7, 1.9, seed + 3); slow(c3, w, q.from, x, 3.1, 0.9, seed + 6);
      B.at.forEach(([s, a, l], k) => { mid[k] = s + l * x / 10 + 0.34 * wave(x * 0.55, k + seed); wid[k] = a * (1 + 0.28 * wave(x * 0.42 + 2, k * 1.7)); });
      const y = Math.floor(j * one), t0 = (y & N) * TN, t1 = ((y * 3 >> 1) + 131 & N) * TN, ax = Math.abs(x);
      for (let i = 0; i < w; i++, e += 4) {
        const p = q.from + i / px, k = Math.floor(i * one) + off, u = t0 | (k & N), wr = wrinkle[u], m = nap[u], st = streak[t1 | (k & N)], fl = fleck[u], a = rowAt[i], jit = ragged[u] * 0.12;
        const band = Math.min(Math.abs(p - mid[a]) - wid[a], Math.abs(mid[a + 1] - p) - wid[a + 1]) + jit * 1.3; const xj = x + jit * 0.9; let dx = Math.abs(xj - lines[0][i]); const d1 = Math.abs(xj - lines[1][i]), d2 = Math.abs(xj - lines[2][i]); if (d1 < dx) dx = d1; if (d2 < dx) dx = d2;
        // how far in on a scale (above 0) or in a band (below): the nearest groove, corners rounded
        const d = band < R && dx < R && band > 0 ? R - Math.hypot(R - band, R - dx) : band > 0 ? Math.min(band, dx) : -band, rim = (h[i] - ax) * n[i], old = worn[i];
        let z, s = 1, g, tr, tg, tb;
        const far = d < 1.1 ? 1 - d / 1.1 : 0, f = far > 1 ? 1 : far;
        if (band > 0) {        // a scale: high in the middle, rolling off to its border, its gloss a little uneven
          const w2 = clamp(0.3 + 0.55 * c2[i] + 0.3 * st), fine = 1 - Math.abs(wr) * 7; z = -0.075 * f * f * f + c1[i] * 0.03 + c2[i] * 0.012 + m * 0.0034 + st * 0.0022 - (fine > 0 ? 0.0012 * fine : 0);
          let t = 0.42 + 0.26 * c1[i] + 0.2 * c3[i] + 0.12 * st - 0.3 * f * f + 0.08 * m; t = t < 0 ? 0 : t > 1 ? 1 : t; const v = w2 * 0.36;
          tr = dusk[0] + (base[0] - dusk[0]) * t; tg = dusk[1] + (base[1] - dusk[1]) * t; tb = dusk[2] + (base[2] - dusk[2]) * t; tr += (red[0] - tr) * v; tg += (red[1] - tg) * v; tb += (red[2] - tb) * v; g = 0.95 - 0.1 * f; s = 1 - 0.14 * f * f;
        } else {               // the band between two rows: small folds, glossy on top, pale where the finish has worn off
          const crack = 1 - Math.abs(wr + 0.3 * st) * 6; let v = 0.16 + 0.5 * st + 0.3 * fl + (crack > 0 ? 0.5 * crack : 0); v = v < 0 ? 0 : v > 1 ? 1 : v; const c = d < 0.4 ? d / 0.4 : 1; z = -0.06 - 0.03 * v * c + 0.03 * c * (fl + 0.6 * wr); v *= 0.2 + 0.62 * old;
          tr = dusk[0] + (base[0] - dusk[0]) * 0.5; tg = dusk[1] + (base[1] - dusk[1]) * 0.5; tb = dusk[2] + (base[2] - dusk[2]) * 0.5; tr += (pale[0] - tr) * v; tg += (pale[1] - tg) * v; tb += (pale[2] - tb) * v; g = 0.86 - 0.4 * v; s = 0.9 + 0.1 * clamp(0.5 + st);
        }
        if (d < 0.21) {        // the groove round every scale: two pale lips and the crease between them
          const e2 = d < 0 ? 0 : d, k2 = e2 < 0.11 ? 1 : 1 - (e2 - 0.11) / 0.1, c = e2 < 0.045 ? 1 - e2 / 0.045 : 0, v = clamp(k2 * (0.46 + 0.3 * old + 0.6 * fl + 0.3 * c2[i]) * (1 - 0.7 * c)); z -= k2 * 0.02 + c * 0.03; tr += (pale[0] - tr) * v; tg += (pale[1] - tg) * v; tb += (pale[2] - tb) * v; g -= 0.4 * v; s *= 1 - 0.4 * c;
        }
        if (rim < 1.5 && rim > 0.4) { const v = rim - PRESSED, u2 = Math.exp(-v * v * 70); z -= 0.045 * u2; s *= 1 - 0.25 * u2; }
        if (rim < 0.35) { const v = 0.3 * clamp((0.35 - rim) / 0.5) * clamp(0.75 + 0.6 * c3[i]) * (rim < -1 ? 0.6 : 1); tr += (red[0] - tr) * v; tg += (red[1] - tg) * v; tb += (red[2] - tb) * v; }
        col[e] = tr; col[e + 1] = tg; col[e + 2] = tb; col[e + 3] = 255 * g; rel[e + 2] = 255 * s; buf[b + i] = z;
      }
    };
  };
  const leather = hide ? nubuck : scales, holes = o.holes.map((h) => [h, 0, 1.5, 0.05, 0.22]);
  for (const [name, pc] of [['long', 'long'], ['long2', 'long'], ['short', 'short']]) { const q = PLACE[name]; area(q.x, q.y - HALF, q.to - q.from, ROW, -HALF, leather(pc, q, pc === 'long' ? 1 : 2), press(pc === 'long' ? [...marks(pc), ...holes] : marks(pc), q)); }

  // ---- the loops: across is their width; smooth leather, a line pressed along each side, the edges rubbed
  PLACE.loops.forEach((q, nth) => area(q.x, q.y - 4.2, q.to - q.from, 8.4, -4.2, (j, x, w, b, e) => {
    const [c1, c2, c3] = rowOf; slow(c1, w, q.from, x, 6, 2.5, 20 + nth); slow(c2, w, q.from, x, 1.8, 1.2, 24 + nth); slow(c3, w, q.from, x, 5, 0.4, 28 + nth);
    const y = Math.floor(j * one) + 97 * nth, t0 = (y & N) * TN, ax = Math.abs(x), L0 = o.loopW / 2 - 0.62, g = Math.exp(-((ax - L0) ** 2) * 70), worn = smooth((ax - o.loopW / 2 + 0.42) / 0.35) * (1 - smooth((ax - o.loopW / 2 - 0.5) / 0.6));
    for (let i = 0; i < w; i++, e += 4) {
      const k = Math.floor(i * one) + 300 * nth, u = t0 | (k & N), m = nap[u], po = pores[u];
      if (hide) { const gr = grain[u] * 0.95, pit = gr < -0.12 ? Math.min(1, (-0.12 - gr) * 2.6) : 0; let t = 0.5 + (c1[i] * 0.55 + c2[i] * 0.3 + c3[i] * 0.2) * 0.22 + gr * 0.44 + m * 0.3 + 0.1 * worn; t = t < 0 ? 0 : t > 1 ? 1 : t; const f = 1 - 0.35 * po; for (let v = 0; v < 3; v++) col[e + v] = (low[v] + (lit[v] - low[v]) * t) * f; col[e + 3] = 255 * (1 - 0.3 * po) * (1 - 0.4 * pit); rel[e + 2] = 255 * (1 - 0.5 * po) * (1 - 0.42 * pit) * (1 - 0.38 * g); buf[b + i] = gr * 0.042 + m * 0.016 - po * 0.034 - pit * 0.034 - 0.08 * g; continue; }
      const p = i / px, wr = wrinkle[t0 | ((k >> 1) & N)], seam = nth ? 0 : smooth((p - 17.9 - 0.35 * c2[i]) / 0.55) * (1 - smooth((p - 20.0 - 0.4 * c2[i]) / 0.7)), vein = 1 - Math.abs(wr + 0.12 * c2[i]) * 9, t = clamp(0.5 + 0.3 * c1[i] + 0.2 * c3[i]), v = clamp(0.2 + 0.6 * c2[i]) * 0.4 + 0.6 * worn * clamp(0.6 + c3[i]) + (vein > 0 ? 0.3 * vein : 0) * clamp(0.2 + c1[i]), st = streak[t0 | (k & N)], w3 = wrinkle[((k & N) * TN) | (y & N)], crack = 1 - Math.abs(w3) * 6, rimmed = seam * (1 - seam) * 0.7, s2 = clamp(seam * (0.3 + 0.5 * streak[((k & N) * TN) | (y & N)] + (crack > 0 ? 0.45 * crack : 0)) + rimmed);
      for (let c = 0; c < 3; c++) { let a = mix(dusk[c], base[c], t); a = mix(a, red[c] * 1.08, clamp(v)); col[e + c] = mix(a, pale[c], s2 * 0.42); }
      col[e + 3] = 255 * (0.92 - 0.2 * worn - 0.4 * seam); rel[e + 2] = 255 * (1 - 0.35 * g); buf[b + i] = c1[i] * 0.02 + c2[i] * 0.008 - (vein > 0 ? 0.004 * vein : 0) - 0.06 * g + seam * (0.05 + 0.04 * wr - 0.03 * s2) + m * 0.0028;
    }
  }));

  // ---- the lining, and the cross stamped blind into it
  const cv = document.createElement('canvas'), cs = Math.round(ROW * px), cw = Math.round((TILE + 0.8) * px); cv.width = cw; cv.height = cs; const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.fillStyle = '#000'; c2.fillRect(0, 0, cw, cs); c2.fillStyle = '#fff'; c2.filter = `blur(${(0.07 * px).toFixed(2)}px)`;
  c2.beginPath(); calatrava(STAMP.size * px).forEach(([x, y], i) => c2[i ? 'lineTo' : 'moveTo'](x + (STAMP.at - TILE0.short + 0.4) * px, y + HALF * px)); c2.closePath(); c2.fill(); const ink = c2.getImageData(0, 0, cw, cs).data;
  for (const name of ['plain', 'stamped']) { const q = PLACE[name], st = name === 'stamped'; area(q.x, q.y - HALF, q.to - q.from, ROW, -HALF, (j, x, w, b, e) => {
    const [c1, c3] = rowOf; slow(c1, w, q.from, x, 5, 4, 40); slow(c3, w, q.from, x, 1.4, 1.1, 43); const y = Math.floor(j * one), t0 = (y & N) * TN;
    for (let i = 0; i < w; i++, e += 4) { const k = Math.floor(i * one), m = nap[t0 | (k & N)], g = wrinkle[t0 | (k * 2 & N)], v = st ? ink[(Math.min(cs - 1, j) * cw + Math.min(cw - 1, i)) * 4] / 255 : 0, line = 1 - Math.abs(g) * 6; put(e, tan, 0.98 + 0.022 * c1[i] + 0.016 * c3[i] + 0.035 * m - (line > 0 ? 0.018 * line : 0) - 0.1 * v, hide ? 0 : 0.12); rel[e + 2] = 255 * (1 - 0.12 * v); buf[b + i] = m * 0.003 - (line > 0 ? 0.0028 * line : 0) - 0.16 * v; }
  }); }
  // ---- the patches and the thread, whose fibres run along it
  [[blend(tan, [255, 240, 215], 0.12), 1, 0], [[13, 11, 11], 1, 0], [blend(tan, deep, 0.62), 1, 0]].forEach(([c, k, g], n) => area(PLACE.patch.x + n * (PLACE.patch.w + 1), PLACE.patch.y, PLACE.patch.w, PLACE.patch.h, 0, (j, x, w, b, e) => { for (let i = 0; i < w; i++, e += 4) put(e, c, k, g); }));
  { const q = PLACE.thread; area(q.x, q.y, q.w, q.h, 0, (j, x, w, b, e) => { slow(rowOf[0], w, 0, x, 6, 0.9, 50); const at = ((x - 0.4) / 0.8 % 1 + 1) % 1, groove = 1 - (hide ? 0.3 : 0.42) * bell(at - 0.25, 0.1) - (hide ? 0.2 : 0.22) * bell(at - 0.25, 0.26), y = Math.floor(j * one); for (let i = 0; i < w; i++, e += 4) { const k = Math.floor(i * one), a = streak[((k + y * 2 >> 1 & N) * TN) | (y * 1.6 + k * 0.5 & N)], m = nap[((k >> 2 & N) * TN) | (y * 2 & N)]; put(e, yarn, clamp((0.98 + 0.16 * a + 0.1 * m + 0.06 * rowOf[0][i]) * groove, 0.2, 1.2), hide ? 0 : 0.12 * groove); buf[b + i] = a * 0.007 + m * 0.004; } }); }

  const tex = (data, srgb) => { const t = new THREE.DataTexture(data, W, H); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  return { map: tex(col, true), relief: tex(rel, false), ms: Math.round(performance.now() - began), px, col, rel, W, H };
}

// ------------------------------------------------------------------ the strap
export async function buildStrap({ M, F, S, look, renderer, report }) {
  const L0 = look.strap, kind = L0.kind, G = shape(S, kind), { o, L, tip0, bar, nose, line, half, under, lean, frame, outer, inner, inside, normal } = G, group = new THREE.Group(), own = [];
  const body = { long: new Skin(), short: new Skin() }, sewn = { long: new Skin(), short: new Skin() }, loops = new Skin(), knob = { long: new Skin(), short: new Skin() }, r = rng(517201);

  // ---------------------------------------------------------------- stations along each piece; at the tip they lean with the outline
  const straight = (pc, p) => ({ p, h: frame(pc, p).h, ns: 0, nx: 1 }), upTo = (a, b, step) => range(a, b, Math.max(1, Math.round((b - a) / step))).slice(1), SH = 2;     // SH: from here on a piece has a side wall; before it the fold's cheek
  const T1 = (pc) => TILE0[pc], cuts = (pc) => [-1, 0, 1, 2, 3, 4, 5].map((k) => T1(pc) + k * TILE), along = (a, b, step, must) => { const m = [a, ...must.filter((v) => v > a + 1e-6 && v < b - 1e-6).sort((p, q) => p - q), b]; return m.slice(1).flatMap((v, i) => upTo(m[i], v, step)); };
  const holeRun = S.holeS.flatMap((h) => range(h - CELL, h + CELL, SIDE)), must = [CUTS, ...cuts('long'), ...cuts('short'), ...S.holeS.flatMap((h) => [h - CELL, h + CELL])];
  const wrap = (w, from, dir) => range(0, w.len, 16).map((d) => from + dir * d), foldIn = [...range(-bar.len - TURN, -bar.len, 3).slice(0, -1), ...wrap(bar, 0, -1).reverse()];
  const free = along(0, tip0, 1.05, [SH, TURN, ...must]).filter((p) => !S.holeS.some((h) => p > h - CELL + 1e-6 && p < h + CELL - 1e-6)), sort = (a) => [...new Set(a.map((v) => +v.toFixed(6)))].sort((p, q) => p - q);
  const st = {
    long: sort([...foldIn, ...free, ...holeRun, ...G.tail]).map((p) => (p > tip0 + 1e-6 ? lean(p) : straight('long', p))),
    short: sort([...foldIn, ...along(0, L.short - 4, 1.05, [SH, TURN, ...cuts('short')]), ...upTo(L.short - 4, L.short - 1.6, 0.6), ...range(0, 1, 10).map((t) => L.short - 1.6 + 1.6 * t * t), ...wrap(nose, L.short, 1), ...range(0, 1, 10).map((t) => L.short + nose.len + 1.6 * (1 - (1 - t) ** 2)), ...upTo(L.short + nose.len + 1.6, G.end.short, 1.1)]).map((p) => straight('short', p)),
  };
  const slotFrom = L.short - 1.6, slotTo = L.short + nose.len + 1.6, slot = (p) => { const d = Math.min(p - slotFrom, slotTo - p); return d <= 1e-6 ? 0 : d >= o.slot ? o.slot : Math.sqrt(o.slot ** 2 - (o.slot - d) ** 2); };
  const strip = (h) => Math.min(CELL, 0.3 * h), sameP = (a, b) => Math.abs(a - b) < 1e-5, find = (T, p) => { const i = T.findIndex((q) => sameP(q.p, p)); if (i < 0) report.warnings.push(`strap: no station at ${p}`); return i; };
  const linUV = (pc) => (p, x) => { const k = Math.floor((p - T1(pc)) / TILE), t = p - T1(pc) - k * TILE; return [k, t, x]; };
  /** The lining's map for stations between two tile borders. */
  const tileUV = (pc, a, b) => { const k = linUV(pc)((a + b) / 2, 0)[0], q = pc === 'short' && k === 0 ? PLACE.stamped : PLACE.plain; return (p, x) => { const t = p - T1(pc) - k * TILE; return sheetUV(q, k & 1 ? TILE - t : t, x); }; };
  const hideUV = (pc, second) => { const q = pc === 'short' ? PLACE.short : second ? PLACE.long2 : PLACE.long; return (p, x) => sheetUV(q, p, x); };

  /** One side of a face between stations a and b, from x0(station) out to the edge and round it. */
  const panel = (skin, sf, pc, T, a, b, sign, x0, uv) => {
    if (b <= a) return; const top = sf === outer, NF = top ? 27 : 9, NC = top ? 6 : 3;
    skin.grid(b - a + 1, NF + NC, (i, j) => {
      const q = T[a + i], R = top ? frame(pc, q.p).r : RB, p1 = q.p - q.ns * R, xi = Math.max(0, q.h - q.nx * R), xs = Math.min(x0(q), xi * 0.96);
      if (j < NF) { const t = j / (NF - 1), x = mix(xs, xi, top ? t ** 0.85 : t); return [sf.pos(pc, p1, sign * x), normal(sf, pc, p1, sign * x), uv(p1, sign * x)]; }
      const w = 90 * DEG * (j - NF + 1) / NC, c = Math.cos(w), s = Math.sin(w), n = R * s, m = normal(sf, pc, p1, sign * xi), e = line(pc, frame(pc, q.p).s);
      return [sf.pos(pc, p1 + q.ns * n, sign * (xi + q.nx * n), R * (1 - c)), unit([m[0] * c + sign * q.nx * s, m[1] * c + e.T[0] * q.ns * s, m[2] * c + e.T[1] * q.ns * s]), uv(p1 + q.ns * R * w, sign * (xi + q.nx * R * w))];
    });
  };
  /** The long piece's middle strip between stations a and b, cut round every hole. */
  const middle = (skin, sf, T, a, b, uv) => {
    const spot = (p, x, drop = 0) => [sf.pos('long', p, x, drop), normal(sf, 'long', p, x), uv(p, x)];
    const flat = (i0, i1) => { if (i1 > i0) skin.grid(i1 - i0 + 1, SIDE + 1, (i, j) => { const q = T[i0 + i], R = sf === outer ? frame('long', q.p).r : RB, xi = Math.max(0, q.h - q.nx * R); return spot(q.p - q.ns * R, Math.min(strip(q.h), xi * 0.96) * (2 * j / SIDE - 1)); }); };
    let i0 = a;
    for (const h of S.holeS) {
      const i = T.findIndex((q) => sameP(q.p, h - CELL)); if (i < a || i + SIDE > b) continue; flat(i0, i); i0 = i + SIDE;
      const ring = [[1, 0], [0.5, 0], [0, 0, 0.3], [0, 0.02, 0.16], [0, 0.07, 0.05], [0, 0.16, 0]];                          // [share of the way out to the square, how far pressed in, distance from the lip]
      skin.grid(4 * SIDE + 1, ring.length, (k, j) => { const [e, drop, w = 0] = ring[j], m = k % (4 * SIDE), side = Math.floor(m / SIDE), t = (m % SIDE) / SIDE * 2 - 1, [u, v] = [[1, t], [-t, 1], [-1, -t], [t, -1]][side], l = Math.hypot(u, v), c = CELL * e + (o.holeR + w) * (1 - e) / l, g = spot(h + u * c, v * c, drop); if (j > 2) { const f = [0, 0, 0, 0.25, 0.7, 1.4][j], q = line('long', h); g[1] = unit([g[1][0] - f * v / l, g[1][1] - f * u / l * q.T[0], g[1][2] - f * u / l * q.T[1]]); } return g; });
    }
    flat(i0, b);
  };
  /** A flat colour's place on the sheet, spread a hair so that it has a direction. */
  const dab = (k, a = 0, b = 0) => { const [u, v] = patchUV(k); return [u + a * 1e-4, v + b * 1e-4]; };

  for (const pc of ['short', 'long']) {
    const T = st[pc], skin = body[pc], last = T.length - 1, x0 = pc === 'short' ? (q) => slot(q.p) : (q) => strip(q.h), parts = pc === 'short' ? [[0, last, false]] : [[0, find(T, CUTS), false], [find(T, CUTS), last, true]];
    for (const [a, b, second] of parts) { const uv = hideUV(pc, second); for (const e of [1, -1]) panel(skin, outer, pc, T, a, b, e, x0, uv); if (pc === 'long') middle(skin, outer, T, a, b, uv); }
    // the lining, tile by tile
    const stop = pc === 'short' ? L.short - BACK + 0.6 : L.long, borders = [TURN - 0.05, ...cuts(pc).filter((v) => v > TURN + 0.3 && v < stop - 0.3), stop];
    for (let k = 1; k < borders.length; k++) {
      const a = borders[k - 1], b = borders[k], K = [straight(pc, a), ...T.filter((q) => q.p > a + 0.02 && q.p < b - 0.02), pc === 'long' && b === stop ? lean(b) : straight(pc, b)], uv = tileUV(pc, a, b);
      for (const e of [1, -1]) panel(skin, inner, pc, K, 0, K.length - 1, e, pc === 'long' ? x0 : () => 0, uv); if (pc === 'long') middle(skin, inner, K, 0, K.length - 1, uv);
    }
    // the lining's cut end at the lug, and the leather's at the clasp's bar
    { const q = line(pc, TURN), h = half(pc, TURN); skin.grid(9, 2, (i, j) => [inner.pos(pc, TURN - 0.05, h * 0.985 * (i / 4 - 1), j ? 0 : 0.35), [0, -q.T[0], -q.T[1]], dab(RAW, i, j)]); }
    if (pc === 'short') { const s = L.short - BACK, q = line(pc, s), h = half(pc, s) - 0.1, d = frame(pc, G.end.short).low; skin.grid(9, 2, (i, j) => { const x = h * (i / 4 - 1), k = j ? d : under(s) - 0.05; return [[x, q.P[0] - q.N[0] * k, q.P[1] - q.N[1] * k], [0, -q.T[0], -q.T[1]], dab(CORE, i, j)]; }); }
    // the edge: the leather turned over it, then the lining's own pale edge
    const uvs = [hideUV(pc, false), hideUV(pc, true)], O = T.filter((q) => q.p >= TURN - 1e-6 && q.p <= L[pc] - (pc === 'short' ? SH : 0) + 1e-6);
    for (const e of [1, -1]) for (const [lo, hi, second] of pc === 'short' ? [[0, 999, false]] : [[0, CUTS, false], [CUTS, 999, true]]) {
      const K = O.filter((q) => q.p >= lo - 1e-5 && q.p <= hi + 1e-5), uv = uvs[+second];
      const wall = (q) => { const f = frame(pc, q.p), a = f.r, thick = G.top(q.p) + under(q.p) - f.c, turned = pc === 'short' && q.p > L.short - BACK; return { f, a, b: Math.max(a + 0.05, thick - (turned ? 0.2 : EDGE)), c: thick - (turned ? 0 : RB) }; };
      const place = (q, d, inward) => { const p = q.p - q.ns * inward, x = e * Math.max(0, q.h - q.nx * inward), w = line(pc, frame(pc, q.p).s), f = frame(pc, q.p); return [[x, f.O[0] - f.n[0] * (f.c + d) - w.T[0] * (q.p - p), f.O[1] - f.n[1] * (f.c + d) - w.T[1] * (q.p - p)], unit([e * q.nx, w.T[0] * q.ns, w.T[1] * q.ns])]; };
      const prof = (q) => { const { a, b } = wall(q), m = (a + b) / 2; return [[a, 0], [m, -0.03], [b - 0.1, 0], [b - 0.02, 0.05], [b, 0.12]]; };
      skin.grid(K.length, 5, (i, j) => { const q = K[i], [d, inn] = prof(q)[j], g = place(q, d, inn), R = frame(pc, q.p).r, w = R * Math.PI / 2 + d - R; if (j > 2) { const n = line(pc, frame(pc, q.p).s).N, k = j - 2; g[1] = unit([g[1][0], g[1][1] - n[0] * k * 0.6, g[1][2] - n[1] * k * 0.6]); } return [...g, uv(q.p - q.ns * R + q.ns * w, e * (q.h - q.nx * R + q.nx * w))]; });
      skin.grid(K.length, 3, (i, j) => { const q = K[i], { b, c } = wall(q); return [...place(q, [b - 0.02, b + 0.04, c][j], [0.12, 0.02, 0][j]), dab(RAW, i, j)]; });
    }
    // the fold's cheek at each bar: the leather's side with the bar's round opening in it
    for (const [w, s0, dir] of [[bar, 0, -1], ...(pc === 'short' ? [[nose, L.short, 1]] : [])]) {
      const q = line(pc, s0), h = half(pc, s0), bore = w === bar ? 0.82 : o.pivotR + 0.16, R = FOLD, n = 56;
      const within = (a, b) => (a >= 0 ? (a / (w.reach - R)) ** 2 + (b / ((b > 0 ? w.up : w.down) - R)) ** 2 <= 1 : a > -SH - 0.25 && b < G.top(s0 - dir * -a) - 0.05 - R && b > -(w.down - R));
      const far = (t) => { const c = Math.cos(t), s = Math.sin(t); let l = 0.5; while (l < 5 && within(c * l, s * l)) l += 0.02; return l; };
      for (const e of [1, -1]) { const put = (a, b, x) => [e * x, q.P[0] + q.T[0] * dir * a + q.N[0] * b, q.P[1] + q.T[1] * dir * a + q.N[1] * b], nose1 = dir > 0;
        skin.grid(n + 1, 3, (i, j) => { const t = TAU * i / n, l = [far(t), Math.max(bore + 0.02, (far(t) + bore) / 2), bore][j], a = l * Math.cos(t), b = l * Math.sin(t); return [put(a, b, h - (j === 2 ? 0.03 : 0.012)), [e, 0, 0], hideUV(pc, false)(nose1 ? L.short + nose.len / 2 + b : -bar.len / 2 + b, e * (h + 0.2 - a))]; });
        skin.grid(n + 1, 2, (i, j) => { const t = TAU * i / n, c = Math.cos(t), s = Math.sin(t); return [put(bore * c, bore * s, h - (j ? 1.1 : 0.03)), [0, -(q.T[0] * dir * c + q.N[0] * s), -(q.T[1] * dir * c + q.N[1] * s)], dab(CORE, i, j)]; });
        if (w === bar) skin.grid(2, 17, (i, j) => { const t = TAU * j / 16, l = i * bore; return [put(l * Math.cos(t), l * Math.sin(t), h - 0.9), [e, 0, 0], dab(DARK, i, j)]; }); }
    }
    if (pc === 'short') {      // the notch's walls, down to the bar
      const ps = T.filter((q) => q.p >= slotFrom - 1e-6 && q.p <= slotTo + 1e-6).map((q) => q.p);
      for (const e of [1, -1]) skin.grid(ps.length, 3, (i, j) => { const f = frame(pc, ps[i]), c = line(pc, f.s).P, v = outer.pos(pc, ps[i], e * slot(ps[i]), 0.02), k = [1, 0.7, 0.4][j]; return [[v[0], mix(c[0], v[1], k), mix(c[1], v[2], k)], [-e, 0, 0], dab(CORE, i, j)]; });
    } else for (const h of S.holeS) { const q = line(pc, h); skin.grid(33, 2, (i, j) => { const a = TAU * i / 32, c = Math.cos(a), s = Math.sin(a), p = h + o.holeR * c, x = o.holeR * s; return [j ? outer.pos(pc, p, x, 0.15) : inner.pos(pc, p, x, 0.15), [-s, -c * q.T[0], -c * q.T[1]], dab(CORE, i, j)]; }); }
  }

  // ---------------------------------------------------------------- the stitches: two strands twisted into a rope, each stitch sunk into the leather at both ends
  const TH = PLACE.thread, rope = (skin, pc, sf, a, b, { lean: tilt = 0.12, aside = 0, thin = 1, fine = true, high = 0.08 } = {}) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], n = fine ? 21 : 9, ring = fine ? 12 : 8, sign = a[1] + b[1] > 0 ? 1 : -1, turns = ROPE.turns * l / 3.2 * (0.93 + 0.14 * r()), ph = TAU * r(), wob = (r() - 0.5) * 0.08, f = sf.face(pc, (a[0] + b[0]) / 2), up = [0, f[0], f[1]], size = thin * (0.96 + 0.08 * r());
    const T = range(0, 1, n - 1).map((t) => mix(t, 0.5 - 0.5 * Math.cos(Math.PI * t), 0.55)), env = (t) => Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 5)) * 0.97 + 0.03;
    const C = T.map((t) => sf.pos(pc, a[0] + d[0] * l * (0.015 + 0.97 * t) + e[0] * (sign * tilt * (1 - 2 * t) + aside + wob * Math.sin(Math.PI * t)), a[1] + d[1] * l * (0.015 + 0.97 * t) + e[1] * (sign * tilt * (1 - 2 * t) + aside + wob * Math.sin(Math.PI * t)), -(high - 0.34 * (1 - env(t)))));
    // two strands side by side, turning about each other: the outline of both together. The mesh turns with them, so that its lines run along the strands
    // and the groove between the two always falls on one of them (the ring is a multiple of four); the texture's seam lies in that groove
    const lobe = (w) => { const c = Math.abs(Math.cos(w)), q = Math.sin(w); return ROPE.off * c + Math.sqrt(ROPE.strand ** 2 - (ROPE.off * q) ** 2); }, slope = (w) => (lobe(w + 0.02) - lobe(w - 0.02)) / 0.04;
    const y0 = TH.y + 0.4 + 0.8 * Math.ceil(turns * 2), u0 = TH.x + 0.5 + r() * (TH.w - 6), spin = -TAU * turns / l;
    skin.grid(n, ring + 1, (i, j) => {
      const p = C[Math.max(0, i - 1)], q = C[Math.min(n - 1, i + 1)], t = unit(q.map((v, m) => v - p[m])), k = t[0] * up[0] + t[1] * up[1] + t[2] * up[2], u = unit(up.map((v, m) => v - k * t[m])), v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      const x = Math.PI / 2 + TAU * j / ring, w = x - ph - spin * l * T[i], E = env(T[i]) * size, R = lobe(x), dR = slope(x), along = dR * spin * E + R * size * (env(Math.min(1, T[i] + 0.01)) - env(Math.max(0, T[i] - 0.01))) / (0.02 * l), c = Math.cos(w), s = Math.sin(w), er = u.map((g, m) => g * c + v[m] * s), ew = u.map((g, m) => -g * s + v[m] * c);
      return [C[i].map((g, m) => g + er[m] * R * E), unit(er.map((g, m) => g - ew[m] * dR / R - t[m] * clamp(along, -3, 3))), [(u0 + l * T[i]) / SHEET.w, (y0 + 1.6 * (w + ph + spin * l * T[i]) / TAU) / SHEET.h]];
    });
  };
  for (const pc of ['long', 'short']) for (const row of G.rows[pc]) for (let i = 1; i < row.length; i++) {
    const a = row[i - 1], b = row[i], first = i === 1 || (pc === 'long' && i === row.length - 1);
    // front, back: the first stitch beside the lug is doubled, its two threads side by side
    if (first) for (const side of [-1, 1]) rope(sewn[pc], pc, outer, a, b, { aside: side * 0.37, lean: 0.05, thin: 0.88 }); else rope(sewn[pc], pc, outer, a, b);
    if (pc === 'long' && Math.min(a[0], b[0]) > S.sP + 6) continue;         // there the long piece lies on the short one, whatever the wrist
    if (first) for (const side of [-1, 1]) rope(sewn[pc], pc, inside, a, b, { aside: side * 0.32, lean: 0.1, thin: 0.78, fine: false, high: -0.04 }); else rope(sewn[pc], pc, inside, a, b, { lean: 0.27, thin: 0.85, fine: false, high: -0.04 });
    const f = inside.face(pc, a[0]), q = line(pc, a[0]), c = inside.pos(pc, a[0], a[1], -0.012); sewn[pc].grid(2, 13, (m, j) => { const w = TAU * j / 12, y = m * 0.24 * Math.cos(w), x = m * 0.17 * Math.sin(w); return [[c[0] + x, c[1] + q.T[0] * y, c[2] + q.T[1] * y], [0, f[0], f[1]], dab(DARK, m, j)]; });
  }

  // ---------------------------------------------------------------- the two loops round both pieces, on the short one
  o.loops.forEach((back, nth) => {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, fl = frame('long', s), h = Math.max(fl.h, half('short', u)), air = 0.05, X = h + air, hi = S.lift(s) + G.top(s) + air, w = o.loopW / 2, bev = 0.36, Th = o.loopT, thin = 0.5;
    const turned = back < BACK + w ? frame('short', L.short + nose.len + back).low - under(u) : 0, low = -(under(u) + turned) - (nth ? air : -0.05), R = fl.r + 0.25, xi = X - R, r2 = 0.75, path = [], fall = (x) => G.crown(fl, Math.min(Math.abs(x), fl.h - o.stitchIn - 0.3)) * 0.85;
    const dome = (x) => { const d = (fall(x + 0.05) - fall(x - 0.05)) / 0.1, l = Math.hypot(1, d); return [d / l, 1 / l]; }, y1 = hi - fall(xi);
    for (const x of range(0, X - r2, 4).slice(0, -1)) path.push([x, low, 0, -1]);
    for (const a of range(90, 0, 9)) path.push([X - r2 + r2 * Math.cos(a * DEG), low + r2 - r2 * Math.sin(a * DEG), Math.cos(a * DEG), -Math.sin(a * DEG)]);
    for (const a of range(0, 90, 8)) path.push([xi + R * Math.cos(a * DEG), y1 - R + R * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)]);
    for (const x of range(xi, 0, 10).slice(1)) path.push([x, hi - fall(x), ...dome(x)]);
    const all = [...path, ...path.slice(0, -1).reverse().map(([x, y, a, b]) => [-x, y, -a, b])], n = all.length, run = [0], up = [0, ...q.N], T = [0, ...q.T], thick = (p) => mix(Th, thin, p[3] < 0 ? p[3] * p[3] : 0);
    all.forEach((p, i) => { if (i) { const z = all[i - 1]; run.push(run[i - 1] + Math.hypot(p[0] + p[2] * thick(p) - z[0] - z[2] * thick(z), p[1] + p[3] * thick(p) - z[1] - z[3] * thick(z))); } });
    // the outside's own direction, where the leather thins towards the wrist
    const face = all.map((p, i) => { const q1 = all[Math.max(0, i - 1)], q2 = all[Math.min(n - 1, i + 1)], a = [q1[0] + q1[2] * thick(q1), q1[1] + q1[3] * thick(q1)], b = [q2[0] + q2[2] * thick(q2), q2[1] + q2[3] * thick(q2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return i && i < n - 1 ? [(b[1] - a[1]) / l, (a[0] - b[0]) / l] : [p[2], p[3]]; });
    const place = PLACE.loops[nth], pos = (i, a, t) => { const p = all[i], d = t * thick(p) / Th, y = p[1] + p[3] * d; return [p[0] + p[2] * d, q.P[0] + q.N[0] * y + q.T[0] * a, q.P[1] + q.N[1] * y + q.T[1] * a]; }, off = (i, c, k) => { const [a, b] = face[i]; return unit([a * c, up[1] * b * c + T[1] * k, up[2] * b * c + T[2] * k]); };
    if (run[n - 1] > 59.5) report.warnings.push(`strap: a loop is ${run[n - 1].toFixed(1)} round, longer than its place on the sheet`);
    const cols = [[-w + 0.04, 0.02, 0, -1, -1.1], ...range(90, 0, 4).map((a) => [-(w - bev) - bev * Math.sin(a * DEG), Th - bev + bev * Math.cos(a * DEG), Math.cos(a * DEG), -Math.sin(a * DEG), -bev * a * DEG]), ...range(-(w - bev), w - bev, 5).slice(1, -1).map((a) => [a, Th, 1, 0, 0]), ...range(0, 90, 4).map((a) => [w - bev + bev * Math.sin(a * DEG), Th - bev + bev * Math.cos(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG), bev * a * DEG]), [w - 0.04, 0.02, 0, 1, 1.1]];
    loops.grid(n, cols.length, (i, j) => { const [a, t, c, k, more] = cols[j]; return [pos(i, a, t), off(i, c, k), sheetUV(place, run[i], (j ? j < cols.length - 1 ? clamp(a, -(w - bev), w - bev) : w - bev : -(w - bev)) + more)]; });
    loops.grid(n, 2, (i, j) => [pos(i, (w - 0.04) * (2 * j - 1), 0.02), off(i, -1, 0), dab(CORE, i, j)]);
  });

  // ---------------------------------------------------------------- the quick-release bars' knobs, each in a small slot on the inside, near the lug
  for (const [pc, e] of [['short', 1], ['long', -1]]) {
    const s = RELEASE.s, q = line(pc, s), low = under(s), N = new THREE.Vector3(0, -q.N[0], -q.N[1]), X = new THREE.Vector3(1, 0, 0), m = new THREE.Matrix4().makeBasis(X, N.clone().cross(X), N).setPosition(e * RELEASE.x, q.P[0] - q.N[0] * low, q.P[1] - q.N[1] * low);
    knob[pc].add(lathe([[[0.34, -0.4], [0.34, 0.12]], [[0.34, 0.12], [0.5, 0.16], [0.58, 0.25], [0.58, 0.4], [0.5, 0.52], [0.3, 0.58], [0.001, 0.6]]], { segs: 28 }), m);
    body[pc].grid(2, 25, (i, j) => { const w = TAU * j / 24, a = i * 1.2 * Math.cos(w), b = i * 0.6 * Math.sin(w), y = low + 0.02 - 0.12 * clamp((b + 0.35) / 2); return [[e * RELEASE.x + a, q.P[0] - q.N[0] * y + q.T[0] * b, q.P[1] - q.N[1] * y + q.T[1] * b], N.toArray(), dab(DARK, i, j)]; });
  }

  // ---------------------------------------------------------------- the maps and the material
  const maps = paint(G, L0, kind, widest(renderer), Math.min(8, M.maxAniso || 8)), nubuck = kind === 'nubuck'; own.push(maps.map, maps.relief);
  const m = new THREE.MeshPhysicalMaterial({ name: `strap, ${kind}`, map: maps.map, normalMap: maps.relief, metalness: 0, ...(nubuck ? { roughness: 0.92, specularIntensity: 0.35, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0.1, 0.105, 0.125) } : { roughness: 0.34, specularIntensity: 0.9, clearcoat: 0.5, clearcoatRoughness: 0.2 }) });
  m.onBeforeCompile = (s) => {
    const swap = (name, text) => { if (!s.fragmentShader.includes(`#include <${name}>`)) report.warnings.push(`strap: the shader has no ${name}`); s.fragmentShader = s.fragmentShader.replace(`#include <${name}>`, text); };
    swap('color_fragment', '#include <color_fragment>\nfloat gloss = diffuseColor.a; diffuseColor.a = 1.0;\nvec4 hide = texture2D( normalMap, vNormalMapUv );\nvec2 leant = ( hide.xy - 0.50196 ) * 3.0;\nfloat lost = max( 0.0, hide.w * 2.25 - dot( leant, leant ) - 0.004 );\ndiffuseColor.rgb *= mix( 0.28, 1.0, hide.z );');
    swap('normal_fragment_maps', 'normal = normalize( normal - tbn[0] / max( length( tbn[0] ), 1e-6 ) * leant.x - tbn[1] / max( length( tbn[1] ), 1e-6 ) * leant.y );');
    if (!nubuck) swap('clearcoat_normal_fragment_begin', 'vec3 clearcoatNormal = normal;');
    // the glossy hide holds back the brightest of the room: a flat side facing a studio lamp, or seen edge-on, went white as metal
    if (!nubuck) swap('lights_fragment_end', '#if defined( RE_IndirectSpecular )\nradiance /= 1.0 + 0.16 * radiance;\n#ifdef USE_CLEARCOAT\nclearcoatRadiance /= 1.0 + 0.16 * clearcoatRadiance;\n#endif\n#endif\n#include <lights_fragment_end>');
    swap('roughnessmap_fragment', `#include <roughnessmap_fragment>\nroughnessFactor = mix( ${nubuck ? '0.72' : '0.82'}, roughnessFactor, gloss );`);
    swap('lights_physical_fragment', `#include <lights_physical_fragment>\nmaterial.roughness = min( 1.0, sqrt( sqrt( pow4( material.roughness ) + lost ) ) );\n${nubuck ? 'material.sheenColor *= gloss * hide.z;' : 'material.clearcoatRoughness = min( 1.0, sqrt( sqrt( pow4( material.clearcoatRoughness ) + lost ) ) );\nmaterial.clearcoat *= gloss * gloss * hide.z;\nmaterial.specularF90 *= 0.3; material.clearcoatF90 *= 0.25;'}`);
  };
  m.customProgramCacheKey = () => `5172G strap ${kind}`; own.push(m);

  let triangles = 0;
  const add = (skin, mat, name) => {
    const mesh = new THREE.Mesh(skin.geometry(), mat); mesh.name = name; mesh.castShadow = !/stitches|release/.test(name); mesh.receiveShadow = true; group.add(mesh); triangles += skin.I.length / 3;
    if (!skin.P.every(Number.isFinite) || !skin.N.every(Number.isFinite) || !skin.U.every(Number.isFinite)) report.warnings.push(`strap: ${name} has a point that is no number`);
    if (!skin.U.every((v) => v >= 0 && v <= 1)) report.warnings.push(`strap: ${name} reaches past the painted sheet`);
  };
  // the wrist view tells the halves apart by the names before the comma
  add(body.long, m, 'strap-long'); add(body.short, m, 'strap-short'); add(sewn.long, m, 'strap-long, stitches'); add(sewn.short, m, 'strap-short, stitches'); add(loops, m, 'strap-short, loops');
  add(knob.long, F.gold, 'strap-long, release'); add(knob.short, F.gold, 'strap-short, release');
  if (maps.ms > 2000) report.warnings.push(`strap: its maps took ${maps.ms} ms to paint`);
  report.strap = { ...S.summary, kind, triangles, paintMs: maps.ms, mapPx: +maps.px.toFixed(1), stitches: G.rows.long[0].length - 1 + 2 * (G.rows.short[0].length - 1) };
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}

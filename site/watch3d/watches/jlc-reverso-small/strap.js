// The Reverso's leather strap in its eight colors: seven of varnished alligator with large scales, and one of ostrich, a smooth grained skin with
// raised quill bumps. Padded, its edge turned and sewn, over a cream calf lining. Where it runs, how wide and how thick it is come from band.js;
// the buckle is buckle.js. The strap is kept through a change of metal, so nothing here uses the metal's materials.
//
// Each piece is swept along its line. The hide has one coordinate p all along: 0 to the end on the outside, below 0 round the spring bar and
// on along the inside to where the turned-in end is glued down, and on the short piece past its end round the buckle's bar; x runs across, and past
// the edge of the strap on down its side. One picture of both pieces along p holds the color and one the relief (scales, quills, stitch furrows).
//
// Sources: [front] the maker's straight fronts of the Q2608442, Q2618541 and Q2602542, 89.9 px a mm; [flat] its flat strap pictures, read at
// 35.7 px a mm (15 mm across at the lugs), so that a scale keeps its shape; [old] a dealer's photographs of the previous small model, the Q2608440.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, merge, rng } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { smooth } from './band.js';
import { scattered, widest } from './finish.js';

const NOSE = 2.0;                        // [E] the fold at the buckle reaches this far past its bar
const RT = 0.7, RB = 0.2, CALF = 0.55;   // [front] the rolled edge of the hide; [E] the lining's corner; [side] the lining's thickness
const TURN = 2.0, TURN2 = 6.6, STEP = 0.14;      // [old] the hide comes about 3 mm back round the bar; at the buckle to just past the cross stitches [E]; it stands STEP off the lining
const PAD = [0.75, 0.42];                // [front] the outside falls this much from its padded middle to its edges, at the lugs and at the end [E]
const THREAD = 0.35, ROW_END = 8.4;       // [front] half a thread's width, 0.65 to 0.7 at its thickest; [E] the side rows of the short piece end under the first loop
const CROSS = 5.4;                       // NOT IN DIMS: [flat] the row of stitches across the short piece, from its folded end (band.js crossAt: 3.0 [E])
const APEX = 2.4;                        // [flat] the row of stitches meets this far from the tip
const FOLD = 1.1;                        // [E] the fold round the buckle's bar, on the wrist's side: pared, so that it lies no deeper than the lining by more than 0.2
const TILE = 12, SIDE = 10;              // mm to a tile of the lining; steps along one side of the square round a hole
const HALF = 9.2;                        // half the height of a piece's row in the pictures, mm: the outside and its turned sides

// NOT IN DIMS: shades corrected after the strap was laid beside the maker's flat pictures (finish.js has the rest)
const SHADES = {
  blue: { base: 0x0d1d3a, light: 0x25365a }, red: { base: 0x850f07, light: 0x9a1718, crease: 0xbc4043 }, carmine: { base: 0x3e0d14, light: 0x55202b, crease: 0x9a4a60 },
  green: { base: 0x002c0d, light: 0x0a4a2a, crease: 0x3f8f63 }, black: { base: 0x0c0b0c, light: 0x232222 }, grey: { base: 0x4a3f3e, light: 0x62575a }, taupe: { base: 0x553a2c, light: 0x6b5143 },
  ostrich: { base: 0xa35228, light: 0xb96f3f, crease: 0x5e260e, thread: 0xdcb87e },         // [flat] the ostrich strap is sewn with a cream thread
};

// The scales, read off the pictures. Each row across: [where the crease that ends it lies in the middle of the strap (mm from the bar), its
// slope across, its width, then the lengthways splits of the scales before it as [x at the row's start, x at its end]]. x to the watch's
// 3 o'clock side. After the rows given the rest are drawn by lot. `round`: the scales' corner radius.
const ROWS = {
  'blue manual': { round: 0.9, short: [[6.7, -0.12, 0.6, [2.4, 2.4], [-6.3, -6.3]], [18.6, 0.02, 0.8, [3.5, 2.9]]], long: [[11.6, 0.09, 0.4, [0, 0]], [28, 0.03, 0.9, [-1.0, 0.3]]] },     // [front] Q2608442
  'blue quartz': { round: 1.2, short: [[7.8, 0.03, 1.1, [-2.6, -2.9], [5.4, 6.2]], [18.5, 0.04, 0.8, [-3.6, -1.2]]], long: [[14, 0.03, 1.1, [-0.8, 1.7]], [27, 0, 0.9, [1.6, 2.1], [-6.6, -6.6]], [38, 0, 0.8, [-4.5, -4.2], [4.3, 4.1]]] },     // [front] Q2618541
  'taupe manual': { round: 1.1, short: [[5.8, -0.12, 1.8, [2.2, 2.0], [-6.8, -6.3]], [16.9, -0.1, 1.1, [-4.0, -3.7], [2.1, 2.4]]], long: [[8.4, -0.12, 1.4, [-4.6, -4.9], [4.7, 4.2]], [22.5, -0.13, 1.9, [-2.8, -2.4], [3.6, 3.9]], [35, 0, 1.2, [-1.2, -0.7]]] },     // [front] Q2602542
  'taupe quartz': { round: 1.4, short: [[11, 0.02, 1.6, [-3.0, -3.8], [6.0, 5.6]], [29.8, 0.08, 1.6, [1.9, 0.1]], [45, 0, 1.4, [5.6, 5.8]]], long: [[11, 0, 1.6, [0, -0.3]], [28, 0.03, 1.8, [3.4, 2.6]], [45, 0.02, 1.0, [2.8, 2.8]]] },     // [flat], as all below
  'red quartz': { round: 2.6, short: [[12.6, -0.02, 1.7, [-2.5, -2.9], [6.2, 6.0]], [32.6, -0.05, 1.9, [3.4, 3.2]], [51, 0, 1.2, [0, 0.1]]], long: [[13.3, -0.08, 1.7, [2.9, 3.6], [-5.6, -5.4]], [33, -0.1, 2.0, [3.8, 4.0]], [51, -0.05, 1.2, [1.8, 2.0]]] },
  'carmine quartz': { round: 1.0, short: [[10.3, -0.04, 0.6, [-2.0, -2.4]], [25, -0.42, 0.4, [-2.0, -3.6]], [37.5, -0.25, 0.4, [-3.2, -2.6], [5.6, 1.4]]], long: [[9.1, -0.12, 0.5, [-1.4, -1.5]], [22.6, -0.2, 0.5, [-1.5, -2.2]], [35, -0.22, 0.4, [-2.7, -2.2]], [46, -0.3, 0.3, [-3.6, -3.4], [3.6, 5]]] },
  'green quartz': { round: 2.2, short: [[12, 0.1, 0.8, [-3.8, -3.4], [3.2, 3.1]], [28, -0.08, 0.9, [-1.5, 0.5]], [40.6, -0.1, 0.8, [-0.7, 0.4]]], long: [[10.8, 0.02, 1.5, [2.1, 2.3], [-5.2, -4.3]], [26.6, 0.03, 1.0, [0, -0.4], [4.4, 4.0], [-4.9, -4.4]], [40.8, 0.02, 0.7, [-1.0, -0.2], [4.3, 3.9], [-5.0, -4.5]]], small: true },
  'grey quartz': { round: 0.9, short: [[8.6, 0, 1.1, [0, 0.3], [-6.6, -6.6], [5.8, 5.8]], [24, 0, 1.2, [-1.0, -0.6], [5.8, 5.6]], [38.2, 0, 1.0, [-2.0, -1.8], [4.1, 5.0]]], long: [[8.6, -0.04, 1.4, [-1.1, -0.4], [6.0, 5.6]], [24, 0, 1.1, [0.3, 1.7]], [39, 0.02, 1.0, [-1.0, 0.2]]] },
  'black quartz': { round: 1.5, short: [[2.6, 0, 0.4, [-2.4, -2.4]], [22.8, 0.03, 0.9, [-2.5, -3.2]], [44, 0.04, 0.8, [-0.1, -1.8]]], long: [[20.2, -0.03, 1.3, [-0.4, 0.6]], [42.5, 0, 0.9, [4.0, 4.6]]] },
};
// The ostrich's quill bumps where the flat picture has them: [mm from the bar, x, radius]. Seven on the two pieces, none beyond.
const QUILLS = {
  short: [[8.6, 1.7, 1.45], [22.5, 2.1, 1.5], [36.2, 4.3, 1.1], [51, -1.6, 1.2]],     // [flat], but for the last [E], which lies where the loops sit on the picture
  long: [[6.9, 3.2, 1.45], [19.1, -3.0, 1.15], [33.2, 0, 1.45], [45.4, 4.6, 1.0]],
};

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** gridGeo wound to face the way `out` points at its middle. */
function sheet(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), k = ((ni >> 1) * nj + (nj >> 1)) * 3, n = g.attributes.normal.array;
  return n[k] * out[0] + n[k + 1] * out[1] + n[k + 2] * out[2] < 0 ? gridGeo(ni, nj, pos, uv, { flip: true }) : g;
}
/** Length of half an ellipse whose halves are `up` and `down` high and which reaches `y` out. */
const halfRound = (w) => { let l = 0, a = null; for (const t of range(0, Math.PI, 60)) { const c = Math.cos(t), b = [w.y * Math.sin(t), c * (c > 0 ? w.up : w.down)]; if (a) l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } return l; };

// ------------------------------------------------------------------------------------------------------------------ the pictures
/** Smooth noise from -1 to 1 on a w by h grid of pixels, with cu by cv cells that close on themselves. */
function noise(r, w, h, cu, cv) {
  const g = Float32Array.from({ length: cu * cv }, () => r() * 2 - 1), out = new Float32Array(w * h), U = new Int32Array(w), V = new Float32Array(w);
  for (let x = 0; x < w; x++) { const u = x / w * cu; U[x] = Math.floor(u); V[x] = smooth(u - U[x]); }
  for (let y = 0; y < h; y++) {
    const v = y / h * cv, j = Math.floor(v), b = smooth(v - j), r0 = (j % cv) * cu, r1 = ((j + 1) % cv) * cu;
    for (let x = 0; x < w; x++) { const i = U[x], k = (i + 1) % cu, a = V[x]; out[y * w + x] = (g[r0 + i] * (1 - a) + g[r0 + k] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + k] * a) * b; }
  }
  return out;
}
/** A normal map from heights in mm at kx and ky pixels a mm. tiles: it closes on itself. */
function normals(ht, w, h, kx, ky, tiles) {
  const n = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const up = (tiles ? (y + 1) % h : Math.min(h - 1, y + 1)) * w, dn = (tiles ? (y + h - 1) % h : Math.max(0, y - 1)) * w, row = y * w;
    for (let x = 0; x < w; x++) {
      const x1 = tiles ? (x + 1) % w : Math.min(w - 1, x + 1), x0 = tiles ? (x + w - 1) % w : Math.max(0, x - 1);
      const a = -(ht[row + x1] - ht[row + x0]) * kx / 2, b = -(ht[up + x] - ht[dn + x]) * ky / 2, l = 127 / Math.sqrt(1 + a * a + b * b), e = 4 * (row + x);
      n[e] = 128 + a * l; n[e + 1] = 128 + b * l; n[e + 2] = 128 + l; n[e + 3] = 255;
    }
  }
  return { data: n, width: w, height: h };
}
const rgb = (hex) => [hex >> 16 & 255, hex >> 8 & 255, hex & 255];

/** The scales of one piece. field(p, x, out) gives how far a point lies inside its scale from the crease across, from the nearest split, and its corners' radius. */
function scales(spec, p0, p1, plain, piece, seed) {
  const r = rng(seed), given = spec[piece], first = given[0], rows = [{ at: p0 - 30, tilt: 0, wide: 0.5, splits: [] }, { at: -6.4, tilt: 0, wide: 0.6, splits: first.slice(3).map((s) => [s[0], s[0]]) }];
  for (const [at, tilt, wide, ...splits] of given) rows.push({ at, tilt, wide, splits });
  while (rows[rows.length - 1].at < plain - 5) {
    const last = rows[rows.length - 1], far = clamp((last.at - 40) / 60, 0, 1), gap = spec.small ? mix(11, 3.6, clamp((last.at - 38) / 22, 0, 1)) + r() : mix(11.5, 7.5, far) + 2.2 * (r() - 0.5), splits = [];
    if (spec.small && last.at > 45) { const n = 3.1 + 0.5 * r(); for (let x = -8 + n * r(); x < 8; x += n * (0.85 + 0.3 * r())) splits.push([x, x + 0.6 * (r() - 0.5)]); }
    else { const m = (r() - 0.5) * 5; splits.push([m, m + (r() - 0.5) * 1.2]); if (r() < 0.6) { const e = m > 0 ? -1 : 1; splits.push([e * (4.4 + r()), e * (4.4 + r())]); } }
    rows.push({ at: last.at + gap, tilt: (r() - 0.5) * 0.12, wide: spec.small && last.at > 38 ? 0.25 + 0.3 * r() : 0.5 + 0.7 * r(), splits });
  }
  rows.push({ at: p1 + 60, tilt: 0, wide: 0.5, splits: [[1.9, 2.3]] });     // the loops: one split runs round each
  for (const b of rows) Object.assign(b, { a: (spec.small ? 0.1 : 0.16) + 0.16 * r(), f: 0.35 + 0.2 * r(), h: 6 * r(), g: 6 * r() });
  const wave = (b, x) => b.at + b.tilt * x + b.a * Math.sin(b.f * x + b.h) + 0.06 * Math.sin(1.7 * x + b.g);
  return (p, x, out) => {
    let i = 1; while (i < rows.length - 1 && wave(rows[i], x) < p) i++;
    const a = rows[i - 1], b = rows[i], A = wave(a, x), B = wave(b, x), t = clamp((p - A) / (B - A), 0, 1), soft = (q) => q.wide * (0.42 + 0.12 * Math.sin(0.8 * x + q.g));
    out[0] = Math.min(p - A - soft(a), B - p - soft(b));
    let d = 9; for (const s of b.splits) d = Math.min(d, Math.abs(x - (mix(s[0], s[1], t) + 0.1 * Math.sin(0.9 * p + s[0]) + 0.16 * Math.sin(Math.PI * t) * Math.sin(s[0] * 7))));
    out[1] = d - 0.07; out[2] = Math.min(spec.round, (b.at - a.at) * 0.22);      // short scales have small corners
  };
}

/** Color and relief of both pieces, the lining's color and relief, the thread's. L: the leather's colors. */
function drawAll({ PLAN, L, rows, holes, furrows, plain }) {
  const r = rng(2608), N = 1024, m = N - 1, { w: W, h: H } = PLAN, kx = W / PLAN.len, ky = H / (4 * HALF), color = new Uint8Array(W * H * 4), ht = new Float32Array(W * H), base = rgb(L.base), light = rgb(L.light), pale = rgb(L.crease);
  const step = Math.max(1, Math.round(4096 / W)), ostrich = L.kind === 'ostrich', cloud = noise(r, N, N, 6, 7), mid = noise(r, N, N, 23, 27), grain = noise(r, N, N, 200, 190), fold = noise(r, N, N, 170, 13), net = noise(r, N, N, 90, 84);
  const px = (k, a, b, t, keep) => { const e = 4 * k; for (let c = 0; c < 3; c++) color[e + c] = clamp((a[c] + (b[c] - a[c]) * t) * keep, 0, 255); color[e + 3] = 255; };
  if (!ostrich) {
    const low = Math.max(1, 4 / step), out = [0, 0, 0];
    for (const piece of ['long', 'short']) {
      const row = piece === 'short' ? H / 2 : 0, tall = H / 2, lw = Math.ceil(W / low) + 2, lh = Math.ceil(tall / low) + 2, F = new Float32Array(lw * lh), G = new Float32Array(lw * lh), Q = new Float32Array(lw * lh);
      const field = scales(rows, PLAN.p0, PLAN.p0 + PLAN.len, piece === 'short' ? plain - 6 : PLAN.p0 + PLAN.len, piece, piece === 'short' ? 77 : 41);
      for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) { field(PLAN.p0 + i * low / kx, (j * low - tall / 2) / ky, out); F[j * lw + i] = out[0]; G[j * lw + i] = out[1]; Q[j * lw + i] = out[2]; }
      for (let y = 0; y < tall; y++) {
        const v = y / low, j0 = v | 0, tv = v - j0, a0 = j0 * lw, qy = ((y * step) & m) * N;
        for (let x = 0; x < W; x++) {
          const u = x / low, i0 = u | 0, tu = u - i0, A = a0 + i0, B = A + lw, w0 = (1 - tu) * (1 - tv), w1 = tu * (1 - tv), w2 = (1 - tu) * tv, w3 = tu * tv, R = Q[A], k = (row + y) * W + x, q = qy + ((x * step) & m);
          const f1 = fold[q], g1 = grain[q], n1 = net[q], rag = 0.055 * n1 + 0.02 * g1, t = F[A] * w0 + F[A + 1] * w1 + F[B] * w2 + F[B + 1] * w3 + rag, s = G[A] * w0 + G[A + 1] * w1 + G[B] * w2 + G[B + 1] * w3 + 0.6 * rag;
          const d = t < R && s < R ? R - Math.sqrt((R - t) * (R - t) + (R - s) * (R - s)) : t < s ? t : s, tone = clamp(0.3 + 0.42 * cloud[q] + 0.2 * mid[q] + 0.06 * g1, 0, 1);
          let show = 0, keep = 1, down = 0;
          if (d > 0) {
            // the scale: a flat cushion that rolls over at its edge, with hair cracks running in from the crease
            if (d < 5) down = 0.09 * Math.exp(-d / 0.34) + 0.16 * Math.exp(-d / 1.3);
            if (d < 1.6) { const hair = Math.max(0, 1 - Math.abs(n1 + 0.4 * g1) / 0.12) * Math.exp(-d / 0.45); show = Math.max(Math.exp(-((d / 0.11) ** 2)) * (0.8 + 0.35 * f1), 0.42 * hair); keep = 1 - 0.3 * Math.exp(-(((d - 0.36) / 0.3) ** 2)); down += 0.006 * hair; }
          } else {
            // the crease: a sunk band of folded skin, its pale fibers running across the strap
            const fiber = Math.max(0, 1 - Math.abs(f1 + 0.2 * n1) / 0.3), deep = Math.min(1, -d / 0.25);
            show = clamp(mix(0.85 + 0.2 * f1, 0.26 + 0.62 * fiber, deep), 0, 1); keep = 1 - 0.12 * deep * (1 - fiber); down = 0.25 + 0.05 * deep - 0.05 * fiber * deep;
          }
          ht[k] = 0.0016 * g1 + 0.002 * n1 + 0.004 * mid[q] - down;
          const e = 4 * k, c = show > 1 ? 1 : show; for (let z = 0; z < 3; z++) { const o = base[z] + (light[z] - base[z]) * tone; color[e + z] = (o + (pale[z] - o) * c) * keep; } color[e + 3] = 255;
        }
      }
    }
  } else {
    const swirl = noise(r, N, N, 190, 74);
    const near = ['long', 'short'].map((piece) => QUILLS[piece].map(([s, x, rad], n) => ({ cx: (s - PLAN.p0) * kx, cy: (piece === 'short' ? 0.75 : 0.25) * H + x * ky, rad, turn: 1.1 + 2.1 * n + (piece === 'short' ? 0.8 : 0) })));
    for (let y = 0; y < H; y++) {
      const quills = near[y < H / 2 ? 0 : 1];
      for (let x = 0; x < W; x++) {
        const k = y * W + x, q = ((y * step) & m) * N + ((x * step) & m), g1 = grain[q], n1 = net[q], X = x * step, Y = y * step, way = smooth(0.5 + 1.6 * mid[(((Y >> 1) & m) * N) + ((X >> 1) & m)]), w1 = mix(swirl[((X + Y) & m) * N + ((X - Y) & m)], swirl[((X - Y) & m) * N + ((X + Y) & m)], way);
        let line = 0.5 + 0.5 * clamp(0.9 * w1 + 0.7 * n1 + 0.5 * g1, -1, 1), h = 0, dark = 0;
        for (const o of quills) {
          const a = (x - o.cx) / kx, b = (y - o.cy) / ky, z = Math.sqrt(a * a + b * b) / o.rad;
          if (z > 2.6) continue;
          // the skin runs in rings round a bump; the bump has a dark rim, deepest on one side, and the pit of the quill in its middle
          const round = smooth((2.6 - z) / 1.3), w = z + 0.06 * w1 + 0.05 * n1 + 0.05 * mid[q], ring = 0.5 + 0.5 * Math.cos(w * 17 + 1.5 * mid[q]), side = 0.62 + 0.38 * Math.cos(Math.atan2(b, a) - o.turn), rim = Math.exp(-(((w - 0.86) / 0.17) ** 2)), pit = Math.exp(-(((Math.hypot(a / o.rad - 0.12, b / o.rad + 0.08) + 0.1 * n1) / 0.24) ** 2));
          line = mix(line, z > 0.95 ? mix(line, ring, 0.55 * side) : 0.35 * line + 0.2 * ring, round);
          h -= 0.07 * rim * side + 0.16 * pit; dark = Math.max(dark, 0.95 * rim * side, 0.95 * pit, z < 1.15 ? 0.5 * smooth((1.15 - w) / 0.35) + 0.4 * Math.max(0, n1 + 0.5 * w1) * smooth((1 - z) / 0.2) : 0.16 * smooth((2 - z) / 0.9));
        }
        ht[k] = h - 0.022 * line + 0.003 * g1 + 0.006 * mid[q];
        px(k, base, light, clamp(0.6 + 0.4 * cloud[q] + 0.25 * mid[q] + 0.1 * g1, 0, 1), 1.08 - 0.2 * line);
        if (dark > 0) { const e = 4 * k, c = Math.min(1, dark); for (let z = 0; z < 3; z++) color[e + z] = mix(color[e + z], pale[z] * (1 - 0.5 * c * c), c); }
      }
    }
  }
  /** Sinks a soft spot of half widths ru along `turn` and rv across it into the relief and darkens the skin there; `cut` as deep as the deepest only. */
  const cut = new Float32Array(W * H), spot = (piece, p, x, ru, rv, turn, deep, shade) => {
    const cx = (p - PLAN.p0) * kx, cy = (piece === 'short' ? 0.75 : 0.25) * H + x * ky, reach = Math.max(ru, rv), c = Math.cos(turn), s = Math.sin(turn);
    for (let j = Math.max(0, Math.ceil(cy - reach * ky)); j <= Math.min(H - 1, cy + reach * ky); j++) for (let i = Math.max(0, Math.ceil(cx - reach * kx)); i <= Math.min(W - 1, cx + reach * kx); i++) {
      const a = (i - cx) / kx, b = (j - cy) / ky, u = (a * c + b * s) / ru, v = (b * c - a * s) / rv, d = 1 - u * u - v * v;
      if (d > 0) { const k = j * W + i, z = d * d; if (deep) cut[k] = Math.max(cut[k], deep * z); if (shade) { const e = 4 * k, f = 1 - shade * z; color[e] *= f; color[e + 1] *= f; color[e + 2] *= f; } }
    }
  };
  for (const [piece, s, x] of furrows) spot(piece, s, x, 0.95, 0.95, 0, 0.13, 0);                          // the thread lies in a furrow
  for (const [piece, s, x, way] of holes) { spot(piece, s, x, 0.62, 0.7, way, 0.26, 0); spot(piece, s, x, 0.46, 0.4, way, 0, 0.9); }
  for (let k = 0; k < ht.length; k++) ht[k] -= cut[k];
  // past the edge the hide runs down the side, a shade darker, to the painted line above the lining
  for (let y = 0; y < H; y++) { const x = Math.abs(((y % (H / 2)) / (H / 2) - 0.5) * 2 * HALF), f = 1 - 0.5 * smooth((x - 8.3) / 0.6); if (f < 1) for (let e = 4 * y * W, z = e + 4 * (y < H / 2 ? W : Math.min(W, Math.round((plain + 0.4 - PLAN.p0) * kx))); e < z; e++) if ((e & 3) !== 3) color[e] *= f; }

  // the lining: smooth calf with pores and a soft net of wrinkles
  const S = 512, dots = noise(r, S, S, 74, 70), wrinkle = noise(r, S, S, 30, 27), cl = noise(r, S, S, 6, 6), lh = new Float32Array(S * S), lc = new Uint8Array(S * S * 4), cream = rgb(L.lining);
  for (let i = 0; i < lh.length; i++) { const v = Math.max(0, 1 - Math.abs(wrinkle[i]) / 0.25), pore = Math.max(0, dots[i] - 0.62) / 0.38; lh[i] = -0.01 * v - 0.03 * pore; const f = 1 + 0.035 * cl[i] - 0.04 * v - 0.3 * pore; for (let c = 0; c < 3; c++) lc[4 * i + c] = clamp(cream[c] * f, 0, 255); lc[4 * i + 3] = 255; }
  // the thread: strands laid round each other
  const T = 64, strand = new Float32Array(T * T), tc = new Uint8Array(T * T * 4), dye = rgb(L.thread);
  for (let i = 0; i < strand.length; i++) { const v = Math.abs(Math.sin(Math.PI * ((i % T) + Math.floor(i / T)) / T)); strand[i] = 0.07 * v; for (let c = 0; c < 3; c++) tc[4 * i + c] = clamp(dye[c] * (0.45 + 0.68 * v ** 0.6), 0, 255); tc[4 * i + 3] = 255; }
  return [{ data: color, width: W, height: H }, normals(ht, W, H, kx, ky), { data: lc, width: S, height: S }, normals(lh, S, S, S / TILE, S / TILE, true), { data: tc, width: T, height: T }, normals(strand, T, T, T / 0.7, T / 0.7, true)];
}

// ------------------------------------------------------------------------------------------------------------------ the strap
export async function buildStrap({ M, S, look, renderer, report }) {
  const o = S.o, L = { ...look.leather, ...SHADES[look.band] }, ostrich = L.kind === 'ostrich', group = new THREE.Group(), own = []; group.name = 'strap';
  const lists = {}, into = (name) => (lists[name] ||= []);

  // ---- the two pieces: line, faces, outline
  const wraps = { bar: { y: o.wrapY, up: o.wrapUp, down: o.wrapDown }, buckle: { y: NOSE, up: o.foldR, down: FOLD } };
  for (const w of Object.values(wraps)) w.len = halfRound(w);
  const lines = { short: S.shortLine, long: S.longLine }, had = new Map();
  const line = (piece, s) => { const key = piece + s; let q = had.get(key); if (!q) had.set(key, q = lines[piece](s)); return q; };
  const at = (piece, s, x, off, out) => { const q = line(piece, s); out[0] = x; out[1] = q.P[0] + q.N[0] * off; out[2] = q.P[1] + q.N[1] * off; };
  const nearP = (piece, s) => (piece === 'short' ? smooth((s - S.uP + 4.5) / 4.5) : 0);
  const top = (piece, s) => { const t = S.faces(s).top; return t + (o.wrapUp - t) * (1 - smooth(s / 3.1)) + (o.foldR - t) * nearP(piece, s); };
  const turned = (piece, s) => s <= TURN || (piece === 'short' && s >= S.uP - TURN2);
  const under = (piece, s) => { const u = S.faces(s).under + STEP / 2; return turned(piece, s) ? u + (o.wrapDown - u) * (1 - smooth(s / 2)) * (s <= TURN ? 1 : 0) + (FOLD - u) * nearP(piece, s) : u - STEP; };
  // The padding: how far the outside lies below its middle at x, of half width h, and how steeply it falls there. Level over the middle, it falls
  // to the row of stitches and runs on nearly level to the edge
  const pad = (piece, s) => mix(PAD[0], PAD[1], smooth((s - 6) / 40)) * (1 - 0.7 * nearP(piece, s)) * smooth((s + 1.2) / 5);
  const shape = (e) => { const t = clamp((5.2 - e) / 4.2, 0, 1); return t * t * (1.6 - 0.6 * t * t); }, steep = (e) => { const t = clamp((5.2 - e) / 4.2, 0, 1); return t < 1 ? (3.2 * t - 2.4 * t ** 3) / 4.2 : 0; };
  const fall = (piece, s, x, h) => pad(piece, s) * shape(h - Math.abs(x)), slope = (piece, s, x, h) => pad(piece, s) * steep(h - Math.abs(x)) * Math.sign(x);
  const slot0 = S.uP - o.slotBack, slotAt = (s) => { const d = s - slot0; return d <= 0 ? 0 : d >= o.slot ? o.slot : Math.sqrt(o.slot ** 2 - (o.slot - d) ** 2); };
  const CELL = 1.6, tip0 = o.long - o.tip;
  const stations = {
    short: [...range(0, TURN, 6), TURN + 0.01, ...range(TURN + 0.6, S.uP - TURN2 - 1, 42), S.uP - TURN2 - 0.01, ...range(S.uP - TURN2, slot0 - 0.2, 8), ...range(0, 1, 10).map((t) => slot0 + o.slotBack * t * t)],
    long: (() => {
      const s = [...range(0, TURN, 6), TURN + 0.01, ...range(TURN + 0.6, S.holeS[0] - CELL, 38)];
      S.holeS.forEach((h, i) => { s.push(...range(h - CELL, h + CELL, SIDE).slice(i ? 0 : 1)); const n = S.holeS[i + 1]; if (n) s.push(...range(h + CELL, n - CELL, 4).slice(1, -1)); });
      const last = s[s.length - 1]; if (last < tip0 - 1) s.push(...range(last, tip0, Math.ceil(tip0 - last)).slice(1));
      const from = s[s.length - 1]; return [...s, ...range(0, 1, 26).slice(1).map((t) => from + (o.long - from) * (1 - (1 - t) ** 2.2))];
    })(),
  };
  const halfAt = { short: (s) => S.width(s) / 2, long: S.longHalf }, full = (s) => S.width(s) / 2;
  /** Unit normal of a face at s, worked out from the curve, so that strips and hole squares meet without a crease. */
  const known = new Map();
  const normalAt = (piece, s, off, side) => {
    const key = `${piece}${side}${s.toFixed(4)}`; let v = known.get(key); if (v) return v;
    const a = [0, 0, 0], b = [0, 0, 0], lim = piece === 'short' ? S.uP : o.long, over = (q) => side < 0 && turned(piece, q) !== turned(piece, s), s0 = over(s - 0.12) ? s : Math.max(0, s - 0.12), s1 = over(s + 0.12) ? s : Math.min(lim, s + 0.12);
    at(piece, s0, 0, side * off(s0), a); at(piece, s1, 0, side * off(s1), b);
    const l = Math.hypot(b[1] - a[1], b[2] - a[2]), n = line(piece, s).N; v = [0, (b[2] - a[2]) / l, (a[1] - b[1]) / l]; if ((v[1] * n[0] + v[2] * n[1]) * side < 0) v = v.map((c) => -c);
    known.set(key, v); return v;
  };
  const crowned = (piece, s, x, side, n) => { if (side < 0) return n; const k = slope(piece, s, x, full(s)), l = Math.hypot(1, k); return [k / l, n[1] / l, n[2] / l]; };
  const facing = (piece, s, k) => { const q = line(piece, s); return [0, q.N[0] * k, q.N[1] * k]; };
  /** The outline: s, half width, and the outward normal along s and x. Only the tip leans; the sides count as straight. */
  const outline = (piece) => stations[piece].map((s, i, all) => {
    const h = halfAt[piece](s);
    if (piece === 'short' || s < tip0) return { s, h, ns: 0, nx: 1 };
    if (i === all.length - 1) return { s, h: 0, ns: 1, nx: 0 };
    const a = all[i - 1], b = all[i + 1], dh = halfAt.long(b) - halfAt.long(a), l = Math.hypot(b - a, dh);
    return { s, h, ns: -dh / l, nx: (b - a) / l };
  });
  const ends = new Map(), endOf = (d) => {      // a contour drawn in by d ends where its two sides meet, short of the tip
    if (!ends.has(d)) { let e = o.long - d; for (const s of range(tip0, o.long - 0.02, 1200)) { const dh = halfAt.long(s + 0.01) - halfAt.long(s - 0.01), l = Math.hypot(0.02, dh); if (halfAt.long(s) - 0.02 / l * d <= 0.004) { e = s + dh / l * d; break; } } ends.set(d, e); }
    return ends.get(d);
  };
  const inset = (q, d) => { const s = q.s - q.ns * d, h = q.h - q.nx * d; return q.s > tip0 && (h <= 0.004 || s >= endOf(d)) ? [endOf(d), 0.004] : [s, Math.max(0.004, h)]; };

  // ---- the maps' coordinates, from mm along p and across: a place in the two pictures of the hide, or on the lining's tile
  const wide = widest(renderer), PLAN = { w: wide, h: wide * 9 / 32, p0: -(wraps.bar.len + TURN + 0.6) }; PLAN.len = o.long + 1.5 - PLAN.p0;
  const PLAIN = S.uP + wraps.buckle.len + TURN2 + 1;                       // the loops' hide is taken from the short piece's row past this
  const mm = (p, x, t) => { t[0] = p; t[1] = x; };
  const second = (g, fn) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...fn(uv.getX(i), uv.getY(i))); return g; };
  const onPlan = (piece) => (p, x) => [(p - PLAN.p0) / PLAN.len, (piece === 'short' ? 0.75 : 0.25) + clamp(x, 0.1 - HALF, HALF - 0.1) / (4 * HALF)], onCalf = (p, x) => [p / TILE, x / TILE];

  // ---- the pieces
  const C13 = range(0, 1, 12).map((t) => 1 - (1 - t) ** 1.25);             // closer together towards the edge, where the padding falls away
  for (const piece of ['short', 'long']) {
    const hideOf = (g) => { into(`strap-${piece}, hide`).push(second(g, onPlan(piece))); }, calfOf = (g) => { into(`strap-${piece}, lining`).push(second(g, onCalf)); }, raw = piece === 'long' ? into('strap-long, holes') : null;
    const O = outline(piece), skinRow = O.map((q) => inset(q, RT)), backRow = O.map((q) => inset(q, RB)), last = O.length - 1;
    const middle = (h) => Math.min(CELL, 0.3 * h), T = (s) => top(piece, s), U = (s) => under(piece, s), out3 = (side, s, x) => side * ((side > 0 ? T(s) - fall(piece, s, x, full(s)) : U(s)));
    const panel = (put, rows, i0, i1, cols, x, off, side, uvp) => {
      if (i1 <= i0) return;
      const g = sheet(i1 - i0 + 1, cols, (i, j, out) => { const s = rows[i0 + i][0], X = x(rows[i0 + i], j); at(piece, s, X, out3(side, s, X), out); }, (i, j, t) => mm(uvp(rows[i0 + i][0]), x(rows[i0 + i], j), t), facing(piece, rows[(i0 + i1) >> 1][0], side));
      for (let i = i0; i <= i1; i++) for (let j = 0; j < cols; j++) g.attributes.normal.setXYZ((i - i0) * cols + j, ...crowned(piece, rows[i][0], x(rows[i], j), side, normalAt(piece, rows[i][0], off, side)));
      put(g);
    };
    const iTurn = stations[piece].findIndex((s) => s > TURN) - 1, iBack = piece === 'short' ? stations.short.findIndex((s) => s >= S.uP - TURN2) : last + 1;
    const inside = (s) => (s <= TURN ? -wraps.bar.len - s : S.uP + wraps.buckle.len + (S.uP - s));      // p on the turned-in hide
    for (const side of [1, -1]) {
      const from = piece === 'short' ? (r) => slotAt(r[0]) : (r) => middle(r[1]), x = (r, j) => side * mix(from(r), r[1], C13[j]), flat = (r, j) => side * mix(from(r), r[1], j / 3);
      panel(hideOf, skinRow, 0, last, 13, x, T, 1, (s) => s);
      panel(hideOf, backRow, 0, iTurn, 4, flat, U, -1, inside);
      panel(calfOf, backRow, iTurn + 1, iBack - 1, 4, flat, U, -1, (s) => s);
      if (piece === 'short') panel(hideOf, backRow, iBack, last, 4, flat, U, -1, inside);
      // the edge: the hide rolls over and runs down the side to the lining, which shows its own thickness
      const edgeAt = (i, d, off, out) => { const [s, h] = inset(O[i], d); at(piece, s, side * h, off(O[i].s, inset(O[i], RT)[1]), out); };
      const roll = [...range(0, 90, 7).map((a) => [Math.sin(a * DEG), Math.cos(a * DEG)]), [1, 0]], calf = (s) => -U(s) + (turned(piece, s) ? 0.3 : CALF), high = (s, x0) => T(s) - fall(piece, s, x0, full(s));
      hideOf(sheet(O.length, roll.length, (i, j, out) => { const [c, n] = roll[j], tail = j === roll.length - 1; edgeAt(i, RT * (1 - c), (s, x0) => (tail ? calf(s) - 0.03 : high(s, x0) - Math.min(RT, high(s, x0) - calf(s)) * (1 - n)), out); },
        (i, j, t) => mm(O[i].s, side * (O[i].h - RT + RT * 1.57 * Math.min(1, j / 7) + (j > 7 ? 0.9 : 0)), t), [side, 0, 0]));
      const low = [[0.06, 0], ...range(0, 90, 3).map((a) => [RB * (1 - Math.cos(a * DEG)), 1 - Math.sin(a * DEG)])];
      const lower = (i0, i1, put, uvp) => { if (i1 > i0) put(sheet(i1 - i0 + 1, low.length, (i, j, out) => edgeAt(i0 + i, low[j][0], (s) => (j ? RB * low[j][1] - U(s) : calf(s)), out), (i, j, t) => mm(uvp(O[i0 + i].s), side * (O[i0 + i].h + 0.6 - 0.15 * j), t), [side, 0, 0])); };
      lower(0, iTurn, hideOf, inside); lower(iTurn + 1, iBack - 1, calfOf, (s) => s); if (piece === 'short') lower(iBack, last, hideOf, inside);
      if (piece === 'short') { const s = range(0, 1, 10).map((t) => slot0 + o.slotBack * t * t); hideOf(sheet(s.length, 2, (i, j, out) => at(piece, s[i], side * slotAt(s[i]), j ? T(s[i]) : -U(s[i]), out), (i, j, t) => mm(s[i], HALF, t), [-side, 0, 0])); }
    }
    if (piece === 'long') {        // the middle strip, whole between the holes and cut round each of them
      const strip = (r, j) => middle(r[1]) * (j / 2 - 1), R = o.holeR, holeAt = (rows, h) => rows.findIndex((r) => Math.abs(r[0] - (h - CELL)) < 1e-6);
      for (const [put, rows, off, side, begin] of [[hideOf, skinRow, T, 1, 0], [calfOf, backRow, U, -1, iTurn + 1]]) {
        let i0 = begin;
        for (const h of S.holeS) {
          const i = holeAt(rows, h); panel(put, rows, i0, i, 5, strip, off, side, (s) => s); i0 = i + SIDE;
          const steps = [[1, 0], [0.62, 0], [0.3, -0.03], [0, -0.09, 0.2], [0, -0.16, 0.08], [0, -0.27, 0]];      // [towards the square's rim, height] or [0, height, distance from the lip]
          const spot = (a, [f, , ring = 0]) => { const q = a % (4 * SIDE), e = Math.floor(q / SIDE), t = (q % SIDE) / SIDE * 2 - 1, [u, v] = [[1, t], [-t, 1], [-1, -t], [t, -1]][e], c = CELL * f + (R + ring) * (1 - f) / Math.hypot(u, v); return [h + u * c, v * c]; };
          const g = sheet(4 * SIDE + 1, steps.length, (a, j, out) => { const [s, y] = spot(a, steps[j]); at(piece, s, y, side * (off(s) + steps[j][1] * (side > 0 ? 1 : 0.6)), out); }, (a, j, uv) => mm(...spot(a, steps[j]), uv), facing(piece, h, side));
          for (let a = 0; a <= 4 * SIDE; a++) for (let j = 0; j < 2; j++) g.attributes.normal.setXYZ(a * steps.length + j, ...normalAt(piece, spot(a, steps[j])[0], off, side));
          put(g);
        }
        panel(put, rows, i0, last, 5, strip, off, side, (s) => s);
      }
      panel(hideOf, backRow, 0, iTurn, 5, strip, U, -1, inside);
      for (const h of S.holeS) raw.push(second(gridGeo(33, 2, (a, j, out) => { const b = TAU * a / 32, s = h + R * Math.cos(b); at(piece, s, R * Math.sin(b), j ? T(s) - 0.26 : 0.15 - U(s), out); }), onCalf));
    }
    // round the spring bar, and the short piece round the buckle's bar: half an ellipse with its true normals
    for (const w of [{ s: 0, dir: -1, x0: 0, ...wraps.bar }, ...(piece === 'short' ? [{ s: S.uP, dir: 1, x0: o.slot, ...wraps.buckle }] : [])]) {
      const q = line(piece, w.s), h = halfAt[piece](w.s), NA = 16, A = range(0, Math.PI, NA), n = A.map((a) => { const c = Math.cos(a), v = [c / (c > 0 ? w.up : w.down), Math.sin(a) / w.y], l = Math.hypot(...v); return v.map((k) => k / l); });
      const dirAt = (i) => [0, q.N[0] * n[i][0] + q.T[0] * w.dir * n[i][1], q.N[1] * n[i][0] + q.T[1] * w.dir * n[i][1]], sag = (i, x) => (Math.cos(A[i]) > 0 ? Math.cos(A[i]) * fall(piece, w.s, x, full(w.s)) : 0);
      const put = (i, e, k, x, out, less = 0) => { const c = Math.cos(A[i]), up = (c * (c > 0 ? w.up : w.down) - less - n[i][0] * e) * k, y = (Math.sin(A[i]) * w.y - n[i][1] * e) * k * w.dir; out[0] = x; out[1] = q.P[0] + q.N[0] * up + q.T[0] * y; out[2] = q.P[1] + q.N[1] * up + q.T[1] * y; };
      const outward = [0, q.T[0] * w.dir, q.T[1] * w.dir], inner = (i) => h - mix(RT, RB, i / NA), p = (i) => w.s + w.dir * w.len * i / NA;
      for (const side of [1, -1]) {
        const x = (i, j) => side * mix(w.x0, inner(i), C13[j]), g = sheet(A.length, 13, (i, j, out) => put(i, 0, 1, x(i, j), out, sag(i, x(i, j))), (i, j, t) => mm(p(i), x(i, j), t), outward);
        for (let i = 0; i < A.length; i++) for (let j = 0; j < 13; j++) { const k = slope(piece, w.s, x(i, j), full(w.s)) * Math.max(0, Math.cos(A[i])), l = Math.hypot(1, k), d = dirAt(i); g.attributes.normal.setXYZ(i * 13 + j, k / l, d[1] / l, d[2] / l); }
        hideOf(g);
        const cp = [...range(0, 90, 5).map((a) => [1 - Math.sin(a * DEG), 1 - Math.cos(a * DEG), 1]), [0, 1.3, 1], [0, 1.3, 0.02]];
        hideOf(sheet(A.length, cp.length, (i, j, out) => { const r = h - inner(i), [d, e, k] = cp[j]; put(i, r * e, k, side * (h - (h - inner(i)) * d), out, sag(i, inner(i)) * (k < 1 ? 0 : 1)); }, (i, j, t) => mm(p(i), side * (inner(i) + 0.14 * j), t), [side, 0, 0]));
        if (w.x0) hideOf(sheet(A.length, 2, (i, j, out) => put(i, 0, j ? 1 : 0.02, side * w.x0, out), (i, j, t) => mm(p(i), HALF, t), [-side, 0, 0]));
      }
    }
    // the cut end of the turned-in hide, standing on the lining
    for (const [s, k, on] of [[TURN, 1, true], [S.uP - TURN2, -1, piece === 'short']]) if (on) {
      const h = halfAt[piece](s) - RB, q = line(piece, s);
      hideOf(sheet(9, 2, (i, j, out) => at(piece, s, h * (i / 4 - 1), -U(s) + j * (STEP + 0.03), out), (i, j, t) => mm(s, HALF, t), [0, q.T[0] * k, q.T[1] * k]));
    }
    // the ostrich's bumps stand up from the skin
    if (ostrich) for (const [s, x, rad] of QUILLS[piece]) if (piece === 'long' || s < S.uP - 24) {
      const spot = (i, j) => { const z = rad * Math.max(0.01, i / 7), a = TAU * j / 22; return [s + z * Math.cos(a), x + z * Math.sin(a)]; };
      hideOf(sheet(8, 23, (i, j, out) => { const [a, b] = spot(i, j), z = i / 7; at(piece, a, b, T(a) - fall(piece, a, b, full(a)) + 0.36 * (1 - z * z) ** 1.6 - 0.025 * z, out); }, (i, j, t) => mm(...spot(i, j), t), facing(piece, s, 1)));
    }
  }

  // ---- the stitches, on both faces, each slanting a little across the row from hole to hole
  const holes = [], furrows = [];
  const sew = (piece, path, pitch) => {
    const thread = into(`strap-${piece}, thread`), acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = acc[acc.length - 1], n = piece === 'long' ? 2 * Math.round(total / pitch / 2) : Math.round(total / pitch);
    const point = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); return path[i - 1].map((v, k) => mix(v, path[i][k], t)); };
    const one = (a, b, face) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], NI = face > 0 ? 13 : 9, NJ = face > 0 ? 9 : 7, lean = face > 0 ? 0.1 : 0.16;
      thread.push(second(sheet(NI, NJ, (i, j, out) => {
        const t = 0.5 - 0.5 * Math.cos(Math.PI * i / (NI - 1)), b0 = TAU * ((j - (NJ >> 1)) / (NJ - 1) + 0.25), r = THREAD * (0.75 + 0.25 * Math.sin(Math.PI * t)) * Math.sin(Math.PI * (0.05 + 0.9 * t)) ** 0.12;
        const y = lean * (1 - 2 * t) + r * Math.cos(b0), g = 0.02 + 0.96 * t, s = a[0] + d[0] * l * g + e[0] * y, x = a[1] + d[1] * l * g + e[1] * y, z = (face > 0 ? -0.4 : -0.55) + 0.4 * Math.sin(Math.PI * t) ** 0.35 + r * 0.85 * Math.sin(b0);
        at(piece, s, x, face * ((face > 0 ? top(piece, s) - fall(piece, s, x, full(s)) : under(piece, s)) + z), out);
      }, (i, j, t) => { t[0] = l * 0.36 * (1 - Math.cos(Math.PI * i / (NI - 1))); t[1] = 3 * j / (NJ - 1); }, facing(piece, a[0], face)), (u, v) => [u, v]));
    };
    for (let k = 0; k <= n; k++) { const a = point(total * k / n), b = point(Math.min(total, total * k / n + 0.1)), c = point(Math.max(0, total * k / n - 0.1)); holes.push([piece, ...a, Math.atan2(b[1] - c[1], b[0] - c[0])]); }
    for (let k = 0; k < n; k++) for (const face of [1, -1]) one(point(total * k / n), point(total * (k + 1) / n), face);
    for (const d of range(0, total, Math.ceil(total / 0.2))) furrows.push([piece, ...point(d)]);
  };
  for (const side of [1, -1]) sew('short', range(o.stitchAt, S.uP - ROW_END, 60).map((s) => [s, side * (halfAt.short(s) - o.stitchIn)]), o.stitch);
  { const s = S.uP - CROSS, h = halfAt.short(s) - 1.5; sew('short', range(-h, h, 12).map((x) => [s, x]), o.stitch); }
  const row = outline('long').map((q) => inset(q, o.stitchIn)).filter((q) => q[0] > o.stitchAt && q[0] < o.long - APEX - 0.6);
  row.unshift([o.stitchAt, halfAt.long(o.stitchAt) - o.stitchIn]); row.push([o.long - APEX, 0]);
  sew('long', [...row, ...row.slice(0, -1).reverse().map(([s, x]) => [s, -x])], o.stitch);

  // ---- the loops: the first is sewn into the short piece, the second slides on it
  o.loops.forEach((back, nth) => {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, hx = halfAt.short(u) + 0.3, R = 0.9, w = o.loopW / 2, bev = 0.3, thin = 0.18, thick = Math.min(o.loopT, 1.0);
    const low = -under('short', u) - 0.04, hi = S.lift(s) + top('long', s) + 0.06, path = [];        // once round the inside from the middle of the underside, with its outward normal
    const put = (x, y, nx, ny) => path.push([x, y, nx, ny]), corner = (cx, cy, a0) => { for (const a of range(a0, a0 + 90, 8)) put(cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)); };
    const flat = hx - R, ARCH = 0.25, arch = (x) => ARCH * (1 - (x / flat) ** 2) ** 2, tilt = (x) => 4 * ARCH * (x / flat) * (1 - (x / flat) ** 2) / flat;
    for (const x of range(0, flat, 4).slice(0, -1)) put(x, low, 0, -1);
    corner(flat, low + R, 270); corner(flat, hi - R, 0); for (const x of range(flat, -flat, 12).slice(1, -1)) { const l = Math.hypot(1, tilt(x)); put(x, hi + arch(x), tilt(x) / l, 1 / l); }
    corner(-flat, hi - R, 90); corner(-flat, low + R, 180); for (const x of range(-flat, 0, 4).slice(1)) put(x, low, 0, -1);
    const run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])); });
    // under the wrist the loop is pared thin, so that it lies no deeper than the lining by more than a hair
    const pos = (i, a, t, out) => { const p = path[i], d = t * mix(1, thin / thick, Math.max(0, -p[3])), y = p[1] + p[3] * d; out[0] = p[0] + p[2] * d; out[1] = q.P[0] + q.N[0] * y + q.T[0] * a; out[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const up = [0, q.N[0], q.N[1]], n = path.length, whole = run[n - 1], plan = onPlan('short'), list = into('strap-short, loops'), turnBack = (r) => (Math.abs(r) > 8.8 ? Math.sign(r) * (17.6 - Math.abs(r)) : r), skin = (g) => list.push(second(g, (a, r) => plan(PLAIN + 3.5 + nth * 6.5 + a, turnBack(r))));
    skin(sheet(n, 7, (i, j, out) => pos(i, (w - bev) * (j / 3 - 1), thick, out), (i, j, t) => mm((w - bev) * (j / 3 - 1), run[i] - whole / 2, t), up));
    const e = [...range(0, 90, 4).map((a) => [w - bev * (1 - Math.sin(a * DEG)), thick - bev * (1 - Math.cos(a * DEG))]), [w, 0.1], [w - 0.1, 0]];
    for (const k of [1, -1]) skin(sheet(n, e.length, (i, j, out) => pos(i, k * e[j][0], e[j][1], out), (i, j, t) => mm(k * e[j][0], run[i] - whole / 2, t), [0, q.T[0] * k, q.T[1] * k]));
    into('strap-short, lining').push(second(sheet(n, 2, (i, j, out) => pos(i, (w - 0.1) * (2 * j - 1), 0, out), (i, j, t) => mm((w - 0.1) * (2 * j - 1), run[i], t), up.map((v) => -v)), onCalf));
  });

  // ---- the materials
  const began = performance.now(), rows = ROWS[`${look.band} ${look.length}`] || ROWS[`${look.band} quartz`], key = [L.kind, L.base, L.light, L.crease, L.thread, L.lining, look.band, look.length, S.uP, o.long, o.width, PLAN.w];
  const pics = await kept('jlc-reverso-small', 'strap', key, () => drawAll({ PLAN, L, rows, holes, furrows, plain: PLAIN }));
  report.strap = { paintMs: Math.round(performance.now() - began) };
  const [plan, relief, calf, calfRelief, cord, cordRelief] = pics.map((p, i) => {
    const t = new THREE.DataTexture(p.data, p.width, p.height), wrap = i > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    if (i === 0 || i === 2 || i === 4) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.anisotropy = M.maxAniso; t.needsUpdate = true; own.push(t); return t;
  });
  const inRoom = (name, m, studio, box) => { m.onBeforeCompile = (p) => { p.fragmentShader = p.fragmentShader.replace('#include <opaque_fragment>', scattered('1.0', studio, box)); }; m.customProgramCacheKey = () => `reverso strap ${name} scattered ${studio}`; own.push(m); return m; };
  const varnish = ostrich ? { roughness: 0.58, specularIntensity: 0.6, clearcoat: 0.22, clearcoatRoughness: 0.42 } : { roughness: 0.42, specularIntensity: 0.8, clearcoat: 0.75, clearcoatRoughness: 0.18 };
  const mats = {
    hide: inRoom('hide', new THREE.MeshPhysicalMaterial({ metalness: 0, map: plan, normalMap: relief, clearcoatNormalMap: relief, clearcoatNormalScale: new THREE.Vector2(0.8, 0.8), ...varnish }), 0.24, 0.3),
    lining: inRoom('lining', new THREE.MeshPhysicalMaterial({ metalness: 0, roughness: 0.68, specularIntensity: 0.5, map: calf, normalMap: calfRelief }), 0.14, 0.16),
    thread: inRoom('thread', new THREE.MeshPhysicalMaterial({ metalness: 0, roughness: 0.6, specularIntensity: 0.5, map: cord, normalMap: cordRelief }), 0.26, 0.32),
    holes: inRoom('holes', new THREE.MeshStandardMaterial({ color: new THREE.Color(L.base).multiplyScalar(0.5), metalness: 0, roughness: 0.95, side: THREE.DoubleSide }), 0.1, 0.12),
  };
  let triangles = 0;
  for (const [name, list] of Object.entries(lists)) {
    const mesh = new THREE.Mesh(merge(list), mats[name.split(', ')[1]] || mats.hide); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); triangles += mesh.geometry.index.count / 3;
  }
  Object.assign(report.strap, { triangles, draws: group.children.length });
  if (triangles > 90000) report.warnings.push(`strap: ${triangles} triangles`);
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}

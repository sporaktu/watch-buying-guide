// The Calatrava's strap: glossy alligator with big square scales, padded towards the lugs, over a smooth calf lining stamped with the
// Calatrava cross, sewn with a thick slanting thread. Chocolate brown on the 6119R, black on the 6119G. Where it runs, how wide and how
// thick it is come from band.js; the pin buckle is buckle.js.
//
// Each piece is swept along its line. The hide has one coordinate p all along: 0 to the end on the outside, below 0 round the spring bar
// and on along the inside to where the turned-in end is glued down, and on the short piece past its end round the buckle's bar; x runs
// across. One plan of both pieces along p holds what is drawn into the hide (creases, stitch holes, the furrow of the thread), and a small
// tile its fine wrinkles. The first scales beside the lugs lie where the maker's front and back strap pictures show them (31.1 px a mm at
// the lugs; from behind 46.7): the two pictures agree on both creases of the 6 o'clock half. The rest are drawn by lot.
import * as THREE from '../../vendor/three.module.js';
import { fade, fading } from '../../kit/left.js';
import { TAU, DEG, gridGeo, merge, rng } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { smooth } from './band.js';
import { crossOutline, crossRidges } from './lettering.js';
import { scattered, widest } from './finish.js';

export const NOSE = 2.4;                 // [E] the fold at the buckle reaches this far past its bar
const RT = 0.36, RB = 0.25;              // [E] the rounded edges of hide and lining
const TURN = 2.0, TURN2 = 5.5, STEP = 0.16;      // [R] from behind: the hide comes 3.6 back round the bar; at the buckle [E]; it stands STEP off the lining
const PAD = [0.62, 0.3];                 // [R] side and front: the outside falls this much from its middle to its edges, at the lugs and at the end
const THREAD = 0.41, ROW_END = 7.8;      // [R] from behind: a thread 0.8 wide; [E] the side rows of the short piece end under the first loop
const TIP = 0.6, APEX = 3.0;             // [R] the maker's buckle picture: the tip a rounded point, the row of stitches running round it
const TILE = 14, SIDE = 10;              // mm to a tile of the fine wrinkles; steps along one side of the square round a hole
const STAMP = { at: 14.6, r: 4.45, half: 6 };    // [R] from behind: the cross in the lining, its middle this far from the bar
// creases: `at` along p, each with the lengthways splits [x, slant] of the scale row that ends there
const FIRST = {
  short: [{ at: -5.4 }, { at: 8.4, splits: [[-3.4, 0], [6.9, -0.09]] }, { at: 21.5, splits: [[-3.5, 0.02], [5.5, -0.07]] }],
  long: [{ at: -5.0 }, { at: 9.6, splits: [[-8.7, 0.02], [0.45, 0]] }, { at: 22.5, splits: [[0.2, 0.06]] }, { at: 34.5, splits: [[1.3, 0.03], [-8.3, 0]] }],
};

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** gridGeo wound to face the way `out` points at its middle. */
export function sheet(ni, nj, pos, uv, out) {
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
  for (let y = 0; y < h; y++) { const v = y / h * cv, j = Math.floor(v), b = smooth(v - j), r0 = (j % cv) * cu, r1 = ((j + 1) % cv) * cu;
    for (let x = 0; x < w; x++) { const i = U[x], k = (i + 1) % cu, a = V[x]; out[y * w + x] = (g[r0 + i] * (1 - a) + g[r0 + k] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + k] * a) * b; } }
  return out;
}
/** Bytes: slopes in r and g, height in b, tone in a, from a tiling height (mm) and a tiling tone (-1 to 1). */
function slopes(size, mm, ht, tone, r) {
  const n = new Uint8Array(size * size * 4), k = size / mm / 2, m = size - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, e = 4 * i, a = -(ht[y * size + ((x + 1) & m)] - ht[y * size + ((x - 1) & m)]) * k, b = -(ht[((y + 1) & m) * size + x] - ht[((y - 1) & m) * size + x]) * k;
    n[e] = clamp(127.5 + 127 * a + r() - 0.5, 0, 255); n[e + 1] = clamp(127.5 + 127 * b + r() - 0.5, 0, 255); n[e + 2] = 128; n[e + 3] = clamp(127.5 + 110 * tone[i] + r() - 0.5, 0, 255);
  }
  return { data: n, width: size, height: size };
}
/** The creases of one piece from p0 to p1; none after `plain`. field(p, x) gives [distance to the nearest crossways crease, its width, distance
 *  to the nearest split, its own share]. */
function scales(first, p0, p1, plain, seed) {
  const r = rng(seed), rows = [{ at: p0 - 40, splits: [] }, ...first.map((f) => ({ splits: [[-1.0, 0.02]], ...f }))];
  while (rows[rows.length - 1].at < plain) {
    const last = rows[rows.length - 1], gap = mix(12.4, 8.6, clamp((last.at - 30) / 45, 0, 1)) + 2.6 * (r() - 0.5), mid = [(r() - 0.5) * 6.4, (r() - 0.5) * 0.12];
    const side = (r() < 0.5 ? -1 : 1) * (7.0 + 1.4 * r()), splits = [mid]; if (r() < 0.62) splits.push([side, (r() - 0.5) * 0.06]); if (r() < 0.25) splits.push([-side, 0]);
    rows.push({ at: last.at + gap, splits });
  }
  rows.push({ at: p1 + 50, splits: [[-4.2, 0], [5.4, 0]] });
  for (const b of rows) Object.assign(b, { tilt: (r() - 0.5) * 0.05, a: 0.25 + 0.3 * r(), f: 0.3 + 0.16 * r(), h: 6 * r(), a2: 0.08 + 0.1 * r(), f2: 0.9 + 0.5 * r(), h2: 6 * r(), wide: 1.35 + 0.95 * r() });      // [R] front strap picture: the crossways creases are bands 1.3 to 2.2 wide
  const wave = (b, x) => b.at + b.tilt * x + b.a * Math.sin(b.f * x + b.h) + b.a2 * Math.sin(b.f2 * x + b.h2);
  return (p, x, out) => {
    let i = 1; while (i < rows.length - 1 && wave(rows[i], x) < p) i++;
    const a = rows[i - 1], b = rows[i], da = p - wave(a, x), db = wave(b, x) - p, near = Math.min(da, db), one = da < db ? a : b, mid = (a.at + b.at) / 2;
    out[0] = near; out[1] = one.wide * (0.75 + 0.25 * Math.sin(0.7 * x + one.h * 3)) * (1 - 0.35 * Math.min(1, (x / 10) ** 2));
    let d = 9; for (const s of b.splits) { const at = s[0] + s[1] * (p - mid) + 0.14 * Math.sin(0.62 * p + s[0]), w = x - at; if (Math.abs(w) < Math.abs(d)) d = w; }
    // a split opens in a fork where it runs into a crease, as on the maker's pictures
    out[2] = Math.sign(d) * Math.max(0, Math.abs(d) - 0.55 * Math.max(0, 1 - near / 1.5) ** 2.2); out[3] = near;
  };
}

function drawAll(PLAN, holes, furrows, plain) {
  const r = rng(6119), N = 1024;
  // the tile: fine wrinkles, mostly across the strap, pores, and the clouding of the dye
  const n1 = noise(r, N, N, 96, 34), n2 = noise(r, N, N, 210, 90), n3 = noise(r, N, N, 40, 13), bend = noise(r, N, N, 11, 9), cloud = noise(r, N, N, 7, 5), cloud2 = noise(r, N, N, 23, 17), ht = new Float32Array(N * N), tone = new Float32Array(N * N);
  for (let i = 0; i < ht.length; i++) { const w = Math.max(0, 1 - Math.abs(n1[i] + 0.4 * n2[i]) / 0.16), some = smooth((bend[i] + 0.35) / 0.7); ht[i] = -0.004 * w * some + 0.0016 * n2[i] + 0.006 * n3[i] + 0.01 * bend[i]; tone[i] = 0.55 * cloud[i] + 0.25 * cloud2[i] + 0.12 * n2[i] - 0.25 * w * some; }
  const tile = slopes(N, TILE, ht, tone, r);
  // the broken skin inside the crossways creases: folds that run across the strap
  const f1 = noise(r, N, N, 30, 9), f2 = noise(r, N, N, 70, 20), f3 = noise(r, N, N, 150, 60);

  // the plan: r shade, g and b slopes along and across, a how pale a crease is
  const { w: W, h: H } = PLAN, kx = W / PLAN.len, ky = H / (4 * PLAN.half), down = new Float32Array(W * H), shade = new Float32Array(W * H), pale = new Float32Array(W * H), out = [0, 0, 0, 0], low = 6 * W / 4096, step = 8192 / W;      // step: the folds keep their size however fine the picture is
  for (const piece of ['short', 'long']) {
    const row = piece === 'short' ? H / 2 : 0, rows = H / 2, lw = Math.ceil(W / low) + 2, lh = Math.ceil(rows / low) + 2, F = [0, 1, 2].map(() => new Float32Array(lw * lh));
    const field = scales(FIRST[piece], PLAN.p0, PLAN.p0 + PLAN.len, piece === 'short' ? plain : 1e3, piece === 'short' ? 77 : 41);
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) { field(PLAN.p0 + i * low / kx, (j * low - rows / 2) / ky, out); const k = j * lw + i; F[0][k] = out[0]; F[1][k] = out[1]; F[2][k] = Math.abs(out[2]); }
    for (let y = 0; y < rows; y++) {
      const v = y / low, j0 = Math.floor(v), t = v - j0, a0 = j0 * lw, b0 = a0 + lw;
      for (let x = 0; x < W; x++) {
        const u = x / low, i0 = u | 0, s = u - i0, at = (f) => (f[a0 + i0] * (1 - s) + f[a0 + i0 + 1] * s) * (1 - t) + (f[b0 + i0] * (1 - s) + f[b0 + i0 + 1] * s) * t;
        const c = at(F[0]), d = at(F[2]);
        if (c > 6 && d > 4) continue;
        const wide = at(F[1]) * 0.5, k = (row + y) * W + x, q = ((y * step) & (N - 1)) * N + ((x * step) & (N - 1)), ragged = 0.12 * f2[q] + 0.05 * f3[q];
        // a crossways crease: the scales roll over into a sunk band of folded skin, edged with a pale line
        const cr = c + ragged, inside = smooth((wide - cr) / 0.35), roll = Math.exp(-Math.max(0, cr - wide) / 0.42), fold = Math.max(0, 1 - Math.abs(f1[q] + 0.3 * f2[q]) / 0.3), lip = Math.exp(-(((cr - wide) / 0.1) ** 2));
        // a split: a V cut with a pale edge on it
        const cut = Math.exp(-((d / 0.13) ** 2)), soft = Math.exp(-d / 0.4), vein = Math.exp(-(((d - 0.06) / 0.085) ** 2));
        const far = Math.max(0, cr - wide), cushion = Math.exp(-far / 1.6) * smooth((6 - c) / 3), side = Math.exp(-d / 1.2) * smooth((4 - d) / 2);      // every scale is a cushion: it falls away over its last 2 to 3 mm, and that is what breaks up its shine
        down[k] = 0.5 * cushion + 0.13 * roll + 0.07 * inside * (fold - 0.4) + 0.15 * side * (1 - inside) + 0.06 * soft + 0.07 * cut;
        pale[k] = clamp(Math.max(inside * (0.56 + 0.3 * fold) + 0.5 * lip * smooth(f1[q] + 0.9), (0.95 * vein) * (0.8 + 0.2 * f1[q])), 0, 1);
        shade[k] = clamp(0.2 * inside * (1 - fold) + 0.3 * Math.exp(-(((cr - wide * 0.55) / 0.07) ** 2)) * smooth(0.4 + f1[q]) + 0.1 * roll + 0.3 * cushion * (1 - inside) + 0.16 * side * (1 - inside) + 0.4 * Math.exp(-(((d + 0.01) / 0.05) ** 2)) * smooth(0.3 + f2[q]), 0, 0.8);
      }
    }
  }
  /** A soft spot of half widths ru along `turn` and rv across it. The deepest wins, or with `sum` they add up. */
  const spot = (map, piece, p, x, ru, rv, turn, deep, sum) => {
    const cx = (p - PLAN.p0) * kx, cy = (piece === 'short' ? 0.75 : 0.25) * H + x * ky, reach = Math.max(ru, rv), c = Math.cos(turn), s = Math.sin(turn);
    for (let j = Math.max(0, Math.ceil(cy - reach * ky)); j <= Math.min(H - 1, cy + reach * ky); j++) for (let i = Math.max(0, Math.ceil(cx - reach * kx)); i <= Math.min(W - 1, cx + reach * kx); i++) {
      const a = (i - cx) / kx, b = (j - cy) / ky, u = (a * c + b * s) / ru, v = (b * c - a * s) / rv, d = 1 - u * u - v * v;
      if (d > 0) { const k = j * W + i, z = deep * d * d * d; map[k] = sum ? map[k] + z : Math.max(map[k], z); }
    }
  };
  const sunk = new Float32Array(W * H);
  for (const [piece, s, x] of furrows) { spot(sunk, piece, s, x, 1.5, 1.5, 0, 0.17); spot(shade, piece, s, x, 0.72, 0.72, 0, 0.34); }        // the thread lies in a groove
  for (const [piece, s, x, way] of holes) { spot(sunk, piece, s, x, 0.85, 1.9, way, 0.13, true); spot(shade, piece, s, x, 0.5, 0.34, way, 0.8); }
  for (let i = 0; i < down.length; i++) down[i] += sunk[i];
  const plan = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, e = k * 4, a = (down[i < W - 1 ? k + 1 : k] - down[i ? k - 1 : k]) / 2 * kx, b = (down[j < H - 1 ? k + W : k] - down[j ? k - W : k]) / 2 * ky;
    plan[e] = 255 * (1 - Math.min(0.94, shade[k])); plan[e + 1] = clamp(127.5 + 100 * a, 0, 255); plan[e + 2] = clamp(127.5 + 100 * b, 0, 255); plan[e + 3] = 255 * pale[k];
  }
  // the lining: smooth calf with pores and a soft net of wrinkles; and the cross pressed into it
  const pore = noise(r, N, N, 130, 120), net = noise(r, N, N, 58, 52), net2 = noise(r, N, N, 30, 26), lh2 = new Float32Array(N * N), lt = new Float32Array(N * N);
  for (let i = 0; i < lh2.length; i++) { const v = Math.max(0, 1 - Math.abs(net[i] + 0.4 * net2[i]) / 0.3); lh2[i] = -0.012 * v + 0.004 * pore[i]; lt[i] = 0.3 * cloud[i] - 0.3 * v - 0.5 * Math.max(0, pore[i] - 0.7); }
  const calf = slopes(N, TILE, lh2, lt, r), S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }), z = S / (2 * STAMP.half); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.filter = 'blur(5px)'; g.setTransform(z, 0, 0, z, S / 2, S / 2);
  g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 0.34; g.lineJoin = 'round'; g.beginPath(); crossOutline(STAMP.r).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 0.9; g.stroke();
  g.lineWidth = 0.26; for (const [a, b] of crossRidges(STAMP.r)) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  const px = g.getImageData(0, 0, S, S).data, h = Float32Array.from({ length: S * S }, (_, i) => -0.2 * px[4 * i] / 255), stamp = slopes(S, 2 * STAMP.half, h, new Float32Array(S * S), () => 0.5);
  // the thread: two strands laid round each other
  const strand = new Float32Array(64 * 64), lay = new Float32Array(64 * 64); for (let i = 0; i < strand.length; i++) { const v = Math.abs(Math.sin(Math.PI * ((i % 64) + Math.floor(i / 64)) / 64)); strand[i] = 0.09 * v; lay[i] = -1.0 + 1.15 * v ** 0.6; }
  return [tile, { data: plan, width: W, height: H }, calf, stamp, slopes(64, 0.7, strand, lay, r)];
}

// ------------------------------------------------------------------------------------------------------------------ the strap
export async function buildStrap({ M, F, S, renderer, report }) {
  const o = S.o, group = new THREE.Group(), own = []; group.name = 'strap';
  const lists = {}, into = (name) => (lists[name] ||= []);

  // ---- the two pieces: line, faces, outline
  const wraps = { bar: { y: o.wrapY, up: o.wrapUp, down: o.wrapDown }, buckle: { y: NOSE, up: o.foldR, down: o.foldR } };
  for (const w of Object.values(wraps)) w.len = halfRound(w);
  const lines = { short: S.shortLine, long: S.longLine }, had = new Map();
  const line = (piece, s) => { const key = piece + s; let q = had.get(key); if (!q) had.set(key, q = lines[piece](s)); return q; };
  const at = (piece, s, x, off, out) => { const q = line(piece, s); out[0] = x; out[1] = q.P[0] + q.N[0] * off; out[2] = q.P[1] + q.N[1] * off; };
  const nearP = (piece, s) => (piece === 'short' ? smooth((s - S.uP + 4.5) / 4.5) : 0);
  const top = (piece, s) => { const t = S.faces(s).top; return t + (o.wrapUp - t) * (1 - smooth(s / 3.1)) + (o.foldR - t) * nearP(piece, s); };
  const turned = (piece, s) => s <= TURN || (piece === 'short' && s >= S.uP - TURN2);
  const under = (piece, s) => { const u = S.faces(s).under + STEP / 2; return turned(piece, s) ? u + (o.wrapDown - u) * (1 - smooth(s / 2)) * (s <= TURN ? 1 : 0) + (o.foldR - u) * nearP(piece, s) : u - STEP; };
  /** The padding: how far the outside lies below its middle at x, of half width h; and how steeply it falls there. */
  const pad = (piece, s) => mix(PAD[0], PAD[1], smooth((s - 6) / 40)) * (1 - 0.6 * nearP(piece, s)) * smooth((s + 1.2) / 3);
  const fall = (piece, s, x, h) => pad(piece, s) * Math.min(1, Math.abs(x) / h) ** 4, slope = (piece, s, x, h) => pad(piece, s) * 4 * Math.sign(x) * Math.min(1, Math.abs(x) / h) ** 3 / h;
  const slot0 = S.uP - o.slotBack, slotAt = (s) => { const d = s - slot0; return d <= 0 ? 0 : d >= o.slot ? o.slot : Math.sqrt(o.slot ** 2 - (o.slot - d) ** 2); };
  const CELL = 1.6, tip0 = o.long - o.tip;
  const stations = {
    short: [...range(0, TURN, 7), TURN + 0.01, ...range(TURN + 0.6, S.uP - TURN2 - 1, 50), S.uP - TURN2 - 0.01, ...range(S.uP - TURN2, slot0 - 0.2, 8), ...range(0, 1, 14).map((t) => slot0 + o.slotBack * t * t)],
    long: (() => {
      const s = [...range(0, TURN, 7), TURN + 0.01, ...range(TURN + 0.6, S.holeS[0] - CELL, 48)];
      S.holeS.forEach((h, i) => { s.push(...range(h - CELL, h + CELL, SIDE).slice(i ? 0 : 1)); const n = S.holeS[i + 1]; if (n) s.push(...range(h + CELL, n - CELL, 4).slice(1, -1)); });
      const last = s[s.length - 1]; if (last < tip0 - 1) s.push(...range(last, tip0, Math.ceil(tip0 - last)).slice(1));
      const from = s[s.length - 1]; return [...s, ...range(0, 1, 36).slice(1).map((t) => from + (o.long - from) * (1 - (1 - t) ** 2.2))];
    })(),
  };
  const halfAt = { short: (s) => S.width(s) / 2, long: (s) => { const t = (s - tip0) / o.tip; return t <= 0 ? S.width(s) / 2 : t >= 1 ? 0 : S.width(s) / 2 * (1 - t * t) ** TIP; } };
  const full = (s) => S.width(s) / 2;
  /** Unit normal of a face at s, worked out from the curve, so that strips and hole squares meet without a crease. */
  const normals = new Map();
  const normalAt = (piece, s, off, side) => {
    const key = `${piece}${side}${s.toFixed(4)}`; let v = normals.get(key); if (v) return v;
    const a = [0, 0, 0], b = [0, 0, 0], lim = piece === 'short' ? S.uP : o.long, over = (q) => side < 0 && turned(piece, q) !== turned(piece, s), s0 = over(s - 0.12) ? s : Math.max(0, s - 0.12), s1 = over(s + 0.12) ? s : Math.min(lim, s + 0.12); at(piece, s0, 0, side * off(s0), a); at(piece, s1, 0, side * off(s1), b);
    const l = Math.hypot(b[1] - a[1], b[2] - a[2]), N = line(piece, s).N; v = [0, (b[2] - a[2]) / l, (a[1] - b[1]) / l]; if ((v[1] * N[0] + v[2] * N[1]) * side < 0) v = v.map((c) => -c);
    normals.set(key, v); return v;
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
  const inset = (q, d) => [q.s - q.ns * d, Math.max(0.004, q.h - q.nx * d)];

  // ---- the maps' coordinates: uv in mm along p and across, uv1 on the plan (or on the lining's stamp)
  const wide = widest(renderer), PLAN = { w: wide, h: wide * 3 / 8, p0: -(wraps.bar.len + TURN + 0.6), half: o.width / 2 + 0.6 }; PLAN.len = o.long + 1 - PLAN.p0;
  const PLAIN = S.uP + wraps.buckle.len + TURN2 + 1;                       // the loops' hide is taken from the short piece's row past this
  const mm = (p, x, t) => { t[0] = p; t[1] = x; };
  const second = (g, fn) => { const uv = g.attributes.uv, b = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { const [u, v] = fn(uv.getX(i), uv.getY(i)); b[2 * i] = u; b[2 * i + 1] = v; uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE); } g.setAttribute('uv1', new THREE.BufferAttribute(b, 2)); return g; };
  const onPlan = (piece) => (p, x) => [(p - PLAN.p0) / PLAN.len, (piece === 'short' ? 0.75 : 0.25) + x / (4 * PLAN.half)];
  const onStamp = (piece) => (p, x) => (piece === 'long' ? [0.5 - x / (2 * STAMP.half), 0.5 + (p - STAMP.at) / (2 * STAMP.half)] : [2, 2]);

  // ---- the pieces
  const C9 = range(0, 1, 9).map((t) => 1 - (1 - t) ** 1.35);             // closer together towards the edge, where the padding falls away
  for (const piece of ['short', 'long']) {
    const leather = into(`strap-${piece}`), lining = into(`strap-${piece}, lining`), edge = into(`strap-${piece}, edge`), raw = into(`strap-${piece}, holes`);
    const hideOf = (g) => { leather.push(second(g, onPlan(piece))); }, calfOf = (g) => { lining.push(second(g, onStamp(piece))); };
    const O = outline(piece), skinRow = O.map((q) => inset(q, RT)), backRow = O.map((q) => inset(q, RB)), last = O.length - 1;
    const middle = (h) => Math.min(CELL, 0.3 * h), T = (s) => top(piece, s), U = (s) => under(piece, s), out3 = (side, s, x) => side * ((side > 0 ? T(s) - fall(piece, s, x, full(s)) : U(s)));
    const panel = (put, rows, i0, i1, cols, x, off, side, uvp) => { if (i1 <= i0) return;
      const g = sheet(i1 - i0 + 1, cols, (i, j, out) => { const s = rows[i0 + i][0], X = x(rows[i0 + i], j); at(piece, s, X, out3(side, s, X), out); },
        (i, j, t) => mm(uvp(rows[i0 + i][0]), x(rows[i0 + i], j), t), facing(piece, rows[(i0 + i1) >> 1][0], side));
      for (let i = i0; i <= i1; i++) for (let j = 0; j < cols; j++) g.attributes.normal.setXYZ((i - i0) * cols + j, ...crowned(piece, rows[i][0], x(rows[i], j), side, normalAt(piece, rows[i][0], off, side)));
      put(g); };
    const iTurn = stations[piece].findIndex((s) => s > TURN) - 1, iBack = piece === 'short' ? stations.short.findIndex((s) => s >= S.uP - TURN2) : last + 1;
    const inside = (s) => (s <= TURN ? -wraps.bar.len - s : S.uP + wraps.buckle.len + (S.uP - s));      // p on the turned-in hide
    for (const side of [1, -1]) {
      const from = piece === 'short' ? (r) => slotAt(r[0]) : (r) => middle(r[1]), x = (r, j) => side * mix(from(r), r[1], C9[j]);
      panel(hideOf, skinRow, 0, last, 10, x, T, 1, (s) => s);
      panel(hideOf, backRow, 0, iTurn, 10, x, U, -1, inside);
      panel(calfOf, backRow, iTurn + 1, iBack - 1, 10, x, U, -1, (s) => s);
      if (piece === 'short') panel(hideOf, backRow, iBack, last, 10, x, U, -1, inside);
      // the painted edge: a rounded corner, the wall, a smaller corner
      const A = range(0, 90, 6).map((a) => [Math.cos(a * DEG), Math.sin(a * DEG)]), prof = [...A.map(([c, n]) => [RT * (1 - n), 1, RT * (1 - c)]), ...A.slice().reverse().map(([c, n]) => [RB * (1 - n), -1, RB * (1 - c)])];
      edge.push(sheet(O.length, prof.length, (i, j, out) => { const [d, k, drop] = prof[j], [s, h] = inset(O[i], d); at(piece, s, side * h, k > 0 ? T(s) - fall(piece, s, inset(O[i], RT)[1], full(s)) - drop : drop - U(O[i].s), out); }, null, [side, 0, 0]));
      if (piece === 'short') { const s = range(0, 1, 16).map((t) => slot0 + o.slotBack * t * t); raw.push(sheet(s.length, 2, (i, j, out) => at(piece, s[i], side * slotAt(s[i]), j ? T(s[i]) : -U(s[i]), out), null, [-side, 0, 0])); }
    }
    if (piece === 'long') {        // the middle strip, whole between the holes and cut round each of them
      const strip = (r, j) => middle(r[1]) * (j / 4 - 1), R = o.holeR, holeAt = (rows, h) => rows.findIndex((r) => Math.abs(r[0] - (h - CELL)) < 1e-6);
      for (const [put, rows, off, side, begin] of [[hideOf, skinRow, T, 1, 0], [calfOf, backRow, U, -1, iTurn + 1]]) {
        let i0 = begin;
        for (const h of S.holeS) {
          const i = holeAt(rows, h); panel(put, rows, i0, i, 9, strip, off, side, (s) => s); i0 = i + SIDE;
          const steps = [[1, 0], [0.55, 0], [0, 0, 0.32], [0, -0.03, 0.18], [0, -0.09, 0.06], [0, -0.18, 0]];      // [towards the square's rim, height] or [0, height, distance from the lip]
          const spot = (a, [f, , ring = 0]) => { const q = a % (4 * SIDE), e = Math.floor(q / SIDE), t = (q % SIDE) / SIDE * 2 - 1, [u, v] = [[1, t], [-t, 1], [-1, -t], [t, -1]][e], c = CELL * f + (R + ring) * (1 - f) / Math.hypot(u, v); return [h + u * c, v * c]; };
          const g = sheet(4 * SIDE + 1, steps.length, (a, j, out) => { const [s, y] = spot(a, steps[j]); at(piece, s, y, side * (off(s) + steps[j][1]), out); }, (a, j, uv) => mm(...spot(a, steps[j]), uv), facing(piece, h, side));
          for (let a = 0; a <= 4 * SIDE; a++) for (let j = 0; j < 3; j++) g.attributes.normal.setXYZ(a * steps.length + j, ...normalAt(piece, spot(a, steps[j])[0], off, side));
          put(g);
        }
        panel(put, rows, i0, last, 9, strip, off, side, (s) => s);
      }
      panel(hideOf, backRow, 0, iTurn, 9, strip, U, -1, inside);
      for (const h of S.holeS) raw.push(gridGeo(41, 2, (a, j, out) => { const b = TAU * a / 40, s = h + R * Math.cos(b); at(piece, s, R * Math.sin(b), j ? T(s) - 0.17 : 0.17 - U(s), out); }));
    }
    // round the spring bar, and the short piece round the buckle's bar: half an ellipse with its true normals
    for (const w of [{ s: 0, dir: -1, x0: 0, ...wraps.bar }, ...(piece === 'short' ? [{ s: S.uP, dir: 1, x0: o.slot, ...wraps.buckle }] : [])]) {
      const q = line(piece, w.s), h = halfAt[piece](w.s), A = range(0, Math.PI, 20), n = A.map((a) => { const c = Math.cos(a), v = [c / (c > 0 ? w.up : w.down), Math.sin(a) / w.y], l = Math.hypot(...v); return v.map((k) => k / l); });
      const dirAt = (i) => [0, q.N[0] * n[i][0] + q.T[0] * w.dir * n[i][1], q.N[1] * n[i][0] + q.T[1] * w.dir * n[i][1]], sag = (i, x) => (Math.cos(A[i]) > 0 ? Math.cos(A[i]) * fall(piece, w.s, x, full(w.s)) : 0);
      const put = (i, e, k, x, out, less = 0) => { const c = Math.cos(A[i]), up = (c * (c > 0 ? w.up : w.down) - less - n[i][0] * e) * k, y = (Math.sin(A[i]) * w.y - n[i][1] * e) * k * w.dir; out[0] = x; out[1] = q.P[0] + q.N[0] * up + q.T[0] * y; out[2] = q.P[1] + q.N[1] * up + q.T[1] * y; };
      const outward = [0, q.T[0] * w.dir, q.T[1] * w.dir], inner = (i) => h - mix(RT, RB, i / 20);
      for (const side of [1, -1]) {
        const x = (i, j) => side * mix(w.x0, inner(i), C9[j]), g = sheet(A.length, 10, (i, j, out) => put(i, 0, 1, x(i, j), out, sag(i, x(i, j))), (i, j, t) => mm(w.s + w.dir * w.len * i / 20, x(i, j), t), outward);
        for (let i = 0; i < A.length; i++) for (let j = 0; j < 10; j++) { const k = slope(piece, w.s, x(i, j), full(w.s)) * Math.max(0, Math.cos(A[i])), l = Math.hypot(1, k), d = dirAt(i); g.attributes.normal.setXYZ(i * 10 + j, k / l, d[1] / l, d[2] / l); }
        hideOf(g);
        const cp = [...range(0, 90, 6).map((a) => [1 - Math.sin(a * DEG), 1 - Math.cos(a * DEG), 1]), [0, 1.5, 1], [0, 1.5, 0.02]];
        edge.push(sheet(A.length, cp.length, (i, j, out) => { const r = h - inner(i), [d, e, k] = cp[j]; put(i, r * e, k, side * (h - r * d), out, sag(i, inner(i)) * (k < 1 ? 0 : 1)); }, null, [side, 0, 0]));
        if (w.x0) raw.push(sheet(A.length, 2, (i, j, out) => put(i, 0, j ? 1 : 0.02, side * w.x0, out), null, [-side, 0, 0]));
      }
    }
    // the cut end of the turned-in hide, standing on the lining
    for (const [s, k, on] of [[TURN, 1, true], [S.uP - TURN2, -1, piece === 'short']]) if (on) {
      const h = halfAt[piece](s) - RB, q = line(piece, s);
      edge.push(sheet(9, 2, (i, j, out) => at(piece, s, h * (i / 4 - 1), -U(s) + j * (STEP + 0.03), out), null, [0, q.T[0] * k, q.T[1] * k]));
    }
  }

  // ---- the stitches, on both faces, each slanting across the row from hole to hole
  const holes = [], furrows = [];
  const sew = (piece, path, pitch) => {
    const thread = into(`strap-${piece}, thread`), acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = acc[acc.length - 1], n = piece === 'long' ? 2 * Math.round(total / pitch / 2) : Math.round(total / pitch);
    const point = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); return path[i - 1].map((v, k) => mix(v, path[i][k], t)); };
    const one = (a, b, face) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], NI = face > 0 ? 15 : 11, NJ = face > 0 ? 11 : 8, lean = face > 0 ? 0.17 : 0.3;
      thread.push(sheet(NI, NJ, (i, j, out) => {
        const t = 0.5 - 0.5 * Math.cos(Math.PI * i / (NI - 1)), b0 = TAU * ((j - (NJ >> 1)) / (NJ - 1) + 0.25), r = THREAD * (0.8 + 0.2 * Math.sin(Math.PI * t)) * Math.sin(Math.PI * (0.04 + 0.92 * t)) ** 0.12;
        const y = lean * (1 - 2 * t) + r * Math.cos(b0), g = -0.01 + 1.02 * t, s = a[0] + d[0] * l * g + e[0] * y, x = a[1] + d[1] * l * g + e[1] * y, z = -0.5 + 0.38 * Math.sin(Math.PI * t) ** 0.3 + r * 0.85 * Math.sin(b0);
        at(piece, s, x, face * ((face > 0 ? top(piece, s) - fall(piece, s, x, full(s)) : under(piece, s)) + z), out);
      }, (i, j, t) => { t[0] = l * 0.36 * (1 - Math.cos(Math.PI * i / (NI - 1))); t[1] = 3 * j / (NJ - 1); }, facing(piece, a[0], face)));
    };
    for (let k = 0; k <= n; k++) { const a = point(total * k / n), b = point(Math.min(total, total * k / n + 0.1)), c = point(Math.max(0, total * k / n - 0.1)); holes.push([piece, ...a, Math.atan2(b[1] - c[1], b[0] - c[0]) + 0.5]); }
    for (let k = 0; k < n; k++) for (const face of [1, -1]) one(point(total * k / n), point(total * (k + 1) / n), face);
    for (const d of range(0, total, Math.ceil(total / 0.2))) furrows.push([piece, ...point(d)]);
  };
  for (const side of [1, -1]) sew('short', range(o.stitchAt, S.uP - ROW_END, 60).map((s) => [s, side * (halfAt.short(s) - o.stitchIn)]), o.stitch);
  { const s = S.uP - o.crossAt, h = halfAt.short(s) - 1.9; sew('short', range(-h, h, 12).map((x) => [s, x]), 2.4); }
  const row = outline('long').map((q) => inset(q, o.stitchIn)).filter((q) => q[0] > o.stitchAt && q[0] < o.long - APEX - 0.7);
  row.unshift([o.stitchAt, halfAt.long(o.stitchAt) - o.stitchIn]); row.push([o.long - APEX, 0]);
  sew('long', [...row, ...row.slice(0, -1).reverse().map(([s, x]) => [s, -x])], o.stitch);

  // ---- the loops: the first is sewn into the short piece, the second slides on it
  o.loops.forEach((back, nth) => {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, hx = halfAt.short(u) + 0.45, R = 1.1, w = o.loopW / 2, bev = 0.22, fixed = nth === 0;
    const low = fixed ? -0.1 : -under('short', u) - 0.06, thin = fixed ? 0.7 : 0.85, hi = S.lift(s) + top('long', s) + 0.08, path = [];        // once round the inside from the middle of the underside, with its outward normal
    const put = (x, y, nx, ny) => path.push([x, y, nx, ny]), corner = (cx, cy, a0) => { for (const a of range(a0, a0 + 90, 12)) put(cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)); };
    const flat = hx - R, ARCH = 0.35, arch = (x) => ARCH * (1 - (x / flat) ** 2) ** 2, tilt = (x) => 4 * ARCH * (x / flat) * (1 - (x / flat) ** 2) / flat;
    for (const x of range(0, flat, 5).slice(0, -1)) put(x, low, 0, -1);
    corner(flat, low + R, 270); corner(flat, hi - R, 0); for (const x of range(flat, -flat, 14).slice(1, -1)) { const l = Math.hypot(1, tilt(x)); put(x, hi + arch(x), tilt(x) / l, 1 / l); }
    corner(-flat, hi - R, 90); corner(-flat, low + R, 180); for (const x of range(-flat, 0, 5).slice(1)) put(x, low, 0, -1);
    const run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])); });
    const pos = (i, a, t, out) => { const p = path[i], d = t * mix(1, thin / o.loopT, Math.max(0, -p[3])), y = p[1] + p[3] * d; out[0] = p[0] + p[2] * d; out[1] = q.P[0] + q.N[0] * y + q.T[0] * a; out[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const up = [0, q.N[0], q.N[1]], n = path.length, whole = run[n - 1], plan = onPlan('short');
    into('strap-loops').push(second(sheet(n, 9, (i, j, out) => pos(i, (w - bev) * (j / 4 - 1), o.loopT, out), (i, j, t) => mm((w - bev) * (j / 4 - 1), whole / 2 - run[i], t), up), (a, r) => plan(PLAIN + 3 + nth * 5 + a, clamp(r, -10.6, 10.6))));
    into('strap-loops, edge').push(sheet(n, 2, (i, j, out) => pos(i, (w - 0.12) * (2 * j - 1), 0, out), null, up.map((v) => -v)));
    const e = [...range(0, 90, 5).map((a) => [w - bev * (1 - Math.sin(a * DEG)), o.loopT - bev * (1 - Math.cos(a * DEG))]), [w, 0.12], [w - 0.12, 0]];
    for (const k of [1, -1]) into('strap-loops, edge').push(sheet(n, e.length, (i, j, out) => pos(i, k * e[j][0], e[j][1], out), null, [0, q.T[0] * k, q.T[1] * k]));
  });

  // ---- the materials
  const began = performance.now(), [tilePic, planPic, calfPic, stampPic, threadPic] = await kept('patek-6119', 'strap', [S.uP, o.long, o.width, PLAN.len, PLAN.w], () => drawAll(PLAN, holes, furrows, PLAIN - 2));
  const tex = (p, wrap = true) => { const t = new THREE.DataTexture(p.data, p.width, p.height); t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; t.needsUpdate = true; own.push(t); return t; };
  const tile = tex(tilePic), plan = tex(planPic, false), calf = tex(calfPic), stamp = tex(stampPic, false), twist = tex(threadPic), black = F.metal === 'white';
  report.strap = { paintMs: Math.round(performance.now() - began) };
  const crease = new THREE.Color(F.L.crease), warm = new THREE.Color(F.L.leatherLight);
  /** A leather whose slopes and tones come from the pictures: fine is the tile, big the plan or the stamp. */
  const skin = (name, m, uniforms, body, { studio, box }) => {
    m.userData.sparkle = undefined;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms); fade(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1; varying vec2 vFine, vBig;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFine = uv; vBig = uv1;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vFine, vBig; ${Object.keys(uniforms).map((k) => `uniform ${uniforms[k].value.isTexture ? 'sampler2D' : 'vec3'} ${k};`).join(' ')}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 press = vec2( 0.0 ); float keep = 1.0, rough = 0.0;\n${body}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + rough, 0.05, 1.0 );')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 dp1 = dFdx( vViewPosition ), dp2 = dFdy( vViewPosition ); vec2 d1 = dFdx( vFine ), d2 = dFdy( vFine );      // the hide's own axes on the skin of the strap
            vec3 q1 = cross( dp2, normal ), q2 = cross( normal, dp1 ), along = q1 * d1.x + q2 * d2.x, across = q1 * d1.y + q2 * d2.y; float turn = dot( dp1, q1 ) < 0.0 ? -1.0 : 1.0;
            along *= turn; across *= turn; normal = normalize( normal + normalize( along + 1e-9 ) * press.x + normalize( across + 1e-9 ) * press.y ); }`)
        .replace('#include <opaque_fragment>', `outgoingLight *= mix( 1.0, keep, 0.8 );\n${scattered('keep', studio, box)}`);
    };
    m.customProgramCacheKey = () => `6119 ${name} 2`;
    own.push(fading(m)); return m;
  };
  const gloss = black ? { color: F.L.leather, roughness: 0.42, specularIntensity: 0.9, clearcoat: 0.85, clearcoatRoughness: 0.14 } : { color: F.L.leather, roughness: 0.42, specularIntensity: 0.9, clearcoat: 0.85, clearcoatRoughness: 0.14 };
  const hide = skin('alligator', new THREE.MeshPhysicalMaterial({ metalness: 0, ...gloss }), { uTile: { value: tile }, uPlan: { value: plan }, uCrease: { value: crease }, uWarm: { value: warm } }, `
    vec4 fine = texture2D( uTile, vFine ), big = texture2D( uPlan, vBig );
    press = ( fine.rg - 0.5 ) * 2.0 + ( big.gb - 0.498 ) * 2.55; keep = big.r;
    float dye = fine.a - 0.5; diffuseColor.rgb = mix( diffuseColor.rgb, uWarm, clamp( 0.24 + 0.6 * dye, 0.0, 1.0 ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, uCrease, big.a ) * big.r; rough = 0.25 * big.a + 0.3 * ( 1.0 - big.r );`, { studio: 0.2, box: 0.26 });
  const inRoom = (name, m, studio, box) => { m.onBeforeCompile = (p) => { fade(p); p.fragmentShader = p.fragmentShader.replace('#include <opaque_fragment>', scattered('1.0', studio, box)); }; m.customProgramCacheKey = () => `6119 ${name} 2`; own.push(fading(m)); return m; };
  const lined = skin('calf', new THREE.MeshPhysicalMaterial({ color: F.L.lining, metalness: 0, roughness: 0.66, specularIntensity: 0.5 }), { uTile: { value: calf }, uStamp: { value: stamp } }, `
    vec4 fine = texture2D( uTile, vFine ), mark = texture2D( uStamp, vBig ); vec2 in01 = step( vec2( 0.0 ), vBig ) * step( vBig, vec2( 1.0 ) ); float on = in01.x * in01.y;
    press = ( fine.rg - 0.5 ) * 2.0 + vec2( mark.g - 0.5, 0.5 - mark.r ) * 2.0 * on;
    diffuseColor.rgb *= 1.0 + 0.5 * ( fine.a - 0.5 ) - 0.35 * on * length( mark.rg - 0.5 );`, { studio: 0.14, box: 0.16 });
  const edgeTone = new THREE.Color(F.L.leather).multiplyScalar(black ? 0.8 : 0.62);
  const mats = {
    lining: lined,
    edge: inRoom('edge', new THREE.MeshPhysicalMaterial({ color: edgeTone, metalness: 0, roughness: 0.5, specularIntensity: 0.7, clearcoat: 0.25, clearcoatRoughness: 0.35 }), 0.24, 0.3),
    holes: new THREE.MeshStandardMaterial({ color: black ? 0x0c0b0b : 0x2a140d, metalness: 0, roughness: 0.95, side: THREE.DoubleSide }),
    thread: skin('thread', new THREE.MeshPhysicalMaterial({ color: F.L.thread, metalness: 0, roughness: 0.62, specularIntensity: 0.5 }), { uTile: { value: twist } }, 'vec4 fine = texture2D( uTile, vFine ); press = ( fine.rg - 0.5 ) * 2.0; diffuseColor.rgb *= 0.5 + 0.62 * fine.a;', { studio: 0.26, box: 0.32 }),
  };
  own.push(mats.holes);
  let triangles = 0;
  for (const [name, list] of Object.entries(lists)) {
    for (const g of list) if (/thread/.test(name)) g.setAttribute('uv1', g.attributes.uv.clone());
    const mesh = new THREE.Mesh(merge(list), mats[name.split(', ')[1]] || hide); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); triangles += mesh.geometry.index.count / 3;
  }
  report.strap.triangles = triangles;
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}

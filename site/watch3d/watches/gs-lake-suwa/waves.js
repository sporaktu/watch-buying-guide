// The Lake Suwa dial's pressed surface: low, broken ripples lying across the dial, steeper on one side, with a fine
// sideways fibre all over, thicker in some patches than in others. Matched by eye and by its mean colours to Monochrome's square-on picture [E].
// Plain numbers only (no three.js, no canvas), so node can draw a proof of it.
import { COL } from './finish.js';

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Smooth random hills about 0 (range about -1 to 1), one cell a unit. */
function hills(seed) {
  const N = 256, gx = new Float32Array(N * N), gy = new Float32Array(N * N);
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < N * N; i++) { const a = rnd() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fade(fx), v = fade(fy);
    const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) * N, y1 = ((yi + 1) & 255) * N;
    const a = gx[y0 + x0] * fx + gy[y0 + x0] * fy, b = gx[y0 + x1] * (fx - 1) + gy[y0 + x1] * fy;
    const c = gx[y1 + x0] * fx + gy[y1 + x0] * (fy - 1), d = gx[y1 + x1] * (fx - 1) + gy[y1 + x1] * (fy - 1);
    return 1.5 * (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v);
  };
}

/**
 * Height of the surface on an n x n grid across a square `half` mm to each side, row 0 at the top (y = +half).
 * Returns { ripple, fibre } in mm.
 */
export function waves(n, half) {
  const A = hills(11), B = hills(23), C = hills(37), W = hills(5), F1 = hills(71), F2 = hills(83);
  const m = 512, coarse = new Float32Array((m + 1) * (m + 1)), step = 2 * half / m;
  const body = (x, y) => {
    // broad swells, broken along their length, then shorter ripples riding on them
    const wx = x + 0.7 * W(x / 5, y / 4 + 9), wy = y + 0.3 * W(x / 3.4 + 40, y / 2.6) + 0.1 * W(x / 1.1, y / 0.9 + 70);
    return 0.8 * A(wx / 2.6, wy / 1.15) + 0.4 * B(wx / 1.5 + 7, wy / 0.62 + 3) + 0.06 * C(wx / 0.8, wy / 0.36);
  };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) {
    const x = -half + i * step, y = half - j * step;
    // leaning: a crest is read from further down, which steepens its upper side as wind does to water
    const h0 = body(x, y), h = body(x, y - 0.2 * h0);
    coarse[j * (m + 1) + i] = h > 0 ? h * (1 + 0.3 * h) : h * 0.85;   // peaked crests, flatter troughs
  }
  const ripple = new Float32Array(n * n), fibre = new Float32Array(n * n), q = m / n, mm = 2 * half / n;
  for (let j = 0; j < n; j++) {
    const v = (j + 0.5) * q, vi = v | 0, vf = v - vi, y = half - (j + 0.5) * mm;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * q, ui = u | 0, uf = u - ui, k = vi * (m + 1) + ui, x = -half + (i + 0.5) * mm;
      const t = coarse[k] + (coarse[k + 1] - coarse[k]) * uf, b = coarse[k + m + 1] + (coarse[k + m + 2] - coarse[k + m + 1]) * uf;
      ripple[j * n + i] = 0.075 * (t + (b - t) * vf);
      fibre[j * n + i] = 0.6 * F1(x / 0.8, y / 0.047) + 0.6 * F2(x / 0.24 + 31, y / 0.034) + 0.3 * C(x / 2 + 60, y / 1.1 + 20);
    }
  }
  return { ripple, fibre };
}

const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** The dial's own colour (sRGB bytes, RGBA) and its normal map, both n x n and top row first. */
export function dialMaps(n, half, { depth = 1 } = {}) {
  const { ripple, fibre } = waves(n, half), mm = 2 * half / n;
  const color = new Uint8ClampedArray(n * n * 4), normal = new Uint8Array(n * n * 4);
  const deep = rgb(COL.dialDeep), base = rgb(COL.dial), fleck = rgb(COL.dialFleck);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, l = i ? k - 1 : k, r = i < n - 1 ? k + 1 : k, a = j ? k - n : k, b = j < n - 1 ? k + n : k;
    const sx = (ripple[r] - ripple[l]) / (2 * mm), sy = (ripple[a] - ripple[b]) / (2 * mm);          // slopes, y up
    const fx = (fibre[r] - fibre[l]) / (2 * mm) * 0.0018, fy = (fibre[a] - fibre[b]) / (2 * mm) * 0.0018;
    // painted in: the paint lies thicker in the troughs, near black there; on the sides that face up the fibre catches
    // the light as short level dashes of a much brighter blue
    let lit = 0.62 - 2.6 * sy + 2 * ripple[k];
    lit = lit < 0 ? 0 : lit > 1 ? 1 : lit * lit * (3 - 2 * lit);
    const f = fibre[k];
    let dash = (f - 0.03) / 0.55;
    dash = dash < 0 ? 0 : dash > 1 ? 1 : dash * dash * (3 - 2 * dash);
    const w = 0.12 + 0.88 * lit, body = 1 + 0.16 * f, d = dash * (0.04 + 0.96 * lit * lit), o = k * 4;
    for (let c = 0; c < 3; c++) { const v = (deep[c] + (base[c] - deep[c]) * w) * body; color[o + c] = v + (fleck[c] - v) * d; }
    color[o + 3] = 255;
    const nx = -(sx * depth + fx), ny = -(sy * depth + fy), s = 127 / Math.hypot(nx, ny, 1);
    normal[o] = 128 + nx * s; normal[o + 1] = 128 + ny * s; normal[o + 2] = 128 + s; normal[o + 3] = 255;
  }
  return { color, normal };
}

// The Ushio's pressed dial: the sea from above. Long low swells lie across the dial and waver; their crests lean and break
// into thin ledges, each a bright lip over a dark line; the skin between is crumpled like wet paper, under a fine weave.
// Matched by eye, and by its mean colors and contrast, to the maker's front picture laid flat (work/r-dial.png) and to
// Monochrome's macro [R]; the lie of each wave is this file's own [E].
// Plain numbers only (no three.js, no canvas), so node can draw a proof of it.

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

/** The surface on an n x n grid across a square `half` mm to each side, row 0 at the top (y = +half), in mm. */
export function sea(n, half) {
  const A = hills(19), B = hills(43), C = hills(61), W = hills(7), K1 = hills(97), K2 = hills(131);
  const m = 1024, step = 2 * half / m, coarse = new Float32Array((m + 1) * (m + 1));
  const body = (x, y) => {
    const wx = x + 0.9 * W(x / 5.5, y / 3.2 + 9), wy = y - 0.07 * x + 0.6 * W(x / 6.5 + 40, y / 3) + 0.17 * W(x / 1.4, y / 0.8 + 70);
    const swell = 0.8 * A(wx / 4.0, wy / 1.3), r = B(wx / 2.6 + 7, wy / 0.68 + 3), s = C(wx / 1.0, wy / 0.42);
    const rough = 0.6 + 0.8 * Math.max(0, 0.5 + W(x / 3.1 + 80, y / 1.9 + 20));       // some stretches are choppy, some slack
    return swell + rough * (0.4 * (0.42 - Math.abs(r)) + 0.2 * s);    // the folds of |r| are the ledges
  };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) {
    const x = -half + i * step, y = half - j * step, h0 = body(x, y);
    coarse[j * (m + 1) + i] = body(x, y - 0.24 * h0);                 // leaning: a crest is read from further down
  }
  const h = new Float32Array(n * n), q = m / n, mm = 2 * half / n;
  for (let j = 0; j < n; j++) {
    const v = (j + 0.5) * q, vi = v | 0, vf = v - vi, y = half - (j + 0.5) * mm;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * q, ui = u | 0, uf = u - ui, k = vi * (m + 1) + ui, x = -half + (i + 0.5) * mm;
      const t = coarse[k] + (coarse[k + 1] - coarse[k]) * uf, b = coarse[k + m + 1] + (coarse[k + m + 2] - coarse[k + m + 1]) * uf;
      h[j * n + i] = 0.11 * (t + (b - t) * vf) + 0.0095 * K1(x / 0.21, y / 0.14) + 0.0055 * K2(x / 0.085, y / 0.065);
    }
  }
  return h;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The paint: sRGB bytes, RGBA, top row first. paint: [middle, edge, crest, trough] (models.js); fadeR: where the edge color is reached. */
export function seaColor(h, n, half, paint, fadeR) {
  const [mid, edge, crest, trough] = paint.map(rgb), out = new Uint8ClampedArray(n * n * 4), mm = 2 * half / n;
  for (let j = 0; j < n; j++) {
    const y = half - (j + 0.5) * mm;
    for (let i = 0; i < n; i++) {
      const k = j * n + i, up = h[j ? k - n : k], dn = h[j < n - 1 ? k + n : k], sy = (up - dn) / (2 * mm), x = -half + (i + 0.5) * mm;
      const r = Math.min(1, Math.hypot(x, y) / fadeR), g = 0.95 * r ** 2.3;                   // deepest at the rim, as looking out over deep water
      // the lacquer pools in the lee of each ledge and lies thin on the lip that faces up, which shines through brighter
      let l = -4.2 * sy + 6 * h[k];
      l = l / (1 + 0.42 * Math.abs(l));
      const to = l > 0 ? crest : trough, a = Math.min(1.9, Math.abs(l) * (l > 0 ? 1.15 : 0.95)), o = k * 4;
      for (let c = 0; c < 3; c++) { const v = Math.max(0, mid[c] + (to[c] - mid[c]) * a); out[o + c] = v * (1 - g) + edge[c] * Math.pow(v / mid[c], 0.8) * g; }
      out[o + 3] = 255;
    }
  }
  return out;
}

/** Its normal map, RGBA bytes, top row first. */
export function seaNormal(h, n, half) {
  const out = new Uint8Array(n * n * 4), mm = 2 * half / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, nx = -(h[i < n - 1 ? k + 1 : k] - h[i ? k - 1 : k]) / (2 * mm), ny = -(h[j ? k - n : k] - h[j < n - 1 ? k + n : k]) / (2 * mm), s = 127 / Math.hypot(nx, ny, 1), o = k * 4;
    out[o] = 128 + nx * s; out[o + 1] = 128 + ny * s; out[o + 2] = 128 + s; out[o + 3] = 255;
  }
  return out;
}

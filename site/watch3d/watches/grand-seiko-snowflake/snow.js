// The snow of the dial, as heights in mm. Pure maths (no three.js, no canvas), so it can be looked at in node.
// Four scales lie on each other, as on the maker's front and three-quarter pictures (research file, "The snow"):
//   drifts   soft swells, and across them low scalloped ledges 1.5 to 2 mm apart, as wind packs snow
//   fibres   fine upright ridges, 12 to 6, about 0.19 mm apart and 1 to 2 mm long, like washi paper; some stand out as lines
//   crinkles a few short lips that rise to the right
//   grain    the pearly tooth of the silver plating
// The real dial is stamped, so every one has the same pattern. This one is made by rule in the same scales; it is not a
// copy of it. Everything is drawn from one seed, so it is the same on every load.

const G = new Float32Array(512), H = new Uint16Array(1024);
{
  let s = 20260211;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 256; i++) { const a = rnd() * Math.PI * 2; G[i * 2] = Math.cos(a); G[i * 2 + 1] = Math.sin(a); }
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 1024; i++) H[i] = p[i & 255];
}
/** Gradient noise, about -0.7 to 0.7, one lump a unit. */
function noise(x, y) {
  const xf = Math.floor(x), yf = Math.floor(y), fx = x - xf, fy = y - yf, X = xf & 255, Y = yf & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = H[X + H[Y]] * 2, b = H[X + 1 + H[Y]] * 2, c = H[X + H[Y + 1]] * 2, d = H[X + 1 + H[Y + 1]] * 2;
  const p = G[a] * fx + G[a + 1] * fy, q = G[b] * (fx - 1) + G[b + 1] * fy;
  const r = G[c] * fx + G[c + 1] * (fy - 1), t = G[d] * (fx - 1) + G[d + 1] * (fy - 1);
  return p + (q - p) * u + (r + (t - r) * u - p - (q - p) * u) * v;
}
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const SNOW = {
  pillow: 0.016,       // [E] soft swells, 2 to 4 mm across
  ledge: 0.0110,       // [E] height of a ledge
  ledges: 0.56,        // [R] ledges to a millimetre, from 12 to 6
  line: 0.0032,        // [E] depth of the lines that stand out
  crinkle: 0.0065,     // [E] height of a crinkle's lip
  fibre: 0.0031,       // [E]
  spacing: 0.185,      // [R] mm from fibre to fibre, on the maker's three-quarter picture
  grain: 0.0024,       // [E]
};

/** Heights on an N by N grid over [-half, half] mm, row 0 at the bottom (6 o'clock). */
export function snowHeights(N, half, o = SNOW) {
  const h = new Float32Array(N * N), d = 2 * half / N, F = 7, TAU = Math.PI * 2;
  // The slow fields are worked out on a coarse grid and read back between its points.
  const M = Math.ceil(N / 8) + 2, D = d * 8, slow = Array.from({ length: F }, () => new Float32Array(M * M));
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = -half + (i + 0.5) * D, y = -half + (j + 0.5) * D, k = j * M + i;
    const wx = noise(x * 0.31 + 7, y * 0.31), wy = noise(x * 0.31, y * 0.31 + 31);
    const p = noise(x * 0.36 + wx, y * 0.42 + wy), q = noise(x * 0.85 + 40, y * 0.7 + wy);
    slow[0][k] = o.pillow * (p + 0.5 * q + 0.42 * noise(x * 1.5 + 3, y * 1.05 + 88));
    slow[1][k] = 0.6 + 0.4 * step(-0.35, 0.35, noise(x * 0.55 + 60, y * 0.4 + 77));         // how strong the fibres are
    slow[2][k] = x + 0.05 * y * noise(x * 0.09 + 3, y * 0.09 + 14) + 0.10 * noise(x * 0.5 + 5, y * 0.3 + 9);   // fibres lean and sway
    slow[3][k] = step(-0.15, 0.2, noise(x * 0.55 + 130, y * 0.5 + 41));                      // where there are crinkles
    slow[4][k] = 0.55 + 0.45 * step(-0.3, 0.3, noise(x * 0.62 + 230, y * 0.6 + 21));        // how coarse the grain is
    slow[6][k] = y * o.ledges + 1.5 * noise(x * 0.24 + 91, y * 0.2 + 12) - 1.1 * Math.abs(noise(x * 0.42 + 21, y * 0.3 + 57)) + 0.35 * noise(x * 0.95 + 5, y * 0.8 + 71);   // the ledges, one a whole number
    slow[5][k] = -0.52 * x + 0.86 * y + 1.1 * noise(x * 0.4 + 17, y * 0.45 + 3);            // crinkles rise to the right
  }
  const at = new Float32Array(F);
  for (let j = 0; j < N; j++) {
    const y = -half + (j + 0.5) * d, gj = Math.max(0, (j + 0.5) / 8 - 0.5), J = Math.min(M - 2, Math.floor(gj)), v = gj - J;
    for (let i = 0; i < N; i++) {
      const x = -half + (i + 0.5) * d;
      if (x * x + y * y > half * half) continue;
      const gi = Math.max(0, (i + 0.5) / 8 - 0.5), I = Math.min(M - 2, Math.floor(gi)), u = gi - I, k = J * M + I;
      for (let q = 0; q < F; q++) { const S = slow[q]; at[q] = (S[k] * (1 - u) + S[k + 1] * u) * (1 - v) + (S[k + M] * (1 - u) + S[k + M + 1] * u) * v; }
      let z = at[0];
      const n2 = noise(x * 4.4 + 11, y * 3.2 + 2), xs = at[2] + 0.028 * n2, n3 = noise(x * 6.2 + 31, y * 6.0 + 71);
      // fibres: long upright ridges in three widths, the middle one nearly even in its beat
      const slip = noise(xs * 1.1 + 9, y * 0.3 + 33), len = noise(xs * 3.4 + 71, y * 0.75 + 12), wide = noise(xs * 3.1 + 50, y * 0.5 + 5), thin = noise(xs * 7.0 + 150, y * 1.0 + 45);
      z += o.fibre * at[1] * (0.5 * Math.sin(TAU * (xs / o.spacing + 1.6 * slip)) * step(-0.15, 0.4, len) + 1.7 * wide + 2.4 * thin);
      // some of them stand out as thin dark lines
      const t = (noise(xs * 1.35 + 0.05 * y + 19, y * 0.3 + 63) + 0.03 * n2) / 0.085;
      if (t > -1 && t < 1) z -= o.line * (1 - t * t) * (1 - t * t) * step(0.0, 0.35, noise(x * 1.1 + 200, y * 0.55 + 6));
      // ledges: going up, the skin sinks slowly and then climbs ever steeper to a lip, frayed along the fibres
      const e = at[6] + 0.2 * wide + 0.07 * thin + 0.05 * n3, m = e - Math.floor(e);
      z += o.ledge * (0.15 + 0.85 * step(-0.2, 0.3, noise(x * 0.5 + 130, y * 0.55 + 141))) * (m < 0.5 ? 1 - step(0, 0.5, m) : ((m - 0.5) / 0.5) ** 2);
      // crinkles: where this field crosses a whole number the skin has a low lip, sharp below and soft above
      if (at[3] > 0) {
        const f = at[5] * 0.62 + 0.30 * noise(x * 1.7 + 3, y * 1.7 + 8) + 0.11 * n2 + 0.07 * n3, w = (f - Math.round(f)) / 0.62;
        const keep = step(0.08, 0.36, noise(x * 1.5 + 160, y * 1.5 + Math.round(f) * 7.7));
        if (w > -0.17 && w < 0.7) z += o.crinkle * at[3] * keep * (0.75 + 0.8 * n3) * (w < 0 ? step(-0.17, 0, w) : 1 - step(0, 0.7, w));
      }
      z += o.grain * at[4] * (1.0 * noise(x * 5.6 + 9, y * 4.4) + 1.7 * noise(x * 9.8 + 77, y * 8.2 + 3) + 0.5 * noise(x * 19 + 7, y * 17 + 13));
      h[j * N + i] = z;
    }
  }
  return h;
}

/** Blur over a square of (2 r + 1) cells, twice; for the light that does not reach into a hollow. */
export function soften(h, N, r) {
  let a = h, b = new Float32Array(N * N);
  const w = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < N; j++) { let s = 0; const R = j * N; for (let i = -r; i < N; i++) { if (i + r < N) s += a[R + i + r]; if (i - r - 1 >= 0) s -= a[R + i - r - 1]; if (i >= 0) b[R + i] = s * w; } }
    if (a === h) a = new Float32Array(N * N);
    for (let i = 0; i < N; i++) { let s = 0; for (let j = -r; j < N; j++) { if (j + r < N) s += b[(j + r) * N + i]; if (j - r - 1 >= 0) s -= b[(j - r - 1) * N + i]; if (j >= 0) a[j * N + i] = s * w; } }
  }
  return a;
}

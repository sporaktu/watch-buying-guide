// What the Happy Sport's straps are covered with: five alligators and a denim, painted as one sheet each (colour and relief), and the lining's
// sheet with its blind stamps. No three.js: strap.js makes textures of the arrays.
// Measured on Chopard's front and buckle pictures (research/watch3d/happy-sport-33.md): where the scales' grooves run, and every colour.
//
// THE SHEET is in mm, PX pixels each. u runs along a piece from its bar, u = s + LEAD; v runs across it:
//   0 to 22   the long piece (6 o'clock), its middle at v 11      22 to 44  the short piece (12 o'clock), its middle at v 33
//   44 to 51  the loops: u round the loop, its middle line at v 47.5
export const PX = 24, LEAD = 5, SHEET = { u: 113, v: 51 }, LONG_V = 11, SHORT_V = 33, LOOP_V = 47.5;
export const LINING = { px: 19, u: 113, v: 44 };

const clamp01 = (t) => Math.min(1, Math.max(0, t)), smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// --- the scales: polylines [s, x], mm. line: a groove along the strap; band: a crumpled band across it; w: the band's width ---
// A, the three glossy ones: the same skin in three dyes. [R] the front of 278608-3001, -3010 and 275378-5011, and their buckle pictures
const A = {
  long: { lines: [[[-5, 1.7], [4, 1.5], [14, 1.7], [25, 1.5], [27, 2.4]], [[27.6, 3.4], [40, 3.6], [52, 3.1], [63.6, 3.5]], [[46, -0.9], [55, -0.6], [63.8, -0.8]], [[64.6, 1.8], [78, 2.1], [94, 1.7]], [[95, 0.2], [101, 0.1], [106, 0]]],
    bands: [{ s: 27.3, w: 1.1 }, { s: 45.4, w: 0.6, from: -8.5, to: 3.2 }, { s: 64.2, w: 1.1 }, { s: 94.4, w: 0.9 }] },
  short: { lines: [[[-5, 0.4], [5, 0.2], [11, 0.4], [12.6, -0.4]], [[13.8, 0.6], [24, 0.9], [35.4, 0.6]], [[36.6, 2.3], [48, 2.4], [57.5, 2.1]], [[58.6, 0.4], [70, 0.5], [82, 0.4]]],
    bands: [{ s: 13, w: 1.4 }, { s: 36, w: 1.0 }, { s: 58, w: 1.0 }] },
};
// B, the two slate ones: single grooves with a fringe of short wrinkles. [R] 278608-6001 and -4001
const B = {
  long: { lines: [[[-5, -2.7], [5, -2.9], [13.6, -2.7]], [[14.3, -2.6], [30, -2.4], [44, -2.8], [57.6, -2.5]], [[14.3, 3.9], [26, 4.1], [40, 3.7]], [[58.4, -3], [66, -3.1], [71.6, -2.9]], [[72.4, -4.5], [84, -4.3], [106, -3]], [[72.4, 5], [86, 4.8], [100, 3.4]]],
    bands: [{ s: 14, w: 0.3, fringe: 1.7 }, { s: 40.4, w: 0.3, from: 3.2, to: 8.6, fringe: 1 }, { s: 58, w: 0.6, fringe: 1.5 }, { s: 72, w: 0.4, fringe: 1.5 }] },
  short: { lines: [[[-5, 2.5], [6, 2.7], [17.6, 2.4]], [[18.4, -2.6], [30, -2.4], [41.6, -2.7]], [[42.4, 1.8], [56, 2], [82, 1.8]]],
    bands: [{ s: 18, w: 0.3, fringe: 1.7 }, { s: 42, w: 0.5, fringe: 1.5 }, { s: 63, w: 0.4, fringe: 1.2 }] },
};
// C, the light blue: broad bands of soft wrinkles. [R] 278608-6013
const C = {
  long: { lines: [[[-5, 3], [2, 2.9], [7.2, 2.7]], [[9.8, 1], [20, 1.2], [32, 0.8]], [[33, 0.5], [44, 0.7], [54, 0.7]], [[56.2, -0.3], [64, -0.2], [70.8, -0.4]], [[73.2, 0.7], [82, 0.8], [91, 0.6]]],
    bands: [{ s: 8.5, w: 2.5, soft: 1 }, { s: 32.5, w: 1.2, soft: 1 }, { s: 55, w: 2.2, soft: 1 }, { s: 72, w: 2.2, soft: 1 }, { s: 92, w: 1.6, soft: 1 }] },
  short: { lines: [[[-5, 0.4], [6.3, 0.4]], [[8.7, 0.3], [22, 0.5], [35, 0.3]], [[37, 0.6], [50, 0.4], [82, 0.5]]],
    bands: [{ s: 7.5, w: 2.2, soft: 1 }, { s: 36, w: 2, soft: 1 }, { s: 60, w: 1.8, soft: 1 }] },
};

// sRGB. body, dark and light: the field's own tones; groove: the bottom of a groove; lip: its raised, rubbed edge. gloss: strap.js
export const SKINS = {
  navy: { scales: A, body: [30, 31, 54], dark: [19, 20, 40], light: [42, 44, 72], groove: [26, 36, 78], lip: [48, 52, 92], thread: 0x232c5c, gloss: 'high', lining: [197, 189, 188] },
  green: { scales: A, body: [62, 72, 58], dark: [46, 55, 43], light: [80, 90, 74], groove: [58, 68, 52], lip: [104, 114, 98], thread: 0x465339, gloss: 'high', lining: [197, 189, 188] },
  red: { scales: A, body: [118, 24, 31], dark: [94, 16, 22], light: [142, 38, 46], groove: [104, 18, 26], lip: [158, 62, 70], thread: 0x741a25, gloss: 'high', lining: [197, 189, 188] },
  slate: { scales: B, body: [62, 69, 82], dark: [36, 43, 56], light: [84, 91, 105], groove: [26, 32, 45], lip: [96, 103, 118], thread: 0x222c44, gloss: 'half', lining: [197, 189, 188] },
  'light-blue': { scales: C, body: [134, 186, 210], dark: [112, 168, 195], light: [152, 199, 220], groove: [96, 152, 180], lip: [164, 208, 226], thread: 0x4c83a8, gloss: 'matte', lining: [167, 147, 131] },
  denim: { weave: true, body: [22, 36, 76], dark: [5, 8, 28], light: [58, 90, 146], weft: [204, 213, 227], thread: 0x2c2a6b, gloss: 'cloth', lining: [169, 153, 137] },
};
/** Which skin a version wears: Chopard fits a slate-blue alligator to its two-tone watches and a navy one to the others it lists as blue. */
export const skinOf = (model) => (model.band === 'blue' && model.metal !== 'steel' && model.metal !== 'rose' ? 'slate' : model.band === 'blue' ? 'navy' : model.band);

/** A field of soft noise that repeats, n by n, between -1 and 1. cells: how many blobs across it, each octave half as strong. */
function noise(n, octaves, seed) {
  const out = new Float32Array(n * n), r = rng(seed); let total = 0;
  for (const [cells, amp] of octaves) {
    const g = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1), k = cells / n; total += amp;
    const X = Array.from({ length: n }, (_, i) => { const f = i * k, a = Math.floor(f); return [a % cells, (a + 1) % cells, smooth(f - a)]; });
    for (let j = 0; j < n; j++) {
      const [j0, j1, fj] = X[j], r0 = j0 * cells, r1 = j1 * cells;
      for (let i = 0; i < n; i++) { const [i0, i1, fi] = X[i], a = g[r0 + i0] + (g[r0 + i1] - g[r0 + i0]) * fi, b = g[r1 + i0] + (g[r1 + i1] - g[r1 + i0]) * fi; out[j * n + i] += (a + (b - a) * fj) * amp; }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total * 0.6;
  return out;
}

/** The grooves as a drawing: red the soft shoulders, green the groove itself, blue fine wrinkles. rows: [side piece, middle v, stitch lines] */
function drawScales(scales, half, stitches) {
  const c = document.createElement('canvas'); c.width = SHEET.u * PX; c.height = SHEET.v * PX;
  const x = c.getContext('2d', { willReadFrequently: true }); x.scale(PX, PX); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
  const r = rng(77);
  const stroke = (pts, layers) => { for (const [style, w] of layers) { x.strokeStyle = style; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } };
  const SOFT = [2.0, 1.5, 1.1, 0.75, 0.45].map((w) => ['rgb(44,0,0)', w]);
  const cut = (k) => [0.42, 0.3, 0.2, 0.12].map((w) => [`rgb(0,${Math.round(62 * k)},0)`, w]);
  const wrinkle = (k, w = 0.2) => [[`rgb(0,0,${Math.round(90 * k)})`, w * 1.8], [`rgb(0,0,${Math.round(120 * k)})`, w]];
  /** A line through the points that wanders by amp, a point every 0.35 mm. */
  const wander = (pts, amp) => {
    const out = []; let a = 0, b = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]], n = Math.max(2, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.35));
      for (let k = i ? 1 : 0; k <= n; k++) { a = a * 0.75 + (r() - 0.5) * amp; b = b * 0.75 + (r() - 0.5) * amp; const f = smooth(k / n) * 0.35 + (k / n) * 0.65; out.push([p[0] + (q[0] - p[0]) * (k / n) + a, p[1] + (q[1] - p[1]) * f + b]); }
    }
    return out;
  };
  for (const [piece, mid] of [['long', LONG_V], ['short', SHORT_V]]) {
    const at = ([s, y]) => [s + LEAD, mid + y];
    for (const line of scales[piece].lines) {
      const p = wander(line, 0.2).map(at), soft = scales === C;
      stroke(p, SOFT); stroke(p, cut(soft ? 0.55 : 1));
      if (scales === B || scales === A) for (const q of p) if (r() < (scales === B ? 0.42 : 0.22)) { const d = r() < 0.5 ? -1 : 1, l = 0.3 + r() * 0.9; stroke([[q[0], q[1]], [q[0] + (r() - 0.5) * 0.5, q[1] + d * l]], wrinkle(0.5 * r() + 0.25, 0.12)); }
    }
    for (const b of scales[piece].bands) {
      const x0 = b.from ?? -11, x1 = b.to ?? 11, lean = (r() - 0.5) * 1.1, edge = (o) => wander([[b.s + o - lean, x0], [b.s + o + (r() - 0.5) * 0.7, (x0 + x1) / 2], [b.s + o + lean, x1]], b.soft ? 0.34 : 0.26).map(at);
      if (b.w < 0.5) { const p = edge(0); stroke(p, SOFT); stroke(p, cut(1)); } else {
        const e0 = edge(-b.w / 2), e1 = edge(b.w / 2); stroke(e0, SOFT); stroke(e1, SOFT); stroke(e0, cut(b.soft ? 0.4 : 0.85)); stroke(e1, cut(b.soft ? 0.4 : 0.85));
        // what lies crumpled between the two edges: little folds across the band, and in the soft ones long ones that run with it
        for (let y = x0; y < x1; y += b.soft ? 0.28 : 0.42) { const o = (r() - 0.5) * b.w * 0.6, l = b.w * (0.35 + r() * 0.5); stroke(wander([[b.s + o - l / 2, y], [b.s + o + l / 2, y + (r() - 0.5) * 0.7]], 0.14).map(at), wrinkle(0.45 + 0.55 * r(), 0.13)); }
        if (b.soft) for (let k = 0; k < 26; k++) { const y = x0 + r() * (x1 - x0), o = (r() - 0.5) * b.w * 1.25, l = 1.5 + r() * 4; stroke(wander([[b.s + o, y], [b.s + o + (r() - 0.5) * 0.7, y + l]], 0.16).map(at), wrinkle(0.35 + 0.5 * r(), 0.16)); }
      }
      const f = b.fringe || (b.soft ? 0 : 0.8);
      if (f) for (let y = x0; y < x1; y += 0.3) for (const d of [-1, 1]) if (r() < 0.62) { const l = f * (0.25 + 0.75 * r()); stroke(wander([[b.s + d * b.w / 2, y], [b.s + d * (b.w / 2 + l), y + (r() - 0.5) * 0.6]], 0.08).map(at), wrinkle(0.3 + 0.5 * r(), 0.11)); }
    }
    // faint creases of the hide itself, across the strap
    for (let k = 0; k < 90; k++) { const s = r() * 105, y = (r() - 0.5) * 17, l = 0.8 + r() * 3; stroke(wander([[s, y], [s + (r() - 0.5), y + l]], 0.12).map(at), wrinkle(0.1 + 0.16 * r(), 0.12)); }
  }
  // the seams: the thread draws the leather down along its line and into every hole
  for (const { v, us } of stitches) for (const [u0, v0, u1, v1] of us) {
    stroke([[u0, v0], [u1, v1]], [['rgb(26,0,0)', 1.3], ['rgb(30,0,0)', 0.9]]);
    for (const [a, b] of [[u0, v0], [u1, v1]]) { x.fillStyle = 'rgb(0,190,0)'; x.beginPath(); x.arc(a, b, 0.2, 0, 7); x.fill(); }
  }
  return x.getImageData(0, 0, c.width, c.height).data;
}

/** How much is there at d mm outside a hole's edge: a ramp four pixels wide, so the cut at half of it runs smooth between the pixels. */
const edge = (d, px) => Math.round(255 * Math.min(1, Math.max(0, 0.5 + d * px / 4)));

/**
 * The outside of a strap: { w, h, colour, normal }, both RGBA bytes, v upwards with the first row at v 0. name: of SKINS.
 * stitches: [{ us: [[u0, v0, u1, v1], ...] }], where each stitch goes in and comes out. holes: [[u, v, r]] and slot: [u0, u1, v, half], cut right through.
 */
export function outside(name, { stitches = [], holes = [], slot = null } = {}) {
  const skin = SKINS[name], W = SHEET.u * PX, H = SHEET.v * PX, h = new Float32Array(W * H), colour = new Uint8ClampedArray(W * H * 4), normal = new Uint8Array(W * H * 4);
  const { body, dark, light } = skin;
  if (skin.weave) {
    // twill: each lengthwise yarn passes over three cross yarns and under one, a step further on the next. [R] yarns 0.6 wide, floats 1.4 long
    const YW = 0.6, YS = 0.47, r = rng(5), rnd = Float32Array.from({ length: 65536 }, () => r()), fibre = noise(256, [[64, 1], [128, 0.8]], 9), cloud = noise(256, [[7, 1], [15, 0.6]], 10);
    for (let j = 0; j < H; j++) {
      const v = (j + 0.5) / PX, up = v < 22 ? -1 : 1;       // the diagonals climb to the right on both pieces as one looks at the dial
      for (let i = 0; i < W; i++) {
        const u = (i + 0.5) / PX, n = fibre[(j & 255) * 256 + ((i >> 2) & 255)], n2 = fibre[((j >> 1) & 255) * 256 + (i & 255)], wob = cloud[((j >> 2) & 255) * 256 + ((i >> 2) & 255)];
        const a = (v + 0.05 * wob) / YW, col = Math.floor(a), fa = a - col, b = (u + 0.1 * wob) / YS - up * col, row = Math.floor(b), ph = ((row % 4) + 4) % 4, fb = b - row, k = j * W + i, k4 = k * 4;
        const id = rnd[((col * 7919) ^ (Math.floor(b / 4) * 104729)) & 65535], round = Math.sin(Math.PI * clamp01(fa));
        let c0, c1, c2;
        if (ph < 3) {           // the blue yarn
          const l = (ph + fb) / 3, end = Math.sin(Math.PI * clamp01(l)); h[k] = 0.13 * Math.sqrt(round) * (0.35 + 0.65 * Math.sqrt(end)) + 0.008 * n;
          const t = clamp01(0.1 + 0.52 * round * (0.4 + 0.6 * end) + 0.42 * (id - 0.5) + 0.16 * n + 0.1 * wob);
          const p = t < 0.5 ? [dark, body, t * 2] : [body, light, t * 2 - 1]; c0 = p[0][0] + (p[1][0] - p[0][0]) * p[2]; c1 = p[0][1] + (p[1][1] - p[0][1]) * p[2]; c2 = p[0][2] + (p[1][2] - p[0][2]) * p[2];
        } else {                // the white cross yarn between two floats; about half of them lie deep and take the dye's shade
          const dot = Math.sin(Math.PI * clamp01(fb)) * Math.sqrt(round), show = id > 0.48 ? 1 : 0.28; h[k] = 0.045 * dot + 0.004 * n2;
          const t = clamp01((dot * 1.5 - 0.25) * show * (0.85 + 0.2 * n2)); c0 = dark[0] + (skin.weft[0] - dark[0]) * t; c1 = dark[1] + (skin.weft[1] - dark[1]) * t; c2 = dark[2] + (skin.weft[2] - dark[2]) * t;
        }
        colour[k4] = c0; colour[k4 + 1] = c1; colour[k4 + 2] = c2; colour[k4 + 3] = 255;
      }
    }
    for (const { us } of stitches) for (const q of us) for (const [cu, cv] of [[q[0], q[1]], [q[2], q[3]]]) dab(cu, cv, 0.35, (k, t) => { h[k] -= 0.1 * t; });
  } else {
    const d = drawScales(skin.scales, 8, stitches), soft = blurred(d, 0, W, H, 7), fine = noise(256, [[40, 0.5], [90, 1], [128, 0.8]], 3), broad = noise(256, [[5, 1], [11, 0.7], [24, 0.4]], 4), matte = skin.gloss === 'matte';
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, k4 = k * 4, R = soft[k] / 220, G = d[k4 + 1] / 250, B = d[k4 + 2] / 255, n = fine[(j & 255) * 256 + (i & 255)], w = broad[((j >> 2) & 255) * 256 + ((i >> 2) & 255)];
      const R1 = Math.min(1, R), G1 = Math.min(1, G);
      h[k] = -0.1 * R1 - 0.12 * G1 - 0.045 * Math.min(1, B) + (matte ? 0.0035 : 0.0014) * n + (matte ? 0.012 : 0.035) * w;
      let t = clamp01(0.5 + 0.42 * w + (matte ? 0.16 : 0.08) * n), lip = clamp01(R1 * 1.5 - 0.35) * (1 - G1) * 0.5 + 0.2 * Math.min(1, B) * (1 - G1), g = clamp01(G1 * 1.1);
      for (let c = 0; c < 3; c++) { let q = dark[c] + (light[c] - dark[c]) * t; q += (skin.lip[c] - q) * lip; colour[k4 + c] = q + (skin.groove[c] - q) * g; }
      colour[k4 + 3] = 255;
    }
    // the loops: three pressed lines run round each. [R]
    for (let j = Math.floor((LOOP_V - 3.5) * PX); j < H; j++) { const v = (j + 0.5) / PX - LOOP_V; let p = 0; for (const o of [-1.25, 0, 1.25]) p += Math.exp(-(((v - o) / 0.11) ** 2)); for (let i = 0; i < W; i++) { const k = j * W + i; h[k] -= 0.07 * p; for (let c = 0; c < 3; c++) colour[k * 4 + c] *= 1 - 0.3 * p; } }
  }
  for (const [cu, cv, r] of holes) dab(cu, cv, r + 0.35, (k, t, q) => { colour[k * 4 + 3] = edge(q - r, PX); if (q >= r) h[k] -= 0.12 * (1 - (q - r) / 0.35) ** 2; });
  if (slot) for (let j = Math.floor((slot[2] - slot[3]) * PX); j < (slot[2] + slot[3]) * PX; j++) for (let i = Math.floor(slot[0] * PX); i < slot[1] * PX; i++) colour[(j * W + i) * 4 + 3] = 0;
  function dab(cu, cv, r, put) {
    for (let j = Math.max(0, Math.floor((cv - r) * PX)); j <= Math.min(H - 1, (cv + r) * PX); j++) for (let i = Math.max(0, Math.floor((cu - r) * PX)); i <= Math.min(W - 1, (cu + r) * PX); i++) { const q = Math.hypot((i + 0.5) / PX - cu, (j + 0.5) / PX - cv); if (q <= r) put(j * W + i, 1 - q / r, q); }
  }
  slopes(h, W, H, PX, normal);
  return { w: W, h: H, colour: new Uint8Array(colour.buffer), normal };
}

/** One channel of a picture, softened by two box blurs of r pixels each way: the drawn shoulders are steps of a few greys, which would show as rings. */
function blurred(d, ch, W, H, r) {
  let a = new Float32Array(W * H), b = new Float32Array(W * H); const n = 2 * r + 1;
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + ch];
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < H; j++) { const o = j * W; let t = a[o] * (r + 1); for (let i = 1; i <= r; i++) t += a[o + i]; for (let i = 0; i < W; i++) { b[o + i] = t / n; t += a[o + Math.min(W - 1, i + r + 1)] - a[o + Math.max(0, i - r)]; } }
    const t = new Float32Array(W); for (let j = -r; j <= r; j++) { const o = Math.max(0, j) * W; for (let i = 0; i < W; i++) t[i] += b[o + i]; }
    for (let j = 0; j < H; j++) { const o = j * W, p = Math.min(H - 1, j + r + 1) * W, q = Math.max(0, j - r) * W; for (let i = 0; i < W; i++) { a[o + i] = t[i] / n; t[i] += b[p + i] - b[q + i]; } }
  }
  return a;
}

/** Writes the slopes of a relief in mm as a normal map: x along u, y along v. */
function slopes(h, W, H, px, out) {
  for (let j = 0; j < H; j++) {
    const up = Math.min(H - 1, j + 1) * W, dn = Math.max(0, j - 1) * W, row = j * W;
    for (let i = 0; i < W; i++) {
      const gx = (h[row + Math.max(0, i - 1)] - h[row + Math.min(W - 1, i + 1)]) * px * 0.5, gy = (h[dn + i] - h[up + i]) * px * 0.5, l = 127 / Math.sqrt(1 + gx * gx + gy * gy), k = (row + i) * 4;
      out[k] = 128 + gx * l; out[k + 1] = 128 + gy * l; out[k + 2] = 128 + l; out[k + 3] = 255;
    }
  }
}

/**
 * The lining: a plain fine calf with what Chopard presses into it without colour. script(ctx): draws the name into the unit it is given, 1 mm.
 * stamps: [{ text | script, u, v, turn, size }], u and v the middle, turn in quarter turns, size the height of the figures or the width of the name.
 */
export function inside(tone, { stamps = [], stitches = [], holes = [], script }) {
  const { px } = LINING, W = LINING.u * px, H = LINING.v * px, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.scale(px, px); x.fillStyle = '#fff';
  for (const { text, name, u, v, turn, size, flip } of stamps) {
    x.save(); x.translate(u, v); x.rotate(turn * Math.PI / 2); if (flip) x.scale(1, -1);
    if (name) script(x, size); else { x.font = `400 ${size / 0.7}px Jost, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(text, 0, size / 2); }
    x.restore();
  }
  const d = x.getImageData(0, 0, W, H).data, h = new Float32Array(W * H), colour = new Uint8Array(W * H * 4), normal = new Uint8Array(W * H * 4);
  const fine = noise(256, [[50, 0.6], [110, 1]], 21), broad = noise(256, [[4, 1], [9, 0.6]], 22), r = rng(8);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, p = d[k * 4 + 3] / 255, n = fine[(j & 255) * 256 + (i & 255)], w = broad[((j >> 2) & 255) * 256 + ((i >> 2) & 255)], t = 1 + 0.035 * n + 0.035 * w - 0.2 * p;
    h[k] = -0.07 * p + 0.004 * n; for (let q = 0; q < 3; q++) colour[k * 4 + q] = Math.min(255, tone[q] * t); colour[k * 4 + 3] = 255;
  }
  const dab = (cu, cv, rad, put) => { for (let j = Math.max(0, Math.floor((cv - rad) * px)); j <= Math.min(H - 1, (cv + rad) * px); j++) for (let i = Math.max(0, Math.floor((cu - rad) * px)); i <= Math.min(W - 1, (cu + rad) * px); i++) { const q = Math.hypot((i + 0.5) / px - cu, (j + 0.5) / px - cv); if (q <= rad) put((j * W + i), q); } };
  for (let k = 0; k < 9000; k++) dab(r() * LINING.u, r() * LINING.v, 0.07 + 0.03 * r(), (at) => { h[at] -= 0.012; for (let q = 0; q < 3; q++) colour[at * 4 + q] *= 0.95; });      // pores
  for (const { us } of stitches) for (const q of us) for (const [a, b] of [[q[0], q[1]], [q[2], q[3]]]) dab(a, b, 0.3, (at, l) => { h[at] -= 0.08 * (1 - l / 0.3); });
  for (const [a, b, rad] of holes) dab(a, b, rad + 0.2, (at, q) => { colour[at * 4 + 3] = edge(q - rad, LINING.px); });
  slopes(h, W, H, px, normal);
  return { w: W, h: H, colour, normal };
}

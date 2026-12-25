// The leathers' surface: small tiles painted once for each kind of grain and laid again and again, in mm, along the strap and across it.
// paintGrain() is plain numbers, without three.js, so that the page can run it off its own thread (kit/work.js); skins() makes the
// materials of one strap from it, shared by the strap, the buckle's keepers and nothing else.
//
// A grain is a height in mm for every point of the tile, and a tone. From the heights come the slopes (the normal map); the tone is what
// pores, folds and the dye do to the colour, about a mean that skins() divides out, so that the strap keeps the colour of leathers.js.
import { work, moduleAt, rng } from '../../kit/work.js';

/** One tile's side in mm, and its pixels. */
export const TILE = { swift: [20, 1024], barenia: [22, 1024], grained: [24, 1024], goat: [20, 1024], epsom: [16, 1024], alligator: [26, 1024], rubber: [8, 128], lining: [16, 512] };

const wrap = (i, n) => ((i % n) + n) % n;
/** Soft noise that repeats: cx by cy hills over the tile, 0 to 1. */
function clouds(N, cx, cy, r) {
  const v = Float32Array.from({ length: cx * cy }, r), out = new Float32Array(N * N), ease = (t) => t * t * (3 - 2 * t);
  const X = new Int32Array(N), X1 = new Int32Array(N), F = new Float32Array(N);
  for (let x = 0; x < N; x++) { const u = x / N * cx; X[x] = Math.floor(u); X1[x] = (X[x] + 1) % cx; F[x] = ease(u - X[x]); }
  for (let y = 0; y < N; y++) {
    const u = y / N * cy, j = Math.floor(u), a = j * cx, b = ((j + 1) % cy) * cx, g = ease(u - j);
    for (let x = 0; x < N; x++) { const p = v[a + X[x]], q = v[b + X[x]]; out[y * N + x] = (p + (v[a + X1[x]] - p) * F[x]) * (1 - g) + (q + (v[b + X1[x]] - q) * F[x]) * g; }
  }
  return out;
}
/** Pebbles: for every point how far it is from the furrow between its own pebble and the next, in pebbles: 0 in the furrow. cx by cy
 *  pebbles, their middles strewn by `loose`; the ways are bent by the two fields bx, by (in pebbles) so that no furrow is straight. */
function pebbles(N, cx, cy, loose, r, bx, by, bend) {
  const px = new Float32Array(cx * cy), py = new Float32Array(cx * cy), out = new Float32Array(N * N);
  for (let i = 0; i < cx * cy; i++) { px[i] = 0.5 + (r() - 0.5) * loose; py[i] = 0.5 + (r() - 0.5) * loose; }
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
    const u = x / N * cx + (bx[k] - 0.5) * bend, w = y / N * cy + (by[k] - 0.5) * bend, i = Math.floor(u), j = Math.floor(w), fu = u - i, fw = w - j;
    let a = 9, b = 9;
    for (let q = -1; q < 2; q++) { const J = wrap(j + q, cy) * cx; for (let p = -1; p < 2; p++) { const c = J + wrap(i + p, cx), dx = p + px[c] - fu, dy = q + py[c] - fw, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } }
    out[k] = Math.sqrt(b) - Math.sqrt(a);
  }
  return out;
}
/** Pores: n small pits of radius r0 to r1 pixels pressed into the heights by deep mm, and into the tone by dark. where(x, y) thins them out. */
function pores(N, n, r0, r1, deep, dark, h, tone, r, where) {
  for (let i = 0; i < n; i++) {
    const cx = r() * N, cy = r() * N, a = r0 + (r1 - r0) * r(); if (where && r() > where[(cy | 0) * N + (cx | 0)]) continue;
    const R = Math.ceil(a * 1.8), X = cx | 0, Y = cy | 0, s = 0.6 + 0.6 * r();
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = ((X + x - cx) ** 2 + (Y + y - cy) ** 2) / (a * a), e = Math.exp(-d * 1.6) * s, k = wrap(Y + y, N) * N + wrap(X + x, N); if (e > 0.02) { h[k] -= deep * e; tone[k] *= 1 - dark * e; } }
  }
}
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const GRAINS = {
  // fine, soft and even: little domes of a quarter of a millimetre, a pore here and there between them, and no wrinkle anywhere
  swift(N, h, tone, r) {
    const a = clouds(N, 40, 40, r), b = clouds(N, 40, 40, r), soft = clouds(N, 11, 11, r), p = pebbles(N, 74, 82, 0.9, r, a, b, 0.55), q = clouds(N, 150, 160, r), hill = clouds(N, 6, 7, r);
    for (let k = 0; k < h.length; k++) {
      const on = 0.75 + 0.25 * soft[k], f = Math.sqrt(step(-0.1, 1, p[k])), g = step(0, 0.9, q[k]);
      h[k] = 0.0125 * on * f + 0.0028 * g + 0.025 * hill[k]; tone[k] = 1 - 0.1 * on * (1 - f) - 0.03 * (1 - g) + 0.04 * (hill[k] - 0.5);
    }
    pores(N, 5200, 0.9, 1.6, 0.008, 0.24, h, tone, r, null);
  },
  // smooth and waxed: next to no relief, pores in drifts, the dye darker in soft clouds and in the rubbed places
  barenia(N, h, tone, r) {
    const a = clouds(N, 30, 30, r), b = clouds(N, 30, 30, r), big = clouds(N, 4, 6, r), mid = clouds(N, 13, 17, r), fine = clouds(N, 170, 220, r), p = pebbles(N, 66, 90, 1, r, a, b, 1.2);
    for (let k = 0; k < h.length; k++) { const f = Math.sqrt(step(0, 0.8, p[k])); h[k] = 0.0062 * f + 0.0018 * fine[k] + 0.03 * big[k]; tone[k] = 1 - 0.05 * (1 - f) + 0.17 * (big[k] - 0.5) + 0.11 * (mid[k] - 0.5) + 0.05 * (fine[k] - 0.5); }
    pores(N, 6500, 1.0, 1.8, 0.009, 0.28, h, tone, r, mid);
  },
  // soft pebbles of two thirds of a millimetre [R] 056582 and 408310, with wrinkles in the furrows between them; the gold goatskin's
  // furrows are darker than its pebbles, as the metal wears off nowhere but there
  grained(N, h, tone, r) { pebbled(N, h, tone, r, 34, 42, 0.05, 0.28); },
  goat(N, h, tone, r) { pebbled(N, h, tone, r, 29, 33, 0.045, 0.5); },
  // a stamped grain: two sets of fine lines crossing aslant, 0.8 mm apart [R] 400554, never quite even
  epsom(N, h, tone, r) {
    const a = clouds(N, 22, 22, r), b = clouds(N, 22, 22, r), big = clouds(N, 6, 6, r), T = Math.PI * 2;
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
      const u = x / N, v = y / N, p = Math.sin(T * (15 * u + 13 * v + 0.42 * a[k])), q = Math.sin(T * (-15 * u + 13 * v + 0.42 * b[k])), f = step(-1, -0.45, p) * step(-1, -0.45, q);
      h[k] = 0.024 * f + 0.02 * big[k]; tone[k] = 1 - 0.2 * (1 - f) + 0.04 * (big[k] - 0.5);
    }
  },
  // big square scales with deep narrow furrows, each scale low in its middle and wrinkled
  alligator(N, h, tone, r) {
    const a = clouds(N, 9, 9, r), b = clouds(N, 9, 9, r), p = pebbles(N, 6, 4, 0.2, r, a, b, 0.2), fine = pebbles(N, 60, 80, 1, r, clouds(N, 24, 24, r), clouds(N, 24, 24, r), 1.2), big = clouds(N, 5, 7, r);
    for (let k = 0; k < h.length; k++) { const f = step(0, 0.16, p[k]), g = Math.sqrt(step(0, 0.8, fine[k])); h[k] = 0.15 * Math.sqrt(f) - 0.02 * step(0.3, 0.9, p[k]) + 0.006 * g; tone[k] = 1 - 0.5 * (1 - f) - 0.07 * (1 - g) + 0.16 * (big[k] - 0.5) + 0.1 * step(0.2, 0.8, p[k]); }
  },
  rubber(N, h, tone, r) { for (let k = 0; k < h.length; k++) { h[k] = 0.002 * r(); tone[k] = 1; } },
  // the tan calf on the skin: smooth, with close fine pores
  lining(N, h, tone, r) {
    const a = clouds(N, 18, 18, r), b = clouds(N, 18, 18, r), p = pebbles(N, 56, 62, 1, r, a, b, 1.1), big = clouds(N, 4, 5, r), mid = clouds(N, 11, 11, r);
    for (let k = 0; k < h.length; k++) { const f = Math.sqrt(step(0, 0.8, p[k])); h[k] = 0.01 * f + 0.02 * big[k]; tone[k] = 1 - 0.07 * (1 - f) + 0.09 * (big[k] - 0.5) + 0.05 * (mid[k] - 0.5); }
    pores(N, 5200, 0.8, 1.35, 0.014, 0.42, h, tone, r, null);
  },
};
function pebbled(N, h, tone, r, cx, cy, deep, dark) {
  const a = clouds(N, 12, 12, r), b = clouds(N, 12, 12, r), big = clouds(N, 5, 5, r), p = pebbles(N, cx, cy, 0.95, r, a, b, 0.7), q = pebbles(N, cx * 4, cy * 4, 1, r, a, b, 1.2);
  for (let k = 0; k < h.length; k++) { const f = Math.sqrt(step(0, 0.95, p[k])), g = Math.sqrt(step(0, 0.8, q[k])); h[k] = deep * f + 0.007 * g + 0.03 * big[k]; tone[k] = 1 - dark * (1 - f) ** 2 - 0.06 * (1 - g) + 0.05 * (big[k] - 0.5); }
}

/** Paints a grain: { relief, tone: RGBA bytes, N, mean }. mean: of the tone, as light. */
export function paintGrain(kind) {
  const [mm, N] = TILE[kind], h = new Float32Array(N * N), tone = new Float32Array(N * N), relief = new Uint8Array(N * N * 4), col = new Uint8Array(N * N * 4), slope = N / mm / 2;
  GRAINS[kind](N, h, tone, rng(17 + kind.length * 31));
  let sum = 0;
  for (let y = 0, k = 0; y < N; y++) {
    const up = wrap(y + 1, N) * N, down = wrap(y - 1, N) * N, row = y * N;
    for (let x = 0; x < N; x++, k++) {
      const dx = (h[row + (x + 1 === N ? 0 : x + 1)] - h[row + (x ? x - 1 : N - 1)]) * slope, dy = (h[up + x] - h[down + x]) * slope, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = k * 4;
      relief[i] = 127.5 - 127.5 * dx * l; relief[i + 1] = 127.5 - 127.5 * dy * l; relief[i + 2] = 127.5 + 127.5 * l; relief[i + 3] = 255;
      const t = Math.max(0, Math.min(1, tone[k] * 0.86)); sum += t; const s = Math.sqrt(t) * 255;      // squared again in the shader's place, below: near enough to sRGB, and quick
      col[i] = col[i + 1] = col[i + 2] = s; col[i + 3] = 255;
    }
  }
  const value = { relief, tone: col, N, mean: sum / (N * N) };
  return { value, transfer: [relief.buffer, col.buffer] };
}

// [R] by eye beside the maker's front picture: the stage's lamp drives a light leather towards white, so its dye is taken a little lower
const LIT = 0.86;
const painted = new Map(), HERE = moduleAt('./leather.js', import.meta.url);
const grainOf = (kind) => { if (!painted.has(kind)) painted.set(kind, work(HERE, 'paintGrain', [kind], { fallback: () => paintGrain(kind).value })); return painted.get(kind); };

const made = new WeakMap();
/** The materials of one strap: { hide, inside, edge, thread, raw }, made once for each `report`, which is one for each strap built. Their
 *  coordinates are mm along the leather and across it, over the sides of the tiles, tile.hide and tile.inside. */
export function skins(THREE, report, look, M) {
  if (!made.has(report)) made.set(report, dress(THREE, look, M));
  return made.get(report);
}
async function dress(THREE, look, M) {
  const kind = GRAINS[look.grain] ? look.grain : 'swift', [outer, inner] = await Promise.all([grainOf(kind), grainOf('lining')]);
  const tex = (data, N, srgb) => {
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = M.maxAniso || 1; t.needsUpdate = true; return t;
  };
  const maps = (g, deep) => ({ map: tex(g.tone, g.N, true), normalMap: tex(g.relief, g.N, false), normalScale: new THREE.Vector2(deep, deep) });
  const colour = (hex, mean = 1) => new THREE.Color(hex).multiplyScalar(1 / mean);
  const gloss = { swift: [0.5, 0, 0.42], barenia: [0.4, 0.05, 0.36], grained: [0.46, 0.05, 0.4], goat: [0.4, 0.1, 0.35], epsom: [0.48, 0.03, 0.4], alligator: [0.36, 0.3, 0.3], rubber: [0.72, 0, 0.5] }[kind];
  const deep = { swift: 1.1, barenia: 1, grained: 1.1, goat: 1.1, epsom: 1, alligator: 0.9, rubber: 1 }[kind];
  // Leather shines in its own colour: wax and dye lie over one another, and what a lamp sends back is a lighter orange on orange, not white.
  // The renderer's white gloss on a bright dye turned it to salmon [R, beside the maker's front picture].
  const shine = (hex, share) => { const c = new THREE.Color(hex), top = Math.max(c.r, c.g, c.b, 1e-3); return c.multiplyScalar(1 / top).lerp(new THREE.Color(1, 1, 1), 1 - share); };
  // A lamp drives a bright dye past what the page can show, and its tone mapping then bleaches it: orange came out pink. So the light that
  // leaves the leather is held under that brink with its hue kept, in any room and for any dye. [R] orange: 241, 103, 44 for the maker's 239, 103, 34
  const held = (m) => {
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float most = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) );
  if ( most > 0.7 ) { outgoingLight *= ( 0.7 + 0.35 * ( 1.0 - exp( ( 0.7 - most ) / 0.35 ) ) ) / most; most = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ); }
  outgoingLight = mix( outgoingLight, vec3( most ), 0.02 );
#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'cape-cod-leather'; return m;
  };
  const hide = new THREE.MeshPhysicalMaterial({ name: `leather, ${kind}`, color: colour(look.hex, outer.mean).multiplyScalar(LIT), ...maps(outer, deep), vertexColors: true, metalness: look.metal ? 0.75 : 0, roughness: gloss[0], specularIntensity: 0.42, specularColor: shine(look.hex, 0.85), clearcoat: gloss[1], clearcoatRoughness: gloss[2] });
  const inside = new THREE.MeshPhysicalMaterial({ name: 'leather, lining', color: colour(look.lining ?? look.hex, inner.mean).multiplyScalar(LIT), ...maps(inner, 1), vertexColors: true, metalness: 0, roughness: 0.66, specularIntensity: 0.4, specularColor: shine(look.lining ?? look.hex, 0.3) });
  const edge = new THREE.MeshPhysicalMaterial({ name: 'leather, painted edge', side: THREE.DoubleSide, color: colour(look.edge ?? look.hex), metalness: 0, roughness: 0.46, specularIntensity: 0.7, vertexColors: true });
  const twist = twisted(), thread = new THREE.MeshPhysicalMaterial({ name: 'thread', specularIntensity: 0.4, specularColor: shine(look.thread ?? look.hex, 0.8), color: colour(look.thread ?? look.hex, 0.86).multiplyScalar(LIT), map: tex(twist.tone, twist.N, true), normalMap: tex(twist.relief, twist.N, false), normalScale: new THREE.Vector2(0.9, 0.9), metalness: 0, roughness: 0.6 });
  const raw = new THREE.MeshStandardMaterial({ name: 'leather, cut', color: colour(look.edge ?? look.hex).lerp(colour(look.lining ?? look.hex), 0.35), metalness: 0, roughness: 0.85, vertexColors: true });
  for (const m of [hide, inside, thread]) held(m);
  return { hide, inside, edge, thread, raw, tile: { hide: TILE[kind][0], inside: TILE.lining[0] } };
}

/** Waxed thread: two strands laid round each other, in fibres. U runs once along a stitch, V once round it. */
function twisted() {
  const N = 64, relief = new Uint8Array(N * N * 4), tone = new Uint8Array(N * N * 4), T = Math.PI * 2;
  const h = (x, y) => { const p = T * (2 * y / N - 1.5 * x / N), f = T * (14 * y / N - 4 * x / N); return Math.sqrt(Math.abs(Math.cos(p / 2 * 2))) * 1.1 + 0.12 * Math.sin(f); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * 0.9, dy = (h(x, y + 1) - h(x, y - 1)) * 2.2, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4, t = Math.min(1, 0.72 + 0.22 * h(x, y));
    relief[i] = 127.5 - 127.5 * dx * l; relief[i + 1] = 127.5 - 127.5 * dy * l; relief[i + 2] = 127.5 + 127.5 * l; tone[i] = tone[i + 1] = tone[i + 2] = 255 * Math.sqrt(t * 0.95); relief[i + 3] = tone[i + 3] = 255;
  }
  return { relief, tone, N };
}

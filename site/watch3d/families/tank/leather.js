// The hides of the Tank's straps: what each one looks like, the pictures drawn for it (grain, scales, lining) and its materials.
// Geometry is strap.js. Coordinates on a hide are mm: uv = [p along the piece, x across + ROW * k], k telling the piece (0 the long one,
// 1 the short one, 2 the loops); uv1 = [distance to the row of stitches, stitches along it].
import * as THREE from '../../vendor/three.module.js';
import { rng, TAU } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { smooth } from './band.js';
import { roomed, scattered } from './finish.js';
import { script, SCRIPT_W } from './lettering.js';

/** Colours, sRGB, read off the maker's pictures. sewn: the thread on the lining's side. crease: the tone of an alligator's creases where they are lighter
 *  than its scales; gloss: how strongly a shiny one is polished; gleam: how much of its room it
 *  mirrors in the studio, matched to the maker's fronts. kind: 'grain', 'alligator', 'smooth' or 'brushed' (ribbed along, no stitches). */
export const LEATHERS = {
  'calf-black': { kind: 'grain', hide: 0x131314, thread: 0x1a1a1c, lining: 0x9d8b76, sewn: 0xb8a998, stamp: 0x55514d, gleam: 2.4 },
  'alligator-black': { kind: 'alligator', hide: 0x19191a, thread: 0x3b3b3d, lining: 0x8d6a4d, sewn: 0xc4b594, stamp: 0x4a3c32, gleam: 1.5 },
  'alligator-gray': { kind: 'alligator', hide: 0x424346, thread: 0x6b6b6a, lining: 0x9d8b76, sewn: 0xa89a86, stamp: 0x6a4a50 },          // WGTA0343, WGTA0303
  'alligator-brown': { kind: 'alligator', hide: 0x322828, thread: 0x4b3b35, lining: 0x8b8278, sewn: 0x8d8a80, stamp: 0x55504b },         // WGTA0011
  'alligator-tan': { kind: 'alligator', hide: 0x6b3412, thread: 0xa88154, lining: 0x988a79, sewn: 0x8d8a7c, stamp: 0x5c5248, crease: 0xc4935a, gloss: 1, gleam: 0.6 },      // WGTA0010, WGTA0342
  'calf-teal': { kind: 'smooth', hide: 0x163a48, thread: 0x255a70, lining: 0x9d8b76, sewn: 0xa89a86, stamp: 0x5c5248 },                  // WGTA0062
  'calf-brown': { kind: 'smooth', hide: 0x4d3020, thread: 0x8a5d40, lining: 0x9d8b76, sewn: 0xa89a86, stamp: 0x5c5248 },
  'brushed-burgundy': { kind: 'brushed', bare: 1, hide: 0x793742, thread: 0x793742, lining: 0x9d8b76, sewn: 0xa89a86, stamp: 0x5c5248 },         // WGTA0358, WGTA0061
  'brushed-brown': { kind: 'brushed', bare: 1, hide: 0x614333, thread: 0x614333, lining: 0x9d8b76, sewn: 0xa89a86, stamp: 0x5c5248 },
  'alligator-burgundy': { kind: 'alligator', hide: 0x491c29, thread: 0x5a1a28, lining: 0x9b907c, sewn: 0xb0a68e, stamp: 0x6a2f3c, crease: 0x2b2126, gloss: 1, gleam: 0.7 },       // WGTA0373
  'alligator-navy': { kind: 'alligator', hide: 0x1b2536, thread: 0x1c2639, lining: 0xa8977f, sewn: 0xb7a68c, stamp: 0xa0606c, gleam: 1.7 },            // WSTA0083, WGTA0300
  'alligator-plum': { kind: 'alligator', hide: 0x45141f, thread: 0x541c2a, lining: 0xa8977f, sewn: 0xb7a68c, stamp: 0x8a5058 },            // WGTA0296
  'alligator-wine': { kind: 'alligator', hide: 0x4e1019, thread: 0x64202a, lining: 0xa8977f, sewn: 0xb7a68c, stamp: 0xa0606c },            // WGTA0371
  'alligator-navy-shiny': { kind: 'alligator', bare: 1, hide: 0x0c1226, thread: 0x0c1226, lining: 0xbfae90, sewn: 0xbfae90, stamp: 0xc0606e, gloss: 2, gleam: 0.55 },            // WSTA0116, WSTA0117
  'alligator-rust': { kind: 'alligator', bare: 1, hide: 0x5e2110, thread: 0x5e2110, lining: 0xbfae90, sewn: 0xbfae90, stamp: 0xc0606e, crease: 0x8c4726, gloss: 2, gleam: 0.8 },    // WGTA0340
  'alligator-shiny': { kind: 'alligator', bare: 1, hide: 0x0b0b0c, thread: 0x0b0b0c, lining: 0xb39f86, sewn: 0xb39f86, stamp: 0xb0626e, gloss: 2, gleam: 0.3 },                  // WGTA0352
  'brushed-navy': { kind: 'brushed', bare: 1, hide: 0x2b3947, thread: 0x2b3947, lining: 0xb39f86, sewn: 0xb39f86, stamp: 0xb0626e },                                // [R] WGTA0336-3 shows it beside the black one
  'pebbled-black': { kind: 'pebbled', bare: 1, hide: 0x141415, thread: 0x141415, lining: 0xb39f86, sewn: 0xb39f86, stamp: 0xb0626e, gleam: 1.6 },                                // WGTA0336
};

export const ROW = 40, STAMP = { from: 8.6, high: 3.1, pad: 1.2 };      // [R] WSTA0137-6: the word starts this far from the bar, its C this high
const TILE = 22, PLAN = { p0: -4, len: 122, half: 10.4, w: 3072, h: 1024 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;

/** Smooth noise from -1 to 1 on an n by n picture that closes on itself, cu by cv cells. */
function noise(r, n, cu, cv) {
  const g = Float32Array.from({ length: cu * cv }, () => r() * 2 - 1), out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const v = y / n * cv, j = Math.floor(v), b = smooth(v - j), r0 = j % cv * cu, r1 = (j + 1) % cv * cu;
    for (let x = 0; x < n; x++) { const u = x / n * cu, i = Math.floor(u), k = (i + 1) % cu, a = smooth(u - i); out[y * n + x] = mix(mix(g[r0 + i], g[r0 + k], a), mix(g[r1 + i], g[r1 + k], a), b); }
  }
  return out;
}
/** For every pixel how far it is from the edge between its pebble and the next, in mm: cu by cv pebbles, bent by two noises. */
function pebbles(r, n, mm, cu, cv, bendU, bendV, bend) {
  const P = Float32Array.from({ length: cu * cv * 2 }, () => 0.12 + 0.76 * r()), out = new Float32Array(n * n), du = mm / cu, dv = mm / cv;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const e = y * n + x, u = x / n * cu + bendU[e] * bend / du, v = y / n * cv + bendV[e] * bend / dv, i = Math.floor(u), j = Math.floor(v); let a = 1e9, b = 1e9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
      const k = 2 * ((((j + q) % cv + cv) % cv) * cu + ((i + p) % cu + cu) % cu), d = ((i + p + P[k] - u) * du) ** 2 + ((j + q + P[k + 1] - v) * dv) ** 2;
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    out[e] = Math.sqrt(b) - Math.sqrt(a);
  }
  return out;
}
/** Bytes: the way the surface leans along and across (r, g), shade (b, 255 none) and tone (a), from a height in mm. */
function picture(w, h, kx, ky, ht, shade, tone, wrap) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, l = x ? i - 1 : wrap ? i + w - 1 : i, r = x < w - 1 ? i + 1 : wrap ? i - w + 1 : i, u = y ? i - w : wrap ? i + w * (h - 1) : i, b = y < h - 1 ? i + w : wrap ? i - w * (h - 1) : i, e = 4 * i;
    d[e] = clamp(127.5 - 63 * (ht[r] - ht[l]) * kx, 0, 255); d[e + 1] = clamp(127.5 - 63 * (ht[b] - ht[u]) * ky, 0, 255);
    d[e + 2] = 255 * (1 - clamp(shade[i], 0, 1)); d[e + 3] = clamp(127.5 + 127 * tone[i], 0, 255);
  }
  return { data: d, width: w, height: h };
}

/** Grained calf [R] WSTA0136-5, WSTA0138-6: low pebbles a little over a millimetre wide, some creases deep and some hardly there, and a net of fine wrinkles over all. */
function drawGrain() {
  const r = rng(136), n = 1024, a = noise(r, n, 9, 9), b = noise(r, n, 9, 9), fine = noise(r, n, 256, 256), cloud = noise(r, n, 5, 5), c0 = noise(r, n, 14, 12);
  const big = pebbles(r, n, TILE, 21, 17, a, b, 0.8), small = pebbles(r, n, TILE, 52, 60, b, a, 0.5), ht = new Float32Array(n * n), sh = new Float32Array(n * n), tone = new Float32Array(n * n);
  for (let i = 0; i < ht.length; i++) {
    const deep = clamp(0.8 + 0.35 * c0[i], 0.5, 1), c = Math.exp(-big[i] / 0.06), f = Math.exp(-small[i] / 0.04), dome = Math.min(1, big[i] / 0.75);
    ht[i] = 0.05 * deep * Math.sqrt(dome * (2 - dome)) + 0.011 * smooth(small[i] / 0.2) + 0.005 * fine[i]; sh[i] = 0.34 * deep * c + 0.08 * f; tone[i] = 0.25 * cloud[i] + 0.15 * fine[i];
  }
  return picture(n, n, n / TILE, n / TILE, ht, sh, tone, true);
}
/** Smooth calf [R] WGTA0062-1: a low even grain of half a millimetre. */
function drawSmooth() {
  const r = rng(62), n = 1024, a = noise(r, n, 40, 40), fine = noise(r, n, 230, 230), cloud = noise(r, n, 5, 5), cell = pebbles(r, n, TILE, 44, 46, a, noise(r, n, 40, 40), 0.25), ht = new Float32Array(n * n), sh = new Float32Array(n * n), tone = new Float32Array(n * n);
  for (let i = 0; i < ht.length; i++) { ht[i] = 0.011 * smooth(cell[i] / 0.28) + 0.003 * fine[i]; sh[i] = 0.09 * Math.exp(-cell[i] / 0.05); tone[i] = 0.2 * cloud[i] + 0.1 * fine[i]; }
  return picture(n, n, n / TILE, n / TILE, ht, sh, tone, true);
}
/** The hammered-looking hide [R] WGTA0336-1: soft lumps one to two millimetres wide, longer along the strap than across, with no sharp creases. */
function drawPebbled() {
  const r = rng(336), n = 1024, a = noise(r, n, 9, 11), b = noise(r, n, 9, 11), mid = noise(r, n, 7, 9), fine = noise(r, n, 200, 200), folds = noise(r, n, 60, 26), cloud = noise(r, n, 5, 5), ht = new Float32Array(n * n), sh = new Float32Array(n * n), tone = new Float32Array(n * n);
  // separate round heads, 1.7 mm along the strap and 1.25 across: each a low dome, joined by a soft maximum, so that a valley runs between any two
  const U = 13, V = 18, P = Float32Array.from({ length: U * V * 3 }, () => r()), du = TILE / U, dv = TILE / V, K = 7;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const e = y * n + x, u = x / n * U + 0.25 * a[e], v = y / n * V + 0.4 * b[e], i = Math.floor(u), j = Math.floor(v); let sum = 0;
    for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) {
      const jj = ((j + q) % V + V) % V, k = 3 * (jj * U + ((i + p) % U + U) % U), dx = (i + p + 0.1 + 0.6 * P[k] + 0.5 * (jj % 2) - u) * du / 1.05, dy = (j + q + 0.12 + 0.76 * P[k + 1] - v) * dv / 0.72; sum += Math.exp(K * (0.75 + 0.35 * P[k + 2] - dx * dx - dy * dy));
    }
    const h = Math.log(sum + 1) / K; ht[e] = 0.17 * h * (0.85 + 0.25 * mid[e]) + 0.004 * folds[e] + 0.001 * fine[e]; sh[e] = 0.55 * clamp(1 - h / 0.6, 0, 1) ** 1.4; tone[e] = 0.15 * cloud[e] + 0.08 * fine[e];
  }
  return picture(n, n, n / TILE, n / TILE, ht, sh, tone, true);
}
/** Brushed calf [R] WGTA0061-2: fine even ribs along the strap, five or six to the millimetre. */
function drawBrushed() {
  const r = rng(358), n = 1024, RIBS = 122, sway = noise(r, n, 4, 30), depth = noise(r, n, 6, 122), cloud = noise(r, n, 3, 6), ht = new Float32Array(n * n), sh = new Float32Array(n * n), tone = new Float32Array(n * n);
  for (let i = 0; i < ht.length; i++) { const v = Math.floor(i / n) / n, c = 0.5 + 0.5 * Math.cos(TAU * (RIBS * v + 0.22 * sway[i])), d = 0.8 + 0.35 * depth[i]; ht[i] = 0.014 * d * c; sh[i] = 0.42 * d * (1 - c) ** 3; tone[i] = 0.12 * depth[i] + 0.1 * cloud[i]; }
  return picture(n, n, n / TILE, n / TILE, ht, sh, tone, true);
}
/** The skin of a single alligator scale: nearly smooth, with pores. */
function drawPores() {
  const r = rng(108), n = 512, fine = noise(r, n, 150, 150), mid = noise(r, n, 40, 40), cloud = noise(r, n, 5, 4), ht = new Float32Array(n * n), tone = new Float32Array(n * n);
  for (let i = 0; i < ht.length; i++) { ht[i] = 0.0035 * fine[i] + 0.004 * mid[i]; tone[i] = 0.35 * cloud[i] + 0.12 * fine[i]; }
  return picture(n, n, n / TILE, n / TILE, ht, new Float32Array(n * n), tone, true);
}
// creases across: `at`, how far their middle bows out, their width, and the lengthways splits [x where the row starts, x where it ends]
// of the row of scales before them. The first two rows [R] WSTA0108-1; the rest by lot.
const FIRST = {
  short: [{ at: 8.7, bow: 1.0, wide: 1.3, splits: [[3.9, 3.8]] }, { at: 21, bow: 0.7, wide: 1.1, splits: [[4.7, 5.9]] }],
  long: [{ at: 8.9, bow: -0.7, wide: 1.4, splits: [[0.7, 0.5]] }, { at: 23, bow: 0.5, wide: 1.2, splits: [[0.3, 1.5]] }],
};
/** The scales of both pieces of an alligator strap on one plan, the long piece in its first half. */
function drawScales() {
  const r = rng(1080), { w, h, len, p0, half } = PLAN, kx = w / len, ky = h / (4 * half), ht = new Float32Array(w * h), sh = new Float32Array(w * h), tone = new Float32Array(w * h);
  const n = 512, rag = noise(r, n, 60, 24), folds = noise(r, n, 26, 90);
  ['long', 'short'].forEach((piece, half2) => {
    const rows = [{ at: p0 - 40, bow: 0, wide: 1, splits: [] }, ...FIRST[piece]];
    while (rows[rows.length - 1].at < p0 + len) { const x = (r() - 0.5) * 9, gap = mix(12.5, 9.5, clamp(rows[rows.length - 1].at / 90, 0, 1)); rows.push({ at: rows[rows.length - 1].at + gap + 2.4 * (r() - 0.5), bow: (r() - 0.5) * 2, wide: 0.8 + 0.6 * r(), splits: r() < 0.35 ? [[x, x + r() - 0.5], [x > 0 ? x - 7 : x + 7, x > 0 ? x - 7.3 : x + 7.3]] : [[x, x + 1.4 * (r() - 0.5)]] }); }
    const lie = (c, x) => c.at + c.bow * (1 - (x / 9) ** 2) + 0.16 * Math.sin(0.9 * x + c.at) + 0.07 * Math.sin(2.3 * x + 2 * c.at);
    for (let y = 0; y < h / 2; y++) {
      const x = (y - h / 4) / ky, at = rows.map((c) => lie(c, x)), wide = rows.map((c) => 0.5 * c.wide * (1 - 0.75 * smooth((Math.abs(x) - 4) / 4.5))); let k = 1;
      for (let i = 0; i < w; i++) {
        const p = p0 + i / kx; while (k < rows.length - 1 && at[k] < p) k++;
        const e = (half2 * h / 2 + y) * w + i, a = p - at[k - 1], b = at[k] - p, near = Math.min(a, b), g = a < b ? k - 1 : k, t = clamp(a / (a + b), 0, 1); let d = 9;
        for (const s of rows[k].splits) d = Math.min(d, Math.abs(x - mix(s[0], s[1], t) - 0.12 * Math.sin(0.8 * p + s[0])));
        if (near > 3 && d > 2) continue;
        const q = (y * 2 & (n - 1)) * n + (i & (n - 1)), out = near + 0.09 * rag[q] - wide[g], band = smooth(-out / 0.22), fold = Math.abs(folds[q]);
        ht[e] = -0.16 * Math.exp(-Math.max(out, 0) / 0.55) - 0.1 * band * (0.5 + fold) - 0.1 * Math.exp(-((d / 0.2) ** 2)) - 0.07 * Math.exp(-d / 0.5);
        sh[e] = 0.75 * Math.exp(-(((out + 0.05) / 0.09) ** 2)) * (0.6 + 0.4 * rag[q]) + 0.3 * band * (1 - fold) + 0.5 * Math.exp(-((d / 0.08) ** 2)); tone[e] = 0.3 * band;
      }
    }
  });
  return picture(w, h, kx, ky, ht, sh, tone, false);
}
/** The lining: smooth calf with fine dark pores. */
function drawLining() {
  const r = rng(138), n = 512, a = noise(r, n, 170, 120), b = noise(r, n, 60, 60), cloud = noise(r, n, 4, 4), ht = new Float32Array(n * n), sh = new Float32Array(n * n), tone = new Float32Array(n * n);
  for (let i = 0; i < ht.length; i++) { const pore = smooth((a[i] - 0.34) / 0.3); ht[i] = 0.0015 * b[i] - 0.0015 * pore; sh[i] = 0.035 * pore; tone[i] = 0.12 * cloud[i] + 0.05 * b[i]; }
  return picture(n, n, n / 14, n / 14, ht, sh, tone, true);
}
/** Cartier's signature as it is pressed into the lining: white on black, x along the strap. */
function drawStamp() {
  const long = SCRIPT_W * STAMP.high + 2 * STAMP.pad, tall = 1.5 * STAMP.high + 2 * STAMP.pad, c = document.createElement('canvas'); c.width = 768; c.height = Math.round(768 * tall / long);
  const x = c.getContext('2d', { willReadFrequently: true }), k = c.width / long; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); x.fillStyle = '#fff'; script(x, 0, 0, STAMP.high);
  return c;
}
export const stampSize = () => [SCRIPT_W * STAMP.high + 2 * STAMP.pad, 1.5 * STAMP.high + 2 * STAMP.pad];

// in its own room (rooms.js) leather takes most of its light from there: the stage's lamps stand above 12, and left the half below 6 in the dark
const LAMPS = 'reflectedLight.directDiffuse *= 1.0 - 0.65 * tankRoom; reflectedLight.indirectDiffuse *= 1.0 + 0.5 * tankRoom; reflectedLight.directSpecular *= 1.0 - 0.75 * tankRoom;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect *= 1.0 - 0.75 * tankRoom; clearcoatSpecularIndirect *= mix( 1.0, GLEAM, tankRoom );\n#endif\nreflectedLight.indirectSpecular *= mix( 1.0, GLEAM, tankRoom );';
// The display case has a broad warm panel over it, which lay as a brown veil over the shiny hides where the maker's are deep and black with
// a few sharp lights: there a shiny hide keeps the bright reflections and drops the dim ones. (The case lights a room at a strength near 0.13.)
const DEEP = `
  #if defined( USE_CLEARCOAT ) && defined( USE_ENVMAP )
  { float inCase = ( 1.0 - tankRoom ) * ( 1.0 - step( 0.4, envMapIntensity ) ), veil = dot( clearcoatSpecularIndirect, vec3( 0.2126, 0.7152, 0.0722 ) );
    clearcoatSpecularIndirect *= mix( 1.0, 0.12 + 0.88 * smoothstep( 0.03, 0.3, veil ), inCase ); reflectedLight.indirectSpecular *= 1.0 - 0.75 * inCase; }
  #endif`;
/** The materials of one leather: { hide, lining, thread, sewn, hole, dispose }. */
export async function makeLeather(id, { M, room = null }) {
  const L = LEATHERS[id], own = [], keep = (x) => { own.push(x); return x; }, gator = L.kind === 'alligator', gleam = (L.gleam || 1).toFixed(2);
  const pics = await kept('cartier-tank', `leather ${L.kind}`, [L.kind, 9], () => (gator ? [drawPores(), drawScales(), drawLining()] : [{ grain: drawGrain, smooth: drawSmooth, brushed: drawBrushed, pebbled: drawPebbled }[L.kind](), drawLining()]));
  const tex = (p, wrap) => { const t = keep(new THREE.DataTexture(p.data, p.width, p.height)); t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; t.needsUpdate = true; return t; };
  const stamp = keep(new THREE.CanvasTexture(drawStamp())); stamp.anisotropy = M.maxAniso;
  /** body sets press (the way the surface leans, in uv), keepLight, and may change diffuseColor. */
  const skin = (name, m, uniforms, body, studio, box) => {
    if (room && name !== 'lining') m.envMap = room;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1; varying vec2 vHide, vRow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHide = uv; vRow = uv1;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vHide, vRow; ${Object.keys(uniforms).map((k) => `uniform ${uniforms[k].value.isColor ? 'vec3' : 'sampler2D'} ${k};`).join(' ')}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 press = vec2( 0.0 ); float keepLight = 1.0;\n${body}\ndiffuseColor.rgb *= keepLight;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 a0 = dFdx( - vViewPosition ), a1 = dFdy( - vViewPosition ); vec2 b0 = dFdx( vHide ), b1 = dFdy( vHide ); vec3 c1 = cross( a1, normal ), c0 = cross( normal, a0 );
            vec3 along = c1 * b0.x + c0 * b1.x, across = c1 * b0.y + c0 * b1.y; float most = max( dot( along, along ), dot( across, across ) );
            if ( most > 0.0 ) normal = normalize( normal + ( along * press.x + across * press.y ) * inversesqrt( most ) ); }`)
        .replace('#include <opaque_fragment>', `outgoingLight *= mix( 1.0, keepLight, 0.7 );\n${scattered('keepLight', studio, box)}`);
      roomed(m, s, LAMPS.replaceAll('GLEAM', gleam) + (L.gloss === 2 ? DEEP : ''));
    };
    m.customProgramCacheKey = () => `tank leather ${name} ${gleam} ${L.gloss || 0}`;
    return keep(m);
  };
  const seam = 'float inRow = exp( - pow( vRow.x / 0.42, 2.0 ) ), hole = exp( - pow( ( fract( vRow.y + 0.5 ) - 0.5 ) / 0.1, 2.0 ) ); keepLight *= 1.0 - inRow * ( 0.35 + 0.55 * hole );';
  const lean = (t, k) => `( ${t}.rg - 0.498 ) * ${(4.05 * k).toFixed(2)}`;
  const hide = gator
    ? skin(L.crease ? `alligator, creases ${L.crease}` : 'alligator', new THREE.MeshPhysicalMaterial({ color: L.hide, metalness: 0, roughness: 0.44, specularIntensity: 0.8, clearcoat: [0.35, 0.75, 1][L.gloss || 0], clearcoatRoughness: [0.3, 0.16, 0.06][L.gloss || 0] }), { uTile: { value: tex(pics[0], true) }, uPlan: { value: tex(pics[1], false) }, ...(L.crease ? { uCrease: { value: new THREE.Color(L.crease) } } : {}) }, `
      vec4 fine = texture2D( uTile, vHide / ${TILE.toFixed(1)} ); float k = floor( ( vHide.y + 20.0 ) / ${ROW.toFixed(1)} );
      vec4 big = texture2D( uPlan, vec2( ( vHide.x - ${PLAN.p0.toFixed(1)} ) / ${PLAN.len.toFixed(1)}, 0.25 + 0.5 * min( k, 1.0 ) + ( vHide.y - k * ${ROW.toFixed(1)} ) / ${(4 * PLAN.half).toFixed(1)} ) );
      float on = step( k, 1.5 ); press = ${lean('fine', 1)} + ${lean('big', 1)} * on; keepLight = mix( 1.0, big.b, on ); diffuseColor.rgb *= 1.0 + ${L.crease === 0xc98f4e ? '1.5' : '0.5'} * ( fine.a - 0.5 ) + 0.5 * on * ( big.a - 0.5 );
      ${L.crease ? 'diffuseColor.rgb = mix( diffuseColor.rgb, uCrease, on * smoothstep( 0.04, 0.45, 1.0 - big.b ) ); keepLight = mix( 1.0, keepLight, 0.3 );' : ''} ${seam}`, 0.26, 0.32)
    : skin(L.kind, new THREE.MeshPhysicalMaterial({ color: L.hide, metalness: 0, roughness: { smooth: 0.5, pebbled: 0.42 }[L.kind] || 0.46, specularIntensity: { grain: 0.6, pebbled: 1 }[L.kind] || 0.6 }), { uTile: { value: tex(pics[0], true) } }, `
      vec4 fine = texture2D( uTile, vHide / ${TILE.toFixed(1)} ); float calm = ${L.kind === 'grain' ? '0.4 + 0.6 * smoothstep( 0.5, 6.0, vHide.x )' : '1.0'};
      press = ${lean('fine', 1.15)} * calm; keepLight = mix( 1.0, fine.b, calm ); diffuseColor.rgb *= 1.0 + 0.6 * ( fine.a - 0.5 ); ${seam}`, 0.26, 0.32);
  const lining = skin('lining', new THREE.MeshPhysicalMaterial({ color: L.lining, metalness: 0, roughness: 0.7, specularIntensity: 0.4 }), { uTile: { value: tex(pics[pics.length - 1], true) }, uStamp: { value: stamp }, uInk: { value: new THREE.Color(L.stamp) } }, `
    vec4 fine = texture2D( uTile, vHide / 14.0 ); press = ${lean('fine', 1)}; keepLight = fine.b; diffuseColor.rgb *= 1.0 + 0.4 * ( fine.a - 0.5 );
    vec2 inside = step( vec2( 0.0 ), vRow ) * step( vRow, vec2( 1.0 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, uInk, 0.9 * inside.x * inside.y * texture2D( uStamp, vRow ).r );`, 0.14, 0.16);
  // two strands laid round each other: uv = [mm along the stitch, once round it]
  const twist = 'float lay = abs( sin( 3.14159 * ( vHide.x / 0.62 + vHide.y * 2.0 ) ) ); press = vec2( 0.35, 0.15 ) * cos( 6.28318 * ( vHide.x / 0.62 + vHide.y * 2.0 ) ); keepLight = 0.62 + 0.38 * pow( lay, 0.6 );';
  const thread = (name, color) => skin(name, new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.6, specularIntensity: 0.5 }), {}, twist, 0.26, 0.32);
  return { L, hide, lining, thread: thread('thread', L.thread), sewn: thread('sewn', L.sewn), hole: keep(new THREE.MeshStandardMaterial({ color: 0x0b0a0a, metalness: 0, roughness: 0.95, side: THREE.DoubleSide })), dispose() { for (const x of own) x.dispose(); } };
}

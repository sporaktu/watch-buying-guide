// The leather of the Hamilton Cushion's straps: smooth calf with small drop-shaped pores, black or brown, and its cream nubuck lining. The
// grain is made here as a tile of slopes that repeats. Coordinates on a hide are mm: along the piece, and across it.
// [R] colors off Hamilton's straight fronts (the strap under 6, in even light) and its back pictures; the grain off the same front at 32 px/mm.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { even } from '../heure-h/leathers.js';

export const LEATHERS = {
  black: { hide: 0x35373a, thread: 0x37373a, sewn: 0xad9a76, lining: 0xe2d2b0, rough: 0.5, grain: 1.25 },
  brown: { hide: 0x885e48, thread: 0xc79f88, sewn: 0xb8966c, lining: 0xe2d2b0, rough: 0.47, grain: 0.6 },
};
export const TILE = 22;
const PX = 1024, CELLS = 60;                     // [R] the pores stand about 0.37 mm apart

const soft = (t) => t * t * (3 - 2 * t);
/** Smooth noise from -1 to 1 on n by n cells that closes on itself. */
function noise(r, n) {
  const g = Float32Array.from({ length: n * n }, () => r() * 2 - 1), out = new Float32Array(PX * PX);
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const u = (x / PX) * n, v = (y / PX) * n, i = u | 0, j = v | 0, a = soft(u - i), b = soft(v - j), k = (i + 1) % n, l = (j + 1) % n;
    out[y * PX + x] = (g[j * n + i] * (1 - a) + g[j * n + k] * a) * (1 - b) + (g[l * n + i] * (1 - a) + g[l * n + k] * a) * b;
  }
  return out;
}
/** RGBA: the slopes along and across, and in alpha a tone. Smooth hide with pores in it: small drops, steep and dark at their round end, running out the other way. */
function draw() {
  const r = rng(1926), cloud = noise(r, 9), swell = noise(r, 44), fine = noise(r, 250), h = new Float32Array(PX * PX), tone = new Float32Array(PX * PX).fill(1), out = new Uint8Array(PX * PX * 4), k = PX / TILE, m = PX - 1;
  for (let e = 0; e < h.length; e++) h[e] = 0.016 * cloud[e] + 0.008 * swell[e] + 0.0012 * fine[e];
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    if (r() < 0.06) { r(); continue; }
    const x0 = ((i + 0.5 * (j & 1) + 0.12 + 0.76 * r()) / CELLS) * PX, y0 = ((j + 0.12 + 0.76 * r()) / CELLS) * PX, big = 0.55 + 0.4 * r(), turn = (r() - 0.5) * 0.9, c = Math.cos(turn), s = Math.sin(turn), R = Math.ceil(0.42 * big * k);
    for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) {
      const u = (p * c + q * s) / k / big, v = (q * c - p * s) / k / big;          // mm, along the strap and across it
      const e = ((Math.round(y0) + q) & m) * PX + ((Math.round(x0) + p) & m), pit = Math.hypot(u > 0 ? u / 0.1 : u / 0.22, v / 0.14), lip = Math.hypot((u - 0.13) / 0.1, v / 0.15);
      if (pit < 1) { const d = soft(1 - pit); h[e] -= 0.026 * big * d; tone[e] = Math.min(tone[e], 1 - 0.4 * d); }
      if (lip < 1) h[e] += 0.008 * soft(1 - lip);
    }
  }
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const a = -(h[y * PX + ((x + 1) & m)] - h[y * PX + ((x - 1) & m)]) * k / 2, b = -(h[((y + 1) & m) * PX + x] - h[((y - 1) & m) * PX + x]) * k / 2, l = Math.hypot(a, b, 1), e = 4 * (y * PX + x);
    out[e] = 127.5 + (127 * a) / l; out[e + 1] = 127.5 + (127 * b) / l; out[e + 2] = 127.5 + 127 / l; out[e + 3] = 255 * tone[e >> 2];
  }
  return out;
}

/** The materials of one strap: { hide, lining, thread, sewn, hole, dispose }. Shade comes with the shapes, as their corners' color. */
export async function makeLeather(id, { M }) {
  const L = LEATHERS[id]; if (!L) throw new Error(`no leather called ${id}`);
  const own = [], keep = (x) => { own.push(x); return x; }, data = await kept('hamilton-cushion', 'leather', [1926, 6], () => draw());
  const pores = new Uint8Array(data.length); for (let i = 0; i < data.length; i += 4) { pores.fill(data[i + 3], i, i + 3); pores[i + 3] = 255; }
  const tone = keep(new THREE.DataTexture(pores, PX, PX)), tile = keep(new THREE.DataTexture(data, PX, PX));
  for (const t of [tone, tile]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = M.maxAniso || 8; t.needsUpdate = true; }
  // the thread's twist: two strands laid round each other, so slanting lines along it [R]. Its sheets count mm along and 0 to 1 across
  const ply = new Uint8Array(32 * 32 * 4); for (let i = 0; i < 1024; i++) { const q = Math.abs(Math.sin(((i % 32) / 32 + (i >> 5) / 32) * Math.PI)) ** 0.6; ply.set([255 * (0.36 + 0.64 * q), 255 * (0.3 + 0.7 * q), 255 * (0.32 + 0.68 * q), 255], 4 * i); }
  const twist = keep(new THREE.DataTexture(ply, 32, 32)); twist.wrapS = twist.wrapT = THREE.RepeatWrapping; twist.repeat.set(TILE / 0.42, TILE); twist.colorSpace = THREE.SRGBColorSpace; twist.generateMipmaps = true; twist.minFilter = THREE.LinearMipmapLinearFilter; twist.magFilter = THREE.LinearFilter; twist.anisotropy = M.maxAniso || 8; twist.needsUpdate = true;
  const skin = (color, depth, roughness, more = {}) => keep(even(new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, vertexColors: true, normalMap: depth ? tile : null, normalScale: new THREE.Vector2(depth, depth), ...more })));
  return {
    hide: skin(L.hide, L.grain, L.rough, { specularIntensity: 0.75, map: tone }), lining: skin(L.lining, 0.1, 0.9, { specularIntensity: 0.2 }),
    thread: skin(L.thread, 0, 0.62, { specularIntensity: 0.6, map: twist }), sewn: skin(L.sewn, 0, 0.7, { specularIntensity: 0.4, map: twist }),
    hole: keep(new THREE.MeshStandardMaterial({ color: 0x0d0b0a, metalness: 0, roughness: 0.95, side: THREE.DoubleSide })),
    dispose() { for (const x of own) x.dispose(); },
  };
}

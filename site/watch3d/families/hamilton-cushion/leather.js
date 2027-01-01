// The leather of the Hamilton Cushion's straps: soft calf with a small pebbled grain, black or brown, and its cream nubuck lining. The
// grain is made here as a tile of slopes that repeats. Coordinates on a hide are mm: along the piece, and across it.
// [R] colors off Hamilton's straight fronts (the strap under 6, in even light) and its back pictures; the grain off the same front at 32 px/mm.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { even } from '../heure-h/leathers.js';

export const LEATHERS = {
  black: { hide: 0x232224, thread: 0x1d1c1e, sewn: 0x3a3532, lining: 0xe2d2b0, rough: 0.5, grain: 0.5 },
  brown: { hide: 0x83492a, thread: 0x8a5a38, sewn: 0x8d7c5e, lining: 0xe2d2b0, rough: 0.47, grain: 0.36 },
};
export const TILE = 22;
const PX = 1024, CELLS = 46;                     // [R] pebbles a little under half a millimetre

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
/** RGBA: the slopes along and across, and in alpha a tone. Small drop-shaped pebbles, longer along the strap, some of them run together. */
function draw() {
  const r = rng(1926), bend = noise(r, 24), bend2 = noise(r, 24), cloud = noise(r, 9), fine = noise(r, 250), h = new Float32Array(PX * PX), out = new Uint8Array(PX * PX * 4);
  const U = CELLS, V = Math.round(CELLS * 1.25), P = Float32Array.from({ length: U * V * 3 }, () => r()), du = TILE / U, dv = TILE / V;
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const e = y * PX + x, u = (x / PX) * U + 0.6 * bend[e], v = (y / PX) * V + 0.6 * bend2[e], i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, top = 1;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
      const k = 3 * ((((j + q) % V) + V) % V * U + ((((i + p) % U) + U) % U)), dx = (i + p + 0.1 + 0.8 * P[k] - u) * du * 0.8, dy = (j + q + 0.1 + 0.8 * P[k + 1] - v) * dv, d = Math.hypot(dx, dy);
      if (d < a) { b = a; a = d; top = P[k + 2]; } else if (d < b) b = d;
    }
    const gap = b - a, mound = Math.min(1, gap / 0.16);
    h[e] = 0.03 * (0.45 + 0.55 * top) * soft(mound) + 0.012 * cloud[e] + 0.0022 * fine[e];
  }
  const k = PX / TILE / 2, m = PX - 1;
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const a = -(h[y * PX + ((x + 1) & m)] - h[y * PX + ((x - 1) & m)]) * k, b = -(h[((y + 1) & m) * PX + x] - h[((y - 1) & m) * PX + x]) * k, l = Math.hypot(a, b, 1), e = 4 * (y * PX + x);
    out[e] = 127.5 + (127 * a) / l; out[e + 1] = 127.5 + (127 * b) / l; out[e + 2] = 127.5 + 127 / l; out[e + 3] = 255;
  }
  return out;
}

/** The materials of one strap: { hide, lining, thread, sewn, hole, dispose }. Shade comes with the shapes, as their corners' color. */
export async function makeLeather(id, { M }) {
  const L = LEATHERS[id]; if (!L) throw new Error(`no leather called ${id}`);
  const own = [], keep = (x) => { own.push(x); return x; }, data = await kept('hamilton-cushion', 'leather', [1926, 2], () => draw());
  const tile = keep(new THREE.DataTexture(data, PX, PX)); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.generateMipmaps = true; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.magFilter = THREE.LinearFilter; tile.anisotropy = M.maxAniso || 8; tile.needsUpdate = true;
  const skin = (color, depth, roughness, more = {}) => keep(even(new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, vertexColors: true, normalMap: depth ? tile : null, normalScale: new THREE.Vector2(depth, depth), ...more })));
  return {
    hide: skin(L.hide, L.grain, L.rough, { specularIntensity: 0.75 }), lining: skin(L.lining, 0.1, 0.9, { specularIntensity: 0.2 }),
    thread: skin(L.thread, 0, 0.62, { specularIntensity: 0.6 }), sewn: skin(L.sewn, 0, 0.7, { specularIntensity: 0.4 }),
    hole: keep(new THREE.MeshStandardMaterial({ color: 0x0d0b0a, metalness: 0, roughness: 0.95, side: THREE.DoubleSide })),
    dispose() { for (const x of own) x.dispose(); },
  };
}

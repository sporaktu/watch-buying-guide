// Small textures worked out in code, that repeat without a seam: the pebble grain of moulded plastic and the flakes in car paint.
// Both hold a tilt (red, green) and are laid on a part from its three sides, so no part needs a drawing of its own. Seen from afar they even out by themselves.
import * as THREE from '../watch3d/vendor/three.module.js';

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function texture(data, n) { const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
/** From heights (in steps of one pixel) to tilts. */
export function tilts(h, w, ht, gain, wrapY = true) {
  const o = new Uint8Array(w * ht * 4);
  for (let y = 0; y < ht; y++) { const a = (wrapY ? (y + ht - 1) % ht : Math.max(0, y - 1)) * w, b = (wrapY ? (y + 1) % ht : Math.min(ht - 1, y + 1)) * w, c = y * w; for (let x = 0; x < w; x++) { const i = (c + x) * 4, dx = (h[c + (x + w - 1) % w] - h[c + (x + 1) % w]) * gain, dy = (h[a + x] - h[b + x]) * gain, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); o[i] = 127.5 + 127.5 * dx * l; o[i + 1] = 127.5 + 127.5 * dy * l; o[i + 2] = 127.5 + 127.5 * l; o[i + 3] = 255; } }
  return o;
}
/** Pebbles: soft domes of uneven size, packed close. One repeat holds about 24 of them each way. */
export function pebbles(n = 512) {
  const r = rng(77), h = new Float32Array(n * n), cell = n / 24;
  for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) {
    const cx = (i + 0.5 * (j & 1) + 0.5 + (r() - 0.5) * 0.7) * cell, cy = (j + 0.5 + (r() - 0.5) * 0.7) * cell, a = cell * (0.55 + 0.30 * r()), b = a * (0.75 + 0.3 * r()), t = r() * Math.PI, c = Math.cos(t), s = Math.sin(t), top = 0.7 + 0.3 * r(), m = Math.ceil(a);
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const u = (x * c + y * s) / a, v = (y * c - x * s) / b, q = 1 - u * u - v * v; if (q <= 0) continue; const k = ((Math.round(cy) + y + n) % n) * n + (Math.round(cx) + x + n) % n, z = top * Math.sqrt(q) * cell * 0.34; if (z > h[k]) h[k] = z; }
  }
  return texture(tilts(h, n, n, 0.5), n);
}
/** Flakes: small plates that overlap, each at its own tilt. About 5 pixels across. */
export function flakes(n = 1024) {
  const r = rng(4711), o = new Uint8Array(n * n * 4).fill(128), gauss = () => (r() + r() + r() - 1.5) / 1.5;
  for (let k = 0; k < n * n / 11; k++) {
    const cx = (r() * n) | 0, cy = (r() * n) | 0, a = 1.6 + 1.9 * r(), u = 127.5 + 120 * gauss(), v = 127.5 + 120 * gauss(), m = Math.ceil(a);
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) if (Math.abs(x) + Math.abs(y) * 0.8 < a * 1.15) { const i = (((cy + y + n) % n) * n + (cx + x + n) % n) * 4; o[i] = u; o[i + 1] = v; }
  }
  return texture(o, n);
}
/** The shader's side of it. */
export const GRAIN = `
varying vec3 vPlainN; uniform sampler2D grainMap; uniform float grainTile, grainTilt;
vec3 grainAt(vec3 p, float tile) { vec3 w = pow(abs(normalize(vPlainN)), vec3(6.0)); w /= w.x + w.y + w.z; p /= tile; vec2 a = texture2D(grainMap, p.zy).xy * 2.0 - 1.0, b = texture2D(grainMap, p.xz).xy * 2.0 - 1.0, c = texture2D(grainMap, p.xy).xy * 2.0 - 1.0; return vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z; }
`;

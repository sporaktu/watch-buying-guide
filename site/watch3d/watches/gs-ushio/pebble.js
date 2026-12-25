// The fine pebbled skin of this watch's lume, seen on every close picture: LumiBrite laid thick and left slightly rough.
// One small normal map for the hands (hands.js) and the markers (dial.js), so the two read as the same stuff.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';

export const PEBBLE_MM = 2.4;   // one tile of the map, in mm: its surface coordinates are mm / PEBBLE_MM

/** A tiling normal map of soft bumps about 0.12 mm across. seed only shifts where the bumps lie. */
export function pebbleMap(seed = 5) {
  const n = 256, r = rng(seed), h = new Float32Array(n * n);
  for (let k = 0; k < 900; k++) {
    const cx = r() * n, cy = r() * n, s = 5 + 5 * r(), a = 0.5 + 0.5 * r();
    for (let y = Math.floor(cy - 2 * s); y <= cy + 2 * s; y++) for (let x = Math.floor(cx - 2 * s); x <= cx + 2 * s; x++) {
      const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (s * s);
      if (d2 < 4) h[((y + n) % n) * n + ((x + n) % n)] += a * Math.exp(-2 * d2);
    }
  }
  const px = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1), l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    px[i] = 127.5 - 127.5 * dx / l; px[i + 1] = 127.5 - 127.5 * dy / l; px[i + 2] = 127.5 + 127.5 / l; px[i + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** A lume of this watch with that skin. */
export function pebbled(lume, map, strength = 0.35) {
  const m = lume.clone();
  m.normalMap = map; m.normalScale = new THREE.Vector2(strength, strength);
  return m;
}

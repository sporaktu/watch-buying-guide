// Tudor's black rubber: matt, a soft even grain, never quite black.
import * as THREE from '../../vendor/three.module.js';

/** A small tile of soft noise for a bump map, so that matt black does not look like plastic film. */
function grain() {
  const n = 128, data = new Uint8Array(n * n * 4);
  let a = 7939;
  const raw = Float32Array.from({ length: n * n }, () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0;
    for (const [dx, dy, w] of [[0, 0, 0.4], [1, 0, 0.15], [n - 1, 0, 0.15], [0, 1, 0.15], [0, n - 1, 0.15]]) v += w * raw[((y + dy) % n) * n + (x + dx) % n];
    data.set([v * 255, v * 255, v * 255, 255], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export const GRAIN = 5;       // mm covered by one tile

/** A new material each time, for the strap that wears it to free. TRICK: a little light of its own, dark at night like the room: the
 *  stage's tone mapping crushes near-black, and Tudor's pictures show the band at 27 of 255, not 0. */
export function makeRubber() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x1c1d1d, metalness: 0, roughness: 0.8, specularIntensity: 0.4, vertexColors: true, bumpMap: grain(), bumpScale: 0.35, emissive: new THREE.Color(0.012, 0.012, 0.012) });
  m.name = 'rubber';
  return m;
}

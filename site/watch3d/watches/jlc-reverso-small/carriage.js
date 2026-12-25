// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
export async function buildCarriage({ M, F, D, S, B }) {
  const group = new THREE.Group(), box = (name, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.name = name; o.position.set(x, y, z); group.add(o); return o; };
  box('carriage plate', F.brushed, 0, 0, -0.9, 20, 26.5, 1.4); for (const s of [1, -1]) box('lug block', F.bright, 0, s * 13.5, 1, 19, 1.8, 4);
  return { group };
}

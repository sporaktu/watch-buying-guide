// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
export async function buildCase({ M, F, D, S, B }) {
  const group = new THREE.Group(), box = (name, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.name = name; o.position.set(x, y, z); group.add(o); return o; };
  box('case body', F.bright, 0, 0, -1.4, 2 * D.halfW - 0.6, 2 * D.halfL, 3);
  return { group };
}

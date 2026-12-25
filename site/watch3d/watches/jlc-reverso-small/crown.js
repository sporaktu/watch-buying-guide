// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
export async function buildCrown({ M, F, D, S, B }) {
  const group = new THREE.Group(), box = (name, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.name = name; o.position.set(x, y, z); group.add(o); return o; };
  box('crown body', F.bright, 11.6, 0, 0, 2, 4.2, 4.2);
  return { group };
}

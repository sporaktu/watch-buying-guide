// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
export async function buildBuckle({ M, F, D, S, B }) {
  const group = new THREE.Group(), box = (name, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.name = name; o.position.set(x, y, z); group.add(o); return o; };
  box('buckle frame', F.bright, 0, 0, -44, 18, 12, 2);
  return { group };
}

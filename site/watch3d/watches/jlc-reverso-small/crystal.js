// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
export async function buildCrystal({ M, F, D, S, B }) {
  const group = new THREE.Group(), box = (name, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.name = name; o.position.set(x, y, z); group.add(o); return o; };
  box('crystal top', M.crystal, 0, 0, 2.2, 14.6, 18.3, 0.7);
  return { group };
}

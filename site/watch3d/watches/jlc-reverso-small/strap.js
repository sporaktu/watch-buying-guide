// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
export async function buildStrap({ M, F, D, S, B }) {
  const group = new THREE.Group(), box = (name, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.name = name; o.position.set(x, y, z); group.add(o); return o; };
  box('strap-short, top', M.dark, 0, 19, -4, 15, 8, 3); box('strap-long, top', M.dark, 0, -19, -4, 15, 8, 3);
  return { group };
}

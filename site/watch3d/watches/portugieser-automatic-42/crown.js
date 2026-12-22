// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildCrown({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  add(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX2 - D.crownX0, 26).rotateZ(Math.PI / 2), M.polished, 'crown', (D.crownX0 + D.crownX2) / 2, 0, D.crownZ);
  return { group };
}

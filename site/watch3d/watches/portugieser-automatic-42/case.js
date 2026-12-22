// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildCase({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  const tube = (r0, r1, z0, z1) => new THREE.LatheGeometry([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]].map(p => new THREE.Vector2(...p)), 96).rotateX(Math.PI / 2);
  add(tube(19.6, D.bandR, 0, D.bandTop), M.satin, 'band'); add(tube(D.bezelInnerR, D.bezelR, D.bezelZ0, D.bezelTop), M.polished, 'bezel');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) add(new THREE.BoxGeometry(2.4, 9, 3).rotateX(sy * -0.5), M.polished, 'lug', sx * 12.3, sy * 21.5, 1.4);
  return { group };
}

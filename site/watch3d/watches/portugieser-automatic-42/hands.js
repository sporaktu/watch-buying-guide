// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildHands({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  const hand = (name, L, w, z, x = 0) => { const g = new THREE.Group(); g.name = name; g.position.set(x, 0, 0); const m = new THREE.Mesh(new THREE.BoxGeometry(w, L, 0.2).translate(0, L / 2, z - 0.1), F[model.hands]); m.name = name; g.add(m); group.add(g); return g; };
  hand('hour', D.hourLen, 1.2, D.hourZ).rotation.z = 0.9; hand('minute', D.minuteLen, 0.9, D.minuteZ).rotation.z = -0.9;
  hand('small seconds', 4.6, 0.4, D.subHandZ, -D.subX); hand('power reserve', 4.6, 0.4, D.subHandZ, D.subX);
  return { group };
}

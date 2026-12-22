// PLACEHOLDER: replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBack({ M, F, report }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(D.backR, D.backR, -D.backZ, 64), M.brushed); m.rotation.x = Math.PI / 2; m.position.z = D.backZ / 2; group.add(m);
  return { group };
}

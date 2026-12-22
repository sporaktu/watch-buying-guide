// Placeholder: a plain disc.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildBack({ M }) {
  const group = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(D.backR, D.backR, D.underZ - D.backZ, 96), M.polished);
  body.rotation.x = Math.PI / 2; body.position.z = (D.underZ + D.backZ) / 2; group.add(body);
  return { group };
}

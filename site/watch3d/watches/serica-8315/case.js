// Placeholder: the mid-case as a plain block of the right size.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildCase({ M }) {
  const group = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(D.caseR, D.caseR, D.caseTop - D.underZ, 96), M.polished);
  body.rotation.x = Math.PI / 2; body.position.z = (D.caseTop + D.underZ) / 2; group.add(body);
  return { group };
}

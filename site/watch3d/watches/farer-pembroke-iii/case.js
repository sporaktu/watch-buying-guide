// PLACEHOLDER: a stand-in so the watch loads while this part is being built. Replace the whole file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildCase({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const m = new THREE.Mesh(new THREE.CylinderGeometry(D.caseR, D.caseR, D.caseTop, 64), M.brushed);
  m.rotation.x = Math.PI / 2; m.position.z = D.caseTop / 2; group.add(m);
  report.warnings.push('case: placeholder');
  return { group };
}

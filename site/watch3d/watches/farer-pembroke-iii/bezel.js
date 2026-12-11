// PLACEHOLDER: a stand-in so the watch loads while this part is being built. Replace the whole file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildBezel({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const m = new THREE.Mesh(new THREE.CylinderGeometry(D.bezelTopR1, D.toothR, D.bezelTop - D.bezelZ0, 64, 1, true), M.brushed);
  m.rotation.x = Math.PI / 2; m.position.z = (D.bezelTop + D.bezelZ0) / 2; group.add(m);
  report.warnings.push('bezel: placeholder');
  return { group };
}

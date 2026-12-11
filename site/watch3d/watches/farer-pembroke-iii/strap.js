// PLACEHOLDER: a stand-in so the watch loads while this part is being built. Replace the whole file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { solveStrap, STRAPS } from './band.js';
export async function buildStrap({ M, F, renderer, frozen, report, look }) {
  const group = new THREE.Group();
  group.name = 'strap';
  const S = solveStrap(STRAPS[look]);
  const pts = [];
  for (let u = 0; u <= 2 * S.half; u += 1) { const [y, z] = S.at(u, 0); pts.push(new THREE.Vector3(0, y, z)); }
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x223344 })));
  report.warnings.push('strap: placeholder');
  return { group };
}

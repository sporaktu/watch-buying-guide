// PLACEHOLDER: a stand-in so the watch loads while this part is being built. Replace the whole file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { solveStrap, STRAPS } from './band.js';
export async function buildBuckle({ M, F, renderer, frozen, report, look }) {
  const group = new THREE.Group();
  group.name = 'buckle';
  const S = solveStrap(STRAPS[look]);
  const m = new THREE.Mesh(new THREE.BoxGeometry(20, 2, 2), M.brushed);
  m.position.set(0, S.buckle.P[0], S.buckle.P[1]); group.add(m);
  report.warnings.push('buckle: placeholder');
  return { group };
}

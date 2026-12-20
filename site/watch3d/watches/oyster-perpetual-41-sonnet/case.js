// PLACEHOLDER: a disc the size of the case, so the watch loads while the real part is written. The real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ M }) {
  const group = new THREE.Group();
  group.name = 'case';
  // One run of [radius, height] points round the cross-section, anticlockwise with the radius to the right.
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}

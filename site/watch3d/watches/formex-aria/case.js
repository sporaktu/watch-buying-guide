import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// placeholder: a disc of the part's size
export async function buildCase({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, D.caseTop], [0, D.caseTop]]]), F.ti));
  return { group };
}

// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[15.5, 0], [D.caseR, 0], [D.caseR, D.caseTop], [16, D.caseTop]]]), M.brushed));
  return { group };
}

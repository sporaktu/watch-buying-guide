// placeholder
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.caseUnder], [D.caseUnderR, D.caseUnder], [D.caseUnderR, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}

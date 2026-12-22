import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildCase({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[15.2, D.caseUnder], [D.caseX, D.caseUnder]], [[D.caseX, D.caseUnder], [D.caseX, D.caseTop]], [[D.caseX, D.caseTop], [15.2, D.caseTop]]]), F.brushed));
  return { group };
}

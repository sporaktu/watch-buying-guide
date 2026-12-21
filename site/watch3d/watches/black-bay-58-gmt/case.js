// PLACEHOLDER: a plain mid-case. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[15.4, 0], [D.caseR, 0]], [[D.caseR, 0], [D.caseR, D.caseTop]], [[D.caseR, D.caseTop], [15.6, D.caseTop]]]), M.polished));
  return { group };
}

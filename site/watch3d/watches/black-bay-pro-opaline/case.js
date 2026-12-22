// Placeholder, replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[1e-4, 0], [D.caseR, 0]], [[D.caseR, 0], [D.caseR, D.caseTop]], [[D.caseR, D.caseTop], [1e-4, D.caseTop]]]), M.brushed));
  return { group };
}

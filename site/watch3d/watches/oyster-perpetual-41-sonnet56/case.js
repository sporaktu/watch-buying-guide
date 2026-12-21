import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Placeholder.
export async function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.caseBottom], [D.caseR, D.caseBottom], [D.caseR, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}

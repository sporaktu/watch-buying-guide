import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Placeholder: a plain disc of the part's size.
export async function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}

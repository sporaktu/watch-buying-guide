import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// PLACEHOLDER: a plain disc of the right size, until the part is built.
export async function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, D.caseTopZ], [0, D.caseTopZ]]]), M.brushed));
  return { group };
}

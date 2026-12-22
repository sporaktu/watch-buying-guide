// PLACEHOLDER: a plain solid of the part's size, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}

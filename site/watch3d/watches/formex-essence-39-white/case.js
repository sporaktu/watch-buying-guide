// Placeholder: a disc of the part's size.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseHalf, 0], [D.caseHalf, D.shoulderZ], [0, D.shoulderZ]]]), M.brushed));
  return { group };
}

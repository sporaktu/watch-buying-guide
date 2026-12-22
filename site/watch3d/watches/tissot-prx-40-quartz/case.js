// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [19.9, 0], [19.9, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}

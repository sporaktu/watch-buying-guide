import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildCrown({ M, F, D }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[2, 0], [2, 0.1], [0, 0.1]]]), F.steel));
  return { group };
}

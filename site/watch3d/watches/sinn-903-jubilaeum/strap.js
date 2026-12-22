import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
// PLACEHOLDER
export function buildStrap({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, -30], [2, -30], [2, -29], [0, -29]]]), F.black));
  return { group };
}

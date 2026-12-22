import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
// PLACEHOLDER
export function buildBuckle({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, -33], [2, -33], [2, -32], [0, -32]]]), F.tiPolished));
  return { group };
}

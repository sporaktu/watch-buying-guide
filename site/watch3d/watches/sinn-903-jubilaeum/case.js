import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
// PLACEHOLDER
export function buildCase({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.bandR, 0], [D.bandR, D.bandTop], [0, D.bandTop]]]), F.tiPolished));
  return { group };
}

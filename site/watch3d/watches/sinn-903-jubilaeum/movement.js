import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
// PLACEHOLDER
export function buildMovement({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bridgeZ], [D.movementR, D.bridgeZ], [D.movementR, D.movementTopZ-0.5], [0, D.movementTopZ-0.5]]]), F.rhodium));
  return { group };
}

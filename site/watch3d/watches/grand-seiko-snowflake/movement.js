// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildMovement({ F }) {
  const group = new THREE.Group();
  group.name = 'movement';
  group.add(new THREE.Mesh(lathe([[[0, D.bridgeZ], [D.movementR, D.bridgeZ], [D.movementR, D.dialZ-1], [0, D.dialZ-1]]]), F.plate));
  return { group };
}

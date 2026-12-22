// Placeholder: a plain disc of the right size, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildMovement({ M, F }) {
  const group = new THREE.Group();
  group.name = 'movement';
  group.add(new THREE.Mesh(lathe([[[0, D.movementLow], [D.movementR - 2.2, D.movementLow]], [[D.movementR - 2.2, D.movementLow], [D.movementR - 2.2, D.movementTop]], [[D.movementR - 2.2, D.movementTop], [0, D.movementTop]]]), M.brushed));
  return { group };
}

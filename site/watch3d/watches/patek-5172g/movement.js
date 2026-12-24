// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildMovement({ M, F, D, S, look }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.movementZ - D.movementH], [D.movementR, D.movementZ - D.movementH], [D.movementR, D.movementZ], [0, D.movementZ]]]), M.brushed));
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildMovement({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.moveZ0], [D.moveR, D.moveZ0]], [[D.moveR, D.moveZ0], [D.moveR, D.moveZ1]]]), F.pinkBrushed));
  return { group };
}

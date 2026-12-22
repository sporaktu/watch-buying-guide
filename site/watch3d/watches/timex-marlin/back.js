import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildBack({ M, F, D }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.satinR, D.backZ], [D.backR, D.backFace(D.backR)], [D.backR, 0], [0, 0]]]), F.steelBack));
  return { group };
}

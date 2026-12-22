import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildBezel({ M, F, D }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.lipR, D.lipZ - 0.3], [D.lipR, D.lipZ + 0.2], [D.dialR, D.lipZ + 0.2]]]), F.steel));
  return { group };
}

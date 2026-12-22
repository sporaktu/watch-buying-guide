import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildCase({ M, F, D }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.footR, 0], [D.creaseR, D.creaseZ], [D.girdleR, D.girdleZ], [D.lipR, D.lipZ], [D.dialR, D.lipZ]]]), F.steel));
  return { group };
}

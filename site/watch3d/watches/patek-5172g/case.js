// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildCase({ M, F, D, S, look }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, 5.96], [0, 5.96]]]), F.gold));
  return { group };
}

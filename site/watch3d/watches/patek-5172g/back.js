// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildBack({ M, F, D, S, look }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [19.1, D.backZ], [19.1, -0.6], [0, -0.6]]]), F.gold));
  return { group };
}

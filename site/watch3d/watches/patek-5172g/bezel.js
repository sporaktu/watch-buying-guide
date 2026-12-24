// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildBezel({ M, F, D, S, look }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 6.05], [D.bezelR, 6.05], [D.bezelR, 6.3], [0, 6.3]]]), F.gold));
  return { group };
}

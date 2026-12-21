// Placeholder: a plain disc where this part will be.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([[[0, 5.95], [19.2, 5.95]], [[19.2, 5.95], [19.2, 6.1]], [[19.2, 6.1], [0, 6.1]]]), M.polished));
  return { group };
}

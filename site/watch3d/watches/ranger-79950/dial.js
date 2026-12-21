// Placeholder: a plain disc where this part will be.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildDial({ M }) {
  const group = new THREE.Group();
  group.name = 'dial';
  group.add(new THREE.Mesh(lathe([[[0, 6.12], [15.25, 6.12]], [[15.25, 6.12], [15.25, 6.2]], [[15.25, 6.2], [0, 6.2]]]), M.lume));
  return { group };
}

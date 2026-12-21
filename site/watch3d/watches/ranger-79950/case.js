// Placeholder: a plain disc where this part will be.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildCase({ M }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(new THREE.Mesh(lathe([[[0, 0], [19.5, 0]], [[19.5, 0], [19.5, 5.9]], [[19.5, 5.9], [0, 5.9]]]), M.brushed));
  return { group };
}

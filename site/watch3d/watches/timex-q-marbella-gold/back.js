// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBack({ gold }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR, D.backZ], [D.backR, 0], [0, 0]]]), gold.polished));
  return { group };
}

// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 3.98], [18.5, 3.98], [18.5, 4.02], [0, 4.02]]]), F.mirror));
  return { group };
}

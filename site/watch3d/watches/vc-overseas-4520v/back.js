import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, BACK } from './dims.js';

export async function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [BACK.ringR, D.backZ], [BACK.ringR, 0.2], [0, 0.2]]]), M.brushed));
  return { group };
}

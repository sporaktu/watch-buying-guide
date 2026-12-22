// placeholder
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildStrap({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.BoxGeometry(18, 40, 3), F.leather));
  return { group };
}

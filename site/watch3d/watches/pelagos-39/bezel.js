import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ F }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([[[0, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, 6.5], [0, 6.5]]]), F.ceramic));
  return { group };
}

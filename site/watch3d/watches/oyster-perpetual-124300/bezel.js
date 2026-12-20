import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([[[D.bezelInnerR, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelTop], [D.bezelInnerR, D.bezelTop]]]), M.polished));
  return { group };
}

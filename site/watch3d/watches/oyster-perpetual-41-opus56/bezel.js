import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelInnerR, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelCrestR, D.bezelTop], [D.bezelInnerR, D.bezelTop], [D.bezelInnerR, D.bezelZ0]]]), F.bezel));
  return { group };
}

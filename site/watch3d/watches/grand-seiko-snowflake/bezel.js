// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ F }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([[[0, D.dialZ-1], [D.bezelR, D.dialZ-1], [D.bezelR, D.dialZ-0.4], [0, D.dialZ-0.4]]]), F.tiMirror));
  return { group };
}

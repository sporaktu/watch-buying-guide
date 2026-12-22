// placeholder
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildDial({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.dialUnder], [D.dialR, D.dialUnder], [D.dialR, D.dialZ], [0, D.dialZ]]]), F.dial));
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildDial({ V }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.rehautR, D.dialZ], [0, D.dialZ]]]), new THREE.MeshStandardMaterial({ color: V.dial.base })));
  return { group };
}

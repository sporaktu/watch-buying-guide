// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBack({ F, M }) {
  const group = new THREE.Group();
  const back = new THREE.Group(); back.rotation.y = Math.PI; group.add(back); back.add(new THREE.Mesh(lathe([[[D.backR, 0], [D.backRingR, -D.backRimZ]], [[D.backRingR, -D.backRimZ], [D.backGlassR, -D.backZ]]]), F.polished));
  return { group };
}

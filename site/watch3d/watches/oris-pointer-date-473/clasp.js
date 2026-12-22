// placeholder
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildClasp({ M, F }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(14.6, 11.4, 2.5), M.brushed); m.position.set(0, 0, -51); group.add(m);
  return { group };
}

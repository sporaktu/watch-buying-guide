// PLACEHOLDER: a plain shape of the right size, so that the watch loads. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildBack({ S }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.RingGeometry(D.backWinR, D.backFlatR, 96).rotateY(Math.PI).translate(0, 0, D.backZ), S.satin));
  return { group };
}

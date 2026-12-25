// PLACEHOLDER: a plain shape of the right size, so that the watch loads. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildDial({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(D.dialR, D.dialR, 0.4, 96).rotateX(Math.PI / 2).translate(0, 0, D.dialZ - 0.2), F.silver));
  return { group };
}

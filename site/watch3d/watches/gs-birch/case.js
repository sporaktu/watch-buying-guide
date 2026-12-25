// PLACEHOLDER: a plain shape of the right size, so that the watch loads. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildCase({ S }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(D.caseR, D.caseR, D.collarZ, 96).rotateX(Math.PI / 2).translate(0, 0, D.collarZ / 2), S.brushed));
  return { group };
}

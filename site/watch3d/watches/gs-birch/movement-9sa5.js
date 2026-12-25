// PLACEHOLDER: a plain shape of the right size, so that the watch loads. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D, MOVE, moveZ1 } from './dims.js';
export async function build9SA5({ S }) {
  const group = new THREE.Group(), r = MOVE['9SA5'].d / 2, z1 = moveZ1('9SA5');
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(r, r, z1 - D.moveZ0, 96).rotateX(Math.PI / 2).translate(0, 0, (z1 + D.moveZ0) / 2), S.satin);
  rotor.name = 'rotor';
  group.add(rotor);
  return { group, spin() {} };
}

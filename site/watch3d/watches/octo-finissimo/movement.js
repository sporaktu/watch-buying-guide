// PLACEHOLDER, to be replaced by the movement builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildMovement({ F }) {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(D.moveR, 96), F.brushed);
  m.rotation.x = Math.PI; m.position.z = D.moveZ0; g.add(m);
  return { group: g };
}

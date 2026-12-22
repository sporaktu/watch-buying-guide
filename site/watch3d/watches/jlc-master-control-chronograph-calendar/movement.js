// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildMovement({ F }) {
  const group = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(D.movementR + 1.6, 96), F.satin); m.rotation.y = Math.PI; m.position.z = D.bridgeZ; group.add(m);
  return { group };
}

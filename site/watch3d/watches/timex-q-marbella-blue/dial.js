import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

// PLACEHOLDER
export async function buildDial({ F }) {
  const group = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(D.ringOut, 96), F.ring);
  disc.position.z = D.topZ + 0.1; group.add(disc);
  return { group };
}

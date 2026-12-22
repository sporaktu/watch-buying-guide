// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildDial({ F }) {
  const group = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 96), F.wall);
  m.position.z = D.dialZ + 0.05; group.add(m);
  return { group };
}

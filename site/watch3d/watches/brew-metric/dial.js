// PLACEHOLDER: a plain dial, until its builder writes it.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildDial({ F }) {
  const group = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(D.ringOut, 96), F.dial); m.position.z = D.dialZ; group.add(m);
  return { group };
}

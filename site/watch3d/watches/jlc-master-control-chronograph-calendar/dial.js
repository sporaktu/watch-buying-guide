// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildDial({ F }) {
  const group = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(D.rehautLowR + 0.1, 128), F.dial); m.position.z = D.dialZ; group.add(m);
  return { group };
}

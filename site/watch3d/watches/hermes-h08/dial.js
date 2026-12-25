// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildDial({ face }) {
  const group = new THREE.Group(), g = new THREE.CircleGeometry(D.dialR, 96); g.translate(0, 0, D.dialZ);
  group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: face.field, roughness: 0.6 })));
  return { group };
}

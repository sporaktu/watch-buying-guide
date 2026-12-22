// Placeholder: a plain disc.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { COL } from './finish.js';
export function buildDial() {
  const group = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(D.rehautR, 96), new THREE.MeshPhysicalMaterial({ color: COL.dial, roughness: 0.3 }));
  disc.position.z = D.dialZ; group.add(disc);
  return { group };
}

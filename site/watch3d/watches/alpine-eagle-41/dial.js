// Stand-in. Replaced by the dial's builder.
import * as THREE from '../../vendor/three.module.js';
import { D, } from './dims.js';
export async function buildDial() {
  const group = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 90), new THREE.MeshStandardMaterial({ color: 0x24406f, roughness: 0.5, metalness: 0.3 })); m.position.z = D.dialZ; group.add(m); return { group };
}

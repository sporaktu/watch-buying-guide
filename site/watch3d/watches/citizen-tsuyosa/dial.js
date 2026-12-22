// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildDial({ F, M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.CircleGeometry(D.rehautR, 96).translate(0, 0, D.dialZ), new THREE.MeshStandardMaterial({ color: 0x97c4ca, roughness: 0.5 })));
  return { group };
}

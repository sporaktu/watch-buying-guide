// PLACEHOLDER: replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildDial({ M, F, report }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 64), new THREE.MeshStandardMaterial({ color: 0x00294a, metalness: 0.3, roughness: 0.6 })); m.position.z = D.dialZ; group.add(m);
  return { group };
}

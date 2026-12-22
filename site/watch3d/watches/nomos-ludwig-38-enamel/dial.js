// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
export function buildDial({ F, D }) {
  const group = new THREE.Group(); group.name = 'dial';
  group.add(new THREE.Mesh(flatRing(0.001, D.dialR, D.dialTop), new THREE.MeshPhysicalMaterial({ color: F.COL.dial, roughness: 0.3, clearcoat: 1 })));
  return { group };
}

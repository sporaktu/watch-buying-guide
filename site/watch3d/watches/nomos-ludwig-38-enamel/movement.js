// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
export function buildMovement({ F, D }) {
  const group = new THREE.Group(); group.name = 'movement';
  group.add(new THREE.Mesh(flatRing(0.001, D.moveR, D.moveBottom, { down: true }), F.rhodium));
  return { group };
}

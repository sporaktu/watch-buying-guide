// Placeholder: the main plate as a disc.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildMovement({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(flatRing(0.01, D.movementR, D.bridgeZ, { down: true }), M.brushed));
  return { group, spin() {} };
}

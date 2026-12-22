// PLACEHOLDER: a plain disc, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildMovement({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(flatRing(0.01, D.moveR, D.moveZ0, { down: true }), M.satin));
  return { group };
}

// PLACEHOLDER: a plain disc. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(flatRing(0, D.backR, D.backStepZ, { down: true }), M.satin));
  return { group };
}

// PLACEHOLDER: a centre cap. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildHands({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(flatRing(0, 1.5, D.capZ), F.gilt));
  return { group };
}

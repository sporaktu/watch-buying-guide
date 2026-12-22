// Placeholder: a plain plate.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildFront({ F }) {
  const group = new THREE.Group(); group.name = 'calibre front';
  group.add(new THREE.Mesh(flatRing(0.01, D.moveR - 0.3, 5.9, { tile: 9 }), F.bridge));
  return { group };
}

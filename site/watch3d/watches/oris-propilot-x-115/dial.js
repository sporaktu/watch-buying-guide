// Placeholder: the dial's outer ring.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildDial({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(flatRing(14.8, D.dialR, D.dialZ, { tile: 9 }), F.dial));
  return { group };
}

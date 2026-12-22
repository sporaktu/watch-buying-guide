// Placeholder: a plain plate. Drawn as seen from the back: +z toward the viewer, z = 0 the bridges' face.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildRear({ F }) {
  const group = new THREE.Group(); group.name = 'calibre back';
  group.rotation.y = Math.PI; group.position.z = D.bridgeZ;
  group.add(new THREE.Mesh(flatRing(0.01, D.moveR - 0.3, 0, { tile: 9 }), F.bridge));
  return { group };
}

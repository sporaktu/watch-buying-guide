// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildBack({ F, look }) {
  const group = new THREE.Group(), g = new THREE.RingGeometry(D.windowR, D.plateX, 96); g.rotateY(Math.PI); g.translate(0, 0, D.plateZ);
  group.add(new THREE.Mesh(g, F.plates[look.plate].satin));
  return { group };
}

// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildMovement({ M }) {
  const group = new THREE.Group(), g = new THREE.CylinderGeometry(D.mvR, D.mvR, D.mvZ1 - D.mvZ0, 96); g.rotateX(Math.PI / 2); g.translate(0, 0, (D.mvZ0 + D.mvZ1) / 2);
  group.add(new THREE.Mesh(g, M.rhodium));
  return { group, spin() {} };
}

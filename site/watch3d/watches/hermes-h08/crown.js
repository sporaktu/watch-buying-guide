// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildCrown({ F, look }) {
  const group = new THREE.Group(), g = new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0 + 0.6, 48);
  g.rotateZ(Math.PI / 2); g.translate((D.crownX0 + D.crownX1) / 2 - 0.3, 0, D.crownZ);
  group.add(new THREE.Mesh(g, F.crowns[look.crown].body));
  return { group };
}

// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
export function buildCrown({ F, D }) {
  const group = new THREE.Group(); group.name = 'crown';
  const m = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 48).rotateZ(Math.PI / 2), F.steel); m.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); group.add(m);
  return { group };
}

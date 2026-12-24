// Placeholder.
import * as THREE from '../../vendor/three.module.js';

export function buildCrown({ F, D }) {
  const group = new THREE.Group(); group.name = 'crown';
  const m = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, 2, 48), F.gold); m.rotation.z = Math.PI / 2; m.position.set(20.6, 0, D.crownZ); group.add(m);
  return { group };
}

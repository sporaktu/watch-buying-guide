// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
export function buildBuckle({ F, S }) {
  const group = new THREE.Group(); group.name = 'buckle';
  const q = S.loop(S.uP), m = new THREE.Mesh(new THREE.BoxGeometry(19, 2, 2), F.steel); m.position.set(0, ...q.P); group.add(m);
  return { group };
}

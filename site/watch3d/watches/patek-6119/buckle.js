// Placeholder.
import * as THREE from '../../vendor/three.module.js';

export function buildBuckle({ F, S }) {
  const group = new THREE.Group(); group.name = 'buckle';
  const q = S.shortLine(S.uP + 6), m = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 2), F.gold); m.position.set(0, q.P[0], q.P[1] - 2); group.add(m);
  return { group };
}

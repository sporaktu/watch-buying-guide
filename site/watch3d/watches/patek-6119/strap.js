// Placeholder.
import * as THREE from '../../vendor/three.module.js';

export function buildStrap({ F, S }) {
  const group = new THREE.Group(); group.name = 'strap';
  for (let u = 2; u < 2 * S.half; u += 2) { const q = S.loop(u), m = new THREE.Mesh(new THREE.BoxGeometry(18, 2, 2), F.dark); m.position.set(0, q.P[0], q.P[1]); m.rotation.x = Math.atan2(q.T[1], q.T[0]); m.name = u < S.half ? 'strap short, leather' : 'strap long, leather'; group.add(m); }
  return { group };
}

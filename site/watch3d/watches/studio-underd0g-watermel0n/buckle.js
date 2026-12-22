// PLACEHOLDER: a plain body of the right size, until the real part replaces it.
import * as THREE from '../../vendor/three.module.js';

export function buildBuckle({ F, S }) {
  const group = new THREE.Group(), q = S.loop(S.uP);
  const m = new THREE.Mesh(new THREE.BoxGeometry(20, 2, 2), F.steel); m.position.set(0, q.P[0], q.P[1]); group.add(m);
  return { group };
}

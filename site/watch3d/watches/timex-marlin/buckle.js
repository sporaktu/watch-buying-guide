import * as THREE from '../../vendor/three.module.js';

export async function buildBuckle({ F, S }) {
  const group = new THREE.Group(), q = S.loop(S.uP + 9), m = new THREE.Mesh(new THREE.BoxGeometry(20, 19, 2), F.steel);
  m.position.set(0, q.P[0] + q.N[0] * 4, q.P[1] + q.N[1] * 4); group.add(m);
  return { group };
}

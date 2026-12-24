// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildClasp({ M, F, D, S, look }) {
  const group = new THREE.Group();
  const p = S.loop(S.uPin).P, m = new THREE.Mesh(new THREE.BoxGeometry(18.7, 18.7, 1.2), F.gold); m.position.set(0, p[0], p[1] - 4); group.add(m);
  return { group };
}

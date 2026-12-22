// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
export function buildCase({ F, D }) {
  const group = new THREE.Group(); group.name = 'case';
  group.add(new THREE.Mesh(lathe([[...D.bowl].reverse()]), F.steel));
  for (const x of [-1, 1]) for (const y of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(D.lugOut - D.lugIn, 8, 2), F.steel); m.position.set(x * (D.lugIn + D.lugOut) / 2, y * 19.6, 0.6); group.add(m); }
  return { group };
}

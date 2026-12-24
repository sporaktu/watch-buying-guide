// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export function buildCase({ F, D }) {
  const group = new THREE.Group(); group.name = 'case';
  group.add(new THREE.Mesh(lathe([[[18.4, 0], [D.caseR, 0], [D.caseR, D.bandTop], [18.4, D.bandTop], [18.4, 0]]]), F.gold));
  return { group };
}

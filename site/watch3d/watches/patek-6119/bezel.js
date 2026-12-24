// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export function buildBezel({ F, D }) {
  const group = new THREE.Group(); group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([[[D.railR1, D.seam0], [D.caseR, D.seam0], [D.caseR, D.flangeTop], [D.railR1, D.flangeTop], [D.railR1, D.seam0]]]), F.gold));
  return { group };
}

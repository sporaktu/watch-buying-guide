// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildCase({ F, M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.lowerR, 0], [D.lowerR, D.flankZ]], [[D.lowerR, D.flankZ], [D.caseR, D.flankZ]], [[D.caseR, D.flankZ], [D.caseR, D.topZ]], [[D.caseR, D.topZ], [D.grooveR, D.topZ]]]), F.brushed));
  return { group };
}

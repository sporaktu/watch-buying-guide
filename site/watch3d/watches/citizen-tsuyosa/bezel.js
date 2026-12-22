// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBezel({ F, M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.grooveR, D.topZ], [D.grooveR, D.bezelZ0]], [[D.bezelR, D.bezelZ0], [D.bezelR, D.bezelWideZ]], [[D.bezelR, D.bezelWideZ], [D.bezelInR, D.bezelTop]], [[D.bezelInR, D.bezelTop], [D.bezelInR, D.rehautZ]]]), F.polished));
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelInR, D.caseTop], [D.tabR, D.caseTop], [D.tabR, D.tabEdgeZ], [D.bezelInR, D.bezelInZ], [D.bezelInR, D.caseTop]]]), M.polished));
  return { group };
}

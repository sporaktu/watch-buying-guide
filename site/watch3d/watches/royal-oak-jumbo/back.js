import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBack({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.backOpenR, D.backZ], [D.backFaceMid, D.backZ]], [[D.backMid, D.backBandZ], [D.backMid, D.caseUnder]]]), F.brushed));
  return { group };
}

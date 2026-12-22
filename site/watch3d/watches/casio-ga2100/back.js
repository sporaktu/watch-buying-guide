import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBack({ M }) {
  const group = new THREE.Group(); group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.domeR, D.backZ], [D.plateR, D.plateFace], [D.plateR, 0.2]]]), M.brushed));
  return { group };
}

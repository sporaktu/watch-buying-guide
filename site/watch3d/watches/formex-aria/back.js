import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// placeholder: a disc of the part's size
export async function buildBack({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backY, D.backZ], [D.backY, D.backPlateZ], [0, D.backPlateZ]]]), F.ti));
  return { group };
}

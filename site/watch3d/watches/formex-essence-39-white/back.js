// Placeholder: a disc of the part's size.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBack({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backPlateX, D.backZ], [D.backPlateX, 0.2], [0, 0.2]]]), M.satin));
  return { group };
}

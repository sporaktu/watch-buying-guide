// PLACEHOLDER: a plain solid of the part's size, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backEdgeR, D.backZ], [D.backR, 0], [0, 0]]]), M.satin));
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// PLACEHOLDER: a plain disc of the right size, until the part is built.
export async function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR, D.backZ], [D.backR, 0.2], [0, 0.2]]]), M.satin));
  return { group };
}

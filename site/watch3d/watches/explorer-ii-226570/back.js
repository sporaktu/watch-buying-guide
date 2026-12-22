import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Placeholder: a plain disc of the part's size.
export async function buildBack({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR, D.backZ], [D.backR, 0.2], [0, 0.2]]]), M.brushed));
  return { group };
}

// Placeholder, replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[1e-4, D.backZ], [D.backR, D.backZ]], [[D.backR, D.backZ], [D.backR, 0]], [[D.backR, 0], [1e-4, 0]]]), M.brushed));
  return { group };
}

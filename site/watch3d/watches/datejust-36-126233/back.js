// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR - 1, D.backZ], [D.backR, 0.2], [0, 0.2]]]), M.satin));
  return { group };
}

// Placeholder: a disc of the part's size.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bezelFootZ], [D.bezelOut, D.bezelFootZ], [D.bezelOut, D.dialZ + 0.3], [0, D.dialZ + 0.3]]]), M.polished));
  return { group };
}

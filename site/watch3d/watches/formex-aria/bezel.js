import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// placeholder: a disc of the part's size
export async function buildBezel({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bezelZ0], [D.bezelTopR, D.bezelZ0], [D.bezelTopR, D.dialZ + 1.2], [0, D.dialZ + 1.2]]]), F.ti));
  return { group };
}

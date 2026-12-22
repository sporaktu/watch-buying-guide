import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// placeholder: a disc of the part's size
export async function buildDial({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 2.1], [D.dialR, 2.1], [D.dialR, D.dialZ], [0, D.dialZ]]]), F.dial));
  return { group };
}

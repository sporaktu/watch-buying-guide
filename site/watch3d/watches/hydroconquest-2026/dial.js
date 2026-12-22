// PLACEHOLDER, to be replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.dialZ], [D.dialR, D.dialZ], [D.dialR, D.toothZ1 + 0.1], [0, D.toothZ1 + 0.1]]]), M.ink));
  return { group };
}

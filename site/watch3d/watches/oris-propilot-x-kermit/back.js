// Placeholder: a plain disc of the right size, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBack({ M, F }) {
  const group = new THREE.Group();
  group.name = 'back';
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR, D.backZ]], [[D.backR, D.backZ], [D.backR, 0]], [[D.backR, 0], [0, 0]]]), F.ti));
  return { group };
}

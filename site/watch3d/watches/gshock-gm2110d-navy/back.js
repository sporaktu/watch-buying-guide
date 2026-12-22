// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBack({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.domeR, D.backZ], [17, D.plateZ], [17, 0]]]), F.brushed));
  return { group };
}

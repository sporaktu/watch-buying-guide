// PLACEHOLDER: a plain body of the right size, until the real part replaces it.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildMovement({ F }) {
  const group = new THREE.Group();
  const ring = (r, z0, z1, mat) => group.add(new THREE.Mesh(lathe([[[0, z0], [r, z0], [r, z1], [0, z1]]]), mat));
  ring(D.moveR, -D.moveFace + 0.5, 0.4, F.steel);
  return { group };
}

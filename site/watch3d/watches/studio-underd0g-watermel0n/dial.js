// PLACEHOLDER: a plain body of the right size, until the real part replaces it.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildDial({ F }) {
  const group = new THREE.Group();
  const ring = (r, z0, z1, mat) => group.add(new THREE.Mesh(lathe([[[0, z0], [r, z0], [r, z1], [0, z1]]]), mat));
  ring(D.ringR, D.plateZ - 0.25, D.plateZ, new THREE.MeshStandardMaterial({ color: 0xd1696e, roughness: 0.6 }));
  return { group };
}

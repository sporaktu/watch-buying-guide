// Placeholder: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.flankR, 0], [D.flankR, D.flankTop], [0, D.flankTop]]]), F.blast));
  return { group };
}

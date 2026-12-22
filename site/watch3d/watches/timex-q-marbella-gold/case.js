// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ gold }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.boreR, 0], [16.5, 0], [16.5, D.caseTop], [D.boreR, D.caseTop]]]), gold.polished));
  return { group };
}

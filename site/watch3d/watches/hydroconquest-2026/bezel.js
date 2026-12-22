// PLACEHOLDER, to be replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.toothZ1], [0, D.toothZ1]]]), M.polished));
  return { group, ring: group };
}

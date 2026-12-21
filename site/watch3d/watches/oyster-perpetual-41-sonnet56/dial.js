import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Placeholder.
export async function buildDial({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.dialZ - 0.3], [D.dialR, D.dialZ - 0.3], [D.dialR, D.dialZ], [0, D.dialZ]]]), M.brushed));
  return { group };
}

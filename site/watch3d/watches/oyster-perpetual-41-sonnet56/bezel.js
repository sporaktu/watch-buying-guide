import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Placeholder.
export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelTop], [0, D.bezelTop]]]), M.brushed));
  return { group };
}

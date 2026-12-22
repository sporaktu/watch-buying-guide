import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
// PLACEHOLDER
export function buildBack({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.backEdgeZ], [D.backR, D.backEdgeZ], [D.backR, D.underZ], [0, D.underZ]]]), F.tiPolished));
  return { group };
}

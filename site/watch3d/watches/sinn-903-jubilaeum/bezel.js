import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
// PLACEHOLDER
export function buildBezel({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.dialZ-0.3], [0, D.dialZ-0.3]]]), F.tiPolished));
  return { group };
}

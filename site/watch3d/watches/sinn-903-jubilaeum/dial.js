import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
// PLACEHOLDER
export function buildDial({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.dialZ-0.2], [D.dialR, D.dialZ-0.2], [D.dialR, D.dialZ], [0, D.dialZ]]]), F.dial));
  return { group };
}

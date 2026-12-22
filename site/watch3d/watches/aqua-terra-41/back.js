// Placeholder: the ring and the glass.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.backWallR, D.plateZ], [D.backWallR, D.backRingZ], [D.backScallopR, D.backRingZ], [D.backR, -0.4], [D.backR, 0.3]]]), M.polished));
  return { group };
}

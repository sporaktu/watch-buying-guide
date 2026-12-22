import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildMovement({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bridgeZ], [D.moveR, D.bridgeZ], [D.moveR, D.moveTop], [0, D.moveTop]]]), M.brushed));
  return { group };
}

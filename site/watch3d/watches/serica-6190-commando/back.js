// Placeholder: a plain lid, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildBack({ M }) {
  const group = new THREE.Group();
  group.name = 'back';
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.lidR, D.backZ], [D.backR, 0.2]]]), M.brushed));
  return { group };
}

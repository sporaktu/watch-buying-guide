// Placeholder for back.js — replaced by Back Builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildBack({ M }) {
  const group = new THREE.Group();
  group.name = 'back';
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR, D.backZ], [D.backR, 0], [0, 0]]]), M.brushed));
  return { group };
}

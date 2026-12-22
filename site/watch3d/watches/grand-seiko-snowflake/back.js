// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBack({ F }) {
  const group = new THREE.Group();
  group.name = 'back';
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR, D.backZ], [D.backR, D.footZ], [0, D.footZ]]]), F.tiSatin));
  return { group };
}

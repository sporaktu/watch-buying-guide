// Placeholder: a plain disc where this part will be.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildBack({ M }) {
  const group = new THREE.Group();
  group.name = 'back';
  group.add(new THREE.Mesh(lathe([[[0, -1.38], [14.85, -1.38]], [[14.85, -1.38], [14.85, -0.02]], [[14.85, -0.02], [0, -0.02]]]), M.satin));
  return { group };
}

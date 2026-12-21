import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeGold } from './finish.js';
// Placeholder.
export async function buildDial({ M }) {
  const group = new THREE.Group();
  group.name = 'dial';
  group.add(new THREE.Mesh(lathe([[[0, D.discZ - 0.2], [D.dialR, D.discZ - 0.2], [D.dialR, D.dialZ], [0, D.dialZ]]]), makeGold(M).brushed));
  return { group };
}

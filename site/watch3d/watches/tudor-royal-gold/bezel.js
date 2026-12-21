import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeGold } from './finish.js';
// Placeholder.
export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([[[D.ringR0, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelBandZ], [D.bezelFaceR0, D.bezelTop], [D.ringR0, D.ringZ]]]), makeGold(M).polished));
  return { group };
}

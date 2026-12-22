// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelInnerR, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelTurnR, D.bezelTurnZ], [D.bezelCrestR, D.bezelTop], [D.bezelInnerR, D.bezelTop]]]), F.bezel));
  return { group };
}

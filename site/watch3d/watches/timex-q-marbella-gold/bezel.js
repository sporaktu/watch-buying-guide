// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ gold }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelR0, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelTop], [D.bezelR0, D.bezelTop]]]), gold.polished));
  return { group };
}

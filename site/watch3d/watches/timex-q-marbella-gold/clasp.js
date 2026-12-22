// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export async function buildClasp({ gold }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 13, 2.6), gold.polished);
  m.position.set(0, (BAND.head - BAND.head6) / 2, solveBand().claspZ - 0.6);
  group.add(m);
  return { group };
}

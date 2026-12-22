// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export async function buildClasp({ F }) {
  const L = solveBand(), group = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 2.28), F.mirror);
  m.position.set(0, 0, L.seam[1]); group.add(m);
  return { group };
}

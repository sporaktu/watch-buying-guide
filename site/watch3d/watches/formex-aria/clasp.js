import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

// placeholder: a box at the loop's seam
export async function buildClasp({ F }) {
  const { L } = solveBand(), group = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(20, 2 * BAND.head, 2.6), F.ti);
  m.position.set(0, L.seam[0], L.seam[1]);
  group.add(m);
  return { group };
}

// Placeholder: a box across the seam of the loop.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ M }) {
  const group = new THREE.Group(), { L } = solveBand(), m = new THREE.Mesh(new THREE.BoxGeometry(18, 2 * BAND.head, 2.6), M.brushed);
  m.position.set(0, L.seam[0], L.seam[1]); group.add(m);
  return { group };
}

// PLACEHOLDER, to be replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ M }) {
  const group = new THREE.Group(), { halves } = solveBand();
  const box = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 3), M.brushed);
  box.position.set(0, halves[0].seam[0], halves[0].seam[1]);
  group.add(box);
  return { group };
}

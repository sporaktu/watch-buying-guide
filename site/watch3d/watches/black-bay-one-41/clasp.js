// PLACEHOLDER: a plain box across the seam, until the clasp is built.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export async function buildClasp({ M }) {
  const group = new THREE.Group(), [y, z] = solveBand().L.seam;
  const box = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 3), M.brushed);
  box.position.set(0, y, z);
  group.add(box);
  return { group };
}

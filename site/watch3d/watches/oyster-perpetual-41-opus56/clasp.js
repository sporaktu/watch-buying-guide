import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export async function buildClasp({ M }) {
  const group = new THREE.Group();
  const { L } = solveBand();
  const box = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 3), M.brushed);
  box.position.set(0, L.seam[0], L.seam[1]);
  group.add(box);
  return { group };
}

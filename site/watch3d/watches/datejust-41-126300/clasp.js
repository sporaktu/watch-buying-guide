// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ M }) {
  const { halves, tilt } = solveBand(), group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 3), M.brushed);
  m.position.set(0, ...halves[0].seam);
  m.rotation.x = tilt;
  group.add(m);
  return { group };
}

// Placeholder: a plate across the seam.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ M }) {
  const { halves, tilt } = solveBand(), group = new THREE.Group(), seam = halves[0].seam;
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head - 3, 3.4), M.brushed);
  m.position.set(0, seam[0], seam[1]); m.rotation.x = tilt; group.add(m);
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { solveBand } from './band.js';

// Placeholder: a box at the loop's seam.
export async function buildClasp({ M }) {
  const group = new THREE.Group(), seam = solveBand().halves[0].seam;
  const box = new THREE.Mesh(new THREE.BoxGeometry(16, 33, 3), M.brushed);
  box.position.set(0, seam[0], seam[1]);
  group.add(box);
  return { group };
}

// Placeholder: a box where the clasp will lie.
import * as THREE from '../../vendor/three.module.js';
import { CLASP, solveBand } from './band.js';

export async function buildClasp({ M }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const box = new THREE.Mesh(new THREE.BoxGeometry(CLASP.width, CLASP.y1 - CLASP.y0, 3), M.satin);
  box.position.set(0, (CLASP.y0 + CLASP.y1) / 2, solveBand().L.seam[1]);
  group.add(box);
  return { group };
}

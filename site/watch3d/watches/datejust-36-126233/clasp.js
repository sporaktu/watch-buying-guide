// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { CLASP, solveBand } from './band.js';

export function buildClasp({ M }) {
  const group = new THREE.Group(), { L } = solveBand();
  const m = new THREE.Mesh(new THREE.BoxGeometry(CLASP.width, 32, 1.4), M.brushed);
  m.position.set(0, L.seam[0], L.seam[1] - 1.0);
  group.add(m);
  return { group };
}

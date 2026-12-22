// PLACEHOLDER, to be replaced by the clasp builder.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ F }) {
  const g = new THREE.Group(), { L } = solveBand(), P = L.pins[L.pins.length - 1];
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * P[0], 2 * BAND.r), F.brushed);
  m.position.z = (P[1] + L.seam[1]) / 2; g.add(m);
  return { group: g };
}

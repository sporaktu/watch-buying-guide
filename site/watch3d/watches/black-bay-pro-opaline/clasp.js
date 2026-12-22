// Placeholder, replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';
export function buildClasp({ M }) {
  const group = new THREE.Group(), { clasp } = solveBand();
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.claspWidth, BAND.claspSpan, 3), M.brushed);
  m.position.set(0, clasp.yc, clasp.zPin - 1); group.add(m);
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

// PLACEHOLDER
export function buildClasp({ M }) {
  const { clasp } = solveBand(), group = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(2 * BAND.coverHalf, BAND.cover, 3.2), M.brushed);
  const c = Math.cos(clasp.heading), s = Math.sin(clasp.heading), m = clasp.length / 2;
  box.position.set(0, clasp.at[0] + m * c, clasp.at[1] + m * s); box.rotation.x = clasp.heading; group.add(box);
  return { group };
}

// PLACEHOLDER: a plain bar across the seam. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ M, S = {} }) {
  const group = new THREE.Group(), z = solveBand().L.seam[1];
  group.add(new THREE.Mesh(new THREE.BoxGeometry(BAND.coverWidth, BAND.cover12 + BAND.cover6, BAND.coverHigh).translate(0, (BAND.cover12 - BAND.cover6) / 2, z), S.brushed || M.brushed));
  return { group };
}

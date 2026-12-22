// STAND-IN: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ M }) {
  const { L } = solveBand(), group = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, BAND.head * 2 - 2, 4), M.brushed); b.position.set(0, 0, L.seam[1]); group.add(b);
  return { group };
}

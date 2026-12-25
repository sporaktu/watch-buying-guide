import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ F }) {      // placeholder
  const group = new THREE.Group(), { L } = solveBand(), box = new THREE.Mesh(new THREE.BoxGeometry(BAND.coverWidth, 2 * BAND.head, 3), F.tiMirror);
  box.position.set(0, L.seam[0], L.seam[1] - 4);
  group.add(box);
  return { group };
}

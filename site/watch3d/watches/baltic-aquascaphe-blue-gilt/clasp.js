// PLACEHOLDER: replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { CLASP, solveBand } from './dims.js';
export function buildClasp({ M, F, report }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(CLASP.width, CLASP.len, 4), M.brushed); const S = solveBand(); m.position.set(0, S.clasp.y, S.clasp.z); group.add(m);
  return { group };
}

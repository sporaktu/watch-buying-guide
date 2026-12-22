// PLACEHOLDER: a plain plate for each row of wire.
import * as THREE from '../../vendor/three.module.js';
import { BRACELET, solveBand } from './band.js';
export { BRACELET };

export function buildBracelet({ F, S = solveBand(), report = {} }) {
  report.bracelet = S.checked;
  const group = new THREE.Group(); group.name = 'bracelet';
  for (const u of S.rowU) for (const v of [u, 2 * S.half - u]) {
    const q = S.loop(v), g = new THREE.BoxGeometry(S.o.width, S.o.row - 0.1, S.o.thick);
    g.rotateX(Math.atan2(q.T[1], q.T[0])); g.translate(0, q.P[0], q.P[1]);
    group.add(new THREE.Mesh(g, F && F.satin));
  }
  return { group };
}

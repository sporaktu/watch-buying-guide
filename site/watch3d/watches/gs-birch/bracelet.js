// PLACEHOLDER: the real loop, solved and reported, with a plain bar for each link. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, solveBand, bandWidth } from './band.js';
export { BAND as BRACELET } from './band.js';
export function buildBracelet({ M, S = {}, report }) {
  const group = new THREE.Group(), { L, failures, summary } = solveBand();
  reportLoop(report, 'bracelet', failures);
  if (report) report.bracelet = summary;
  for (const side of [0, 1]) {
    const half = new THREE.Group();
    half.rotation.z = side ? Math.PI : 0;
    for (let k = 0; k < BAND.segments; k++) {
      const a = L.pins[k], b = L.pins[k + 1], m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k]), BAND.pitch - 0.2, BAND.thickness), S.brushed || M.brushed);
      m.position.set(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); m.rotation.x = L.heading[k];
      half.add(m);
    }
    group.add(half);
  }
  return { group };
}

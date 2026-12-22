// PLACEHOLDER: the solved loop is real, the links are plain bars, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, solveBand, bandWidth, pitchOf } from './band.js';
export { BAND as BRACELET } from './band.js';
export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  const group = new THREE.Group();
  for (let k = 0; k < L.heading.length; k++) {
    const p = pitchOf(k), a = L.pins[k], b = L.pins[k + 1], box = new THREE.BoxGeometry(bandWidth(L.s[k]), p - 0.3, BAND.thickness);
    for (const side of [1, -1]) {
      const m = new THREE.Mesh(box, M.brushed);
      m.position.set(0, side * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); m.rotation.x = side * L.heading[k]; group.add(m);
    }
  }
  return { group };
}

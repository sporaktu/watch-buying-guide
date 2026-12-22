// Placeholder: solves and reports the real loop; the links are plain blocks.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, bandWidth, solveBand } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ M, report }) {
  const { halves, failures, summary } = solveBand();
  if (report) report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  const group = new THREE.Group();
  halves.forEach((L, h) => {
    const half = new THREE.Group(); half.rotation.z = h * Math.PI;
    L.heading.forEach((a, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k]), BAND.pitch - 0.3, 3), M?.brushed), p = L.pins[k], q = L.pins[k + 1]; m.position.set(0, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); m.rotation.x = a; half.add(m); });
    group.add(half);
  });
  return { group };
}

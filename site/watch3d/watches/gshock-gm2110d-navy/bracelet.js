// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { solveBand, bandWidth, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, F, report }) {
  const S = solveBand(), group = new THREE.Group();
  if (report) {
    report.bracelet = S.summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...S.failures.map(f => `bracelet: ${f}`));
  }
  for (const [side, turn] of [[S.s12, 0], [S.s6, Math.PI]]) {
    const half = new THREE.Group();
    half.rotation.z = turn;
    for (let k = 0; k < side.N; k++) {
      const [y, z] = side.pins[k], h = side.heading[k], m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(5.3 + k * BAND.pitch), 10, 2 * BAND.r), F && F.brushed);
      m.position.set(0, y + Math.cos(h) * 5.3, z + Math.sin(h) * 5.3); m.rotation.x = h; half.add(m);
    }
    group.add(half);
  }
  return { group };
}

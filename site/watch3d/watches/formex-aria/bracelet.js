import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

// placeholder: solves and reports the real loop, draws a box a link
export function buildBracelet({ M, F, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  for (const half of [1, -1]) for (let k = 0; k < BAND.segments; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2 * BAND.half[k + 1], BAND.pitch - 0.1, 2.6), F && F.ti), a = L.pins[k], b = L.pins[k + 1];
    m.position.set(0, half * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); m.rotation.x = half * L.heading[k];
    group.add(m);
  }
  return { group };
}

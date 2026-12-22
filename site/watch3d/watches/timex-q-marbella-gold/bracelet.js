// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report, gold }) {
  const { L12, L6, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  for (const [L, turned] of [[L12, false], [L6, true]]) {
    const half = new THREE.Group();
    if (turned) half.rotation.z = Math.PI;
    for (let k = 0; k < L.pins.length - 1; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(16, BAND.pitch - 0.4, 2.8), gold && gold.polished);
      m.position.set(0, (L.pins[k][0] + L.pins[k + 1][0]) / 2, (L.pins[k][1] + L.pins[k + 1][1]) / 2);
      m.rotation.x = L.heading[k];
      half.add(m);
    }
    group.add(half);
  }
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { solveBand, linkWidth, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  for (const half of [1, -1]) {
    const side = new THREE.Group();
    if (half < 0) side.rotation.z = Math.PI;
    for (let k = 0; k < BAND.segments; k++) {
      const g = new THREE.BoxGeometry(linkWidth(k, BAND.pitch / 2), BAND.pitch - 0.1, 3.2);
      g.translate(0, BAND.pitch / 2 + 1.15, 0.25);
      const m = new THREE.Mesh(g, M && M.brushed);
      m.position.set(0, L.pins[k][0], L.pins[k][1]);
      m.rotation.x = L.heading[k];
      side.add(m);
    }
    group.add(side);
  }
  return { group };
}

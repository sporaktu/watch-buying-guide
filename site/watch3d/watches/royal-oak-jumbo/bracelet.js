import * as THREE from '../../vendor/three.module.js';
import { BAND, bandWidth, solveBand } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ F, report } = {}) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  L.heading.forEach((h, k) => {
    for (const side of [1, -1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth((k + 0.5) * BAND.pitch), BAND.pitch - 0.35, 2.3), F && F.polished);
      const a = L.pins[k], b = L.pins[k + 1];
      m.position.set(0, side * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); m.rotation.x = side * h; group.add(m);
    }
  });
  return { group };
}

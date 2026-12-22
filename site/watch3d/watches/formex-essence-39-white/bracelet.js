// Placeholder: the real loop solved and reported, plain boxes for links.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND, widthOf } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) { report.bracelet = summary; if (!Array.isArray(report.warnings)) report.warnings = []; report.warnings.push(...failures.map(f => `bracelet: ${f}`)); }
  const group = new THREE.Group(); group.name = 'bracelet';
  for (let k = 0; k < BAND.segments; k++) for (const half of [0, Math.PI]) {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(widthOf(k * BAND.pitch), BAND.pitch - 0.3, 2.6), M && M.brushed), a = L.pins[k], b = L.pins[k + 1];
    m.position.set(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); m.rotation.x = L.heading[k]; g.rotation.z = half; g.add(m); group.add(g);
  }
  return { group };
}

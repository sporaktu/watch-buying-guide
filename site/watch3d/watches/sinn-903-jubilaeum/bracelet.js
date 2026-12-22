import * as THREE from '../../vendor/three.module.js';
import { BAND, bandWidth, solveBand } from './band.js';
// PLACEHOLDER
export const BRACELET = BAND;
export function buildBracelet({ F, report } = {}) {
  const { L, failures, summary } = solveBand(), group = new THREE.Group();
  group.name = 'bracelet';
  if (report) { report.bracelet = summary; report.warnings = report.warnings || []; report.warnings.push(...failures.map(f => `bracelet: ${f}`)); }
  L.pins.slice(0, -1).forEach((p, k) => { for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k]), BAND.pitch - 0.3, 3.1), F && F.tiPolished), q = L.pins[k + 1];
    m.position.set(0, s * (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); m.rotation.x = s * L.heading[k]; group.add(m);
  } });
  return { group };
}

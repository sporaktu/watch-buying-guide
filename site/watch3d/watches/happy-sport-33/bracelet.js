// Placeholder: the bracelet; it solves and reports the real loop.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export const BRACELET = BAND;
export function buildBracelet({ metals, model, report } = {}) {
  const S = solveBand(), group = new THREE.Group(); group.name = 'bracelet';
  if (report) { report.bracelet = { ...S.summary, failures: S.failures }; (report.warnings ||= []).push(...S.failures.map((t) => `bracelet: ${t}`)); }
  for (const q of [...S.outer, ...S.centre]) for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(12, Math.hypot(q.B[0] - q.A[0], q.B[1] - q.A[1]), 3), metals && metals(model).body.polished);
    m.position.set(0, s * (q.A[0] + q.B[0]) / 2, (q.A[1] + q.B[1]) / 2); m.rotation.x = s * q.heading; group.add(m);
  }
  return { group };
}
export default { buildBracelet };

// STAND-IN: one plain block a row along the solved loop, so the page runs before this part is built.
import * as THREE from '../../vendor/three.module.js';
import { BAND, bandWidth, solveBand } from './band.js';

/** The written figures, for tools/watch3d-loopcheck.mjs: the same object solveBand() reads. */
export const BRACELET = BAND;

export function buildBracelet({ M = null, F = null, report = {} } = {}) {
  const group = new THREE.Group(), { L, failures, summary } = solveBand();
  report.bracelet = summary;
  (report.warnings ??= []).push(...failures.map(f => `bracelet: ${f}`));
  const mat = F ? F.flank : M ? M.brushed : new THREE.MeshBasicMaterial();
  for (const half of [0, 1]) {
    const g = new THREE.Group();
    g.rotation.z = half * Math.PI;
    for (let k = 0; k < BAND.segments; k++) {
      const [y0, z0] = L.pins[k], [y1, z1] = L.pins[k + 1];
      const link = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k]), BAND.pitch - BAND.seam, BAND.thicknessUp + BAND.thicknessDown), mat);
      link.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2);
      link.rotation.x = Math.atan2(z1 - z0, y1 - y0);
      g.add(link);
    }
    group.add(g);
  }
  return { group };
}

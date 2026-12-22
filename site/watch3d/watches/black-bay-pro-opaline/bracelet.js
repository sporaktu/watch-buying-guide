// Placeholder, replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { solveBand, BAND } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ M, report }) {
  const band = solveBand(BRACELET);
  report.bracelet = band.summary;
  reportLoop(report, 'bracelet', band.failures);
  const group = new THREE.Group();
  for (const [s, h] of [[1, 12], [-1, 6]]) for (const [y, z] of band.halves[h].L.pins) { const m = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 3), M && M.brushed); m.position.set(0, s * y, z); group.add(m); }
  return { group };
}

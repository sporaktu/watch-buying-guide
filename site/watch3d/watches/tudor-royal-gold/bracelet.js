import * as THREE from '../../vendor/three.module.js';
import { solveBand, bandWidth, BAND } from './band.js';

export const BRACELET = BAND;

// Placeholder: one box per steel segment.
export function buildBracelet({ M, report }) {
  const { L12, L6, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  for (const [L, turn] of [[L12, 0], [L6, Math.PI]]) {
    const half = new THREE.Group();
    half.rotation.z = turn;
    for (let k = 1; k < L.pins.length - 1; k += 2) {
      const [a, b] = [L.pins[k], L.pins[k + 1]];
      const m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k]), 6.5, 3), M && M.brushed);
      m.position.set(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      m.rotation.x = Math.atan2(b[1] - a[1], b[0] - a[0]);
      half.add(m);
    }
    group.add(half);
  }
  return { group };
}

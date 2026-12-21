// Placeholder: the solved loop's figures in the report, and a box at every link.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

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
  for (const side of [1, -1]) L.heading.slice(0, BAND.segments).forEach((h, k) => {
    const [a, b] = [L.pins[k], L.pins[k + 1]];
    const box = new THREE.Mesh(new THREE.BoxGeometry(16, 9.9, 3), M.brushed);
    box.position.set(0, side * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    box.rotation.x = side * h;
    group.add(box);
  });
  return { group };
}

import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const { halves, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  halves.forEach((L, h) => L.heading.forEach((a, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 3), M && M.brushed), s = h ? -1 : 1, c = [0, 1].map(i => (L.pins[k][i] + L.pins[k + 1][i]) / 2);
    m.position.set(0, s * c[0], c[1]); m.rotation.x = s * a; group.add(m);
  }));
  return { group };
}

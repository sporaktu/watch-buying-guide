// Placeholder.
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
  halves.forEach((L, h) => {
    const half = new THREE.Group();
    half.rotation.z = h * Math.PI;
    L.pins.slice(0, -1).forEach((p, k) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(18, BAND.pitch - 0.3, 3), M && M.brushed);
      m.position.set(0, p[0] + Math.cos(L.heading[k]) * BAND.pitch / 2, p[1] + Math.sin(L.heading[k]) * BAND.pitch / 2);
      m.rotation.x = L.heading[k];
      half.add(m);
    });
    group.add(half);
  });
  return { group };
}

// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ F, report }) {
  const { L, failures, summary } = solveBand(), group = new THREE.Group();
  group.name = 'bracelet';
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map((f) => `bracelet: ${f}`));
  }
  for (let k = 0; k < L.heading.length; k++) for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthLug, BAND.pitch - 0.3, 2.4), F && F.tiSatin);
    m.position.set(0, s * (L.pins[k][0] + L.pins[k + 1][0]) / 2, (L.pins[k][1] + L.pins[k + 1][1]) / 2);
    m.rotation.x = s * L.heading[k];
    group.add(m);
  }
  return { group };
}

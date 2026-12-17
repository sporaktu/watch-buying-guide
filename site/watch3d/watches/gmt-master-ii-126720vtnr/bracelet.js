// Placeholder for bracelet.js — already solves and reports the real loop synchronously (Node-safe).
// Replaced by Bracelet Builder.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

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
  const mat = M && M.brushed;
  const box = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthLug, 10, BAND.thicknessUp + BAND.thicknessDown), mat);
  box.position.set(0, L.pins[0][0], L.pins[0][1]);
  group.add(box);
  return { group, loop: L };
}

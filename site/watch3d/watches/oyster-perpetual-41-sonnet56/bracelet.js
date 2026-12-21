import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

// Placeholder: solves and reports the real loop (not async: the loop check runs it in node with no M).
export function buildBracelet({ M, report }) {
  const { failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map((f) => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  group.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 1), M && M.brushed));
  return { group };
}

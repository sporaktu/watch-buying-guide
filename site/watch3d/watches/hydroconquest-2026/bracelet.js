// PLACEHOLDER, to be replaced by the real part. The loop it reports is the real one.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const { failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 1), M && M.brushed);
  box.position.y = 28; group.add(box);
  return { group };
}

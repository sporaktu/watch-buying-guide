// PLACEHOLDER: the Oyster bracelet's links and end links. It already solves and checks the loop (band.js), so
// tools/watch3d-loopcheck.mjs gives a real verdict; the links themselves are not built yet.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ report }) {
  const { failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
    report.warnings.push('bracelet: placeholder, not built yet');
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  return { group };
}

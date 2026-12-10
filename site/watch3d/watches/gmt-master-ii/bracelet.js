// STUB: links and end links of the Jubilee bracelet. The agent building this part replaces the whole file; the exports'
// names and what they return stay. BRACELET and report.bracelet are what tools/watch3d-loopcheck.mjs reads.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (failures.length) { if (!Array.isArray(report.warnings)) report.warnings = []; report.warnings.push(...failures.map(f => `bracelet: ${f}`)); }
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  return { group, loop: L };
}

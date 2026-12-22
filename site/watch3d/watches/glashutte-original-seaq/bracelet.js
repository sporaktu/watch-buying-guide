// PLACEHOLDER: a box at every pin of the solved chain, to be replaced by the real links. It runs in node without M.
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
  for (const H of L ? L.halves : []) {
    for (const p of H.pins) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(18, 3, 3), M && M.brushed);
      box.position.set(0, H.side ? -p[0] : p[0], p[1]);
      group.add(box);
    }
  }
  return { group };
}

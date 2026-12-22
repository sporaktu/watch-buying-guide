import * as THREE from '../../vendor/three.module.js';
import { BAND, bandHalf, solveBand } from './band.js';
import { reportLoop } from '../../kit/loop.js';

export const BRACELET = BAND;

// PLACEHOLDER: a box for every piece, on the real solved loop.
export function buildBracelet({ M = {}, report = null } = {}) {
  const { up, down, failures, summary } = solveBand(BRACELET), group = new THREE.Group();
  if (report) report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  for (const [H, turn] of [[up, 0], [down, Math.PI]]) {
    const half = new THREE.Group(); half.rotation.z = turn; group.add(half);
    for (const p of H?.pieces || []) {
      const long = p.y1 - p.y0, box = new THREE.Mesh(new THREE.BoxGeometry(2 * bandHalf(p.s + 2) * (p.kind === 'link' ? 1 : 0.55), long, 3.2), M.brushed);
      const mid = (p.y0 + p.y1) / 2; box.position.set(0, p.at[0] + mid * Math.cos(p.heading) - 0.5 * Math.sin(p.heading), p.at[1] + mid * Math.sin(p.heading) + 0.5 * Math.cos(p.heading)); box.rotation.x = p.heading; half.add(box);
    }
  }
  return { group };
}

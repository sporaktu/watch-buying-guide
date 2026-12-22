// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { BAND, bandWidth, solveBand } from './band.js';
import { reportLoop } from '../../kit/loop.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const L = solveBand(), group = new THREE.Group();
  if (report) { report.bracelet = L.summary; for (const f of L.failures) report.warnings.push(`bracelet: ${f}`); }
  if (!M) return { group };
  for (const side of [0, 1]) {
    const half = new THREE.Group(); half.rotation.z = side * Math.PI; group.add(half);
    L.len.forEach((l, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k] + l / 2), l - 0.2, 2.28), M.brushed), h = L.heading[k]; m.position.set(0, (L.pins[k][0] + L.pins[k + 1][0]) / 2, (L.pins[k][1] + L.pins[k + 1][1]) / 2); m.rotation.x = h; half.add(m); });
  }
  return { group };
}

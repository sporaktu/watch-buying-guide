// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, checkBracelet, frameOf } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ F, report }) {
  const group = new THREE.Group(), { failures, solved, summary } = checkBracelet();
  report.bracelet = summary; reportLoop(report, 'bracelet', failures);
  for (const s of [1, -1]) for (const l of solved.links.slice(0, -1)) {
    const g = new THREE.BoxGeometry(BAND.width, l.len - 0.2, 2.7), m = new THREE.Mesh(g, F ? F.metals.titanium.satin : undefined);
    m.position.set(0, s * l.at[0], l.at[1]); m.rotation.x = s * l.heading; group.add(m);
  }
  return { group };
}

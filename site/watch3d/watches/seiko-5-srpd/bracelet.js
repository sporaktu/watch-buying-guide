// STAND-IN: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, bandWidth, solveBand } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  report.bracelet = summary; reportLoop(report, 'bracelet', failures);
  const group = new THREE.Group();
  for (const side of [1, -1]) for (let k = 0; k < BAND.segments; k++) {
    const [y, z] = L.pins[k], a = L.heading[k], b = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k]), BAND.pitch - 0.2, BAND.thicknessUp * 2), M.brushed);
    const o = new THREE.Group(); b.position.y = BAND.pitch / 2; o.add(b); o.position.set(0, y, z); o.rotation.x = a;
    const h = new THREE.Group(); h.add(o); if (side < 0) h.rotation.z = Math.PI; group.add(h);
  }
  return { group };
}

// PLACEHOLDER: replaced by the part's builder. Already solves and reports the real loop.
import * as THREE from '../../vendor/three.module.js';
import { BAND, bandReport, edgeX, pieces, solveBand } from './dims.js';
export { BAND as BRACELET };
export function buildBracelet({ M, report }) {
  const group = new THREE.Group(), S = solveBand();
  for (const [name, L] of Object.entries(S.halves)) {
    const half = new THREE.Group(); half.name = 'half' + name; if (name === '6') half.rotation.z = Math.PI;
    for (const { j, row } of pieces(L.pins.length - 1)) {
      const w = row === 'A' ? 2 * edgeX((j + 0.5) * BAND.pitch) : 7, m = new THREE.Mesh(new THREE.BoxGeometry(w, BAND.pitch * 1.2, 2.4), M.brushed);
      const p = L.pins[j], a = L.heading[j]; m.position.set(0, p[0] + Math.cos(a) * BAND.pitch / 2, p[1] + Math.sin(a) * BAND.pitch / 2); m.rotation.x = a; half.add(m);
    }
    group.add(half);
  }
  report.bracelet = bandReport(S);
  return { group };
}

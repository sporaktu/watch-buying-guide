// Placeholder: every clip as a plain slab where the solved loop puts it.
import * as THREE from '../../vendor/three.module.js';
import { BRACELET, solveBand } from './band.js';
import { reportBand } from './band.js';
export { BRACELET };
export function buildBracelet({ M, report }) {
  const group = new THREE.Group(), L = solveBand();
  reportBand(report, L);
  for (const part of [L.A, L.C]) for (const [c, w] of [[part.block, BRACELET.blockWidth], ...part.clips.map(c => [c, BRACELET.width])]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, c.length - 0.07, BRACELET.thick), M.polished);
    m.position.set(0, c.mid[0], c.mid[1]); m.rotation.x = c.heading; group.add(m);
  }
  return { group };
}

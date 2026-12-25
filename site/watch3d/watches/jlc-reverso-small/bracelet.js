// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { solveBracelet, BRACELET } from './links.js';
export { BRACELET };
export function buildBracelet({ M, F, report }) {
  const B = solveBracelet(), group = new THREE.Group(); group.name = 'bracelet';
  if (report) { report.bracelet = { ...B.summary, failures: B.failures, pin0: B.L.pins[0], seam: B.L.seam, pins: B.L.pins.length, links: B.o.segments, length: B.half }; reportLoop(report, 'bracelet', B.failures); }
  for (const s of [1, -1]) for (const [y, z] of B.L.pins) { const o = new THREE.Mesh(new THREE.BoxGeometry(B.widthOf(0), 2, 2), (F && F.bright) || (M && M.polished)); o.position.set(0, s * y, z); group.add(o); }
  return { group };
}

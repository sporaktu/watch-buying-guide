// Stand-in: each link a plain block on the solved loop. Replaced by the bracelet's builder, who keeps the exports.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, blockProfile } from './band.js';
export const BRACELET = BAND;   // the written figures, for tools/watch3d-loopcheck.mjs
export function buildBracelet({ F, report }) {
  const group = new THREE.Group(); let L;
  try { L = solveBand(BRACELET); } catch (e) { report.bracelet = { failures: [e.message] }; (report.warnings = report.warnings || []).push(`bracelet: ${e.message}`); return { group }; }
  report.bracelet = L.summary; (report.warnings = report.warnings || []).push(...L.failures.map(f => `bracelet: ${f}`));
  for (const half of [0, 1]) {
    const h = new THREE.Group(); h.rotation.z = half * Math.PI;
    for (const l of L.links) {
      const s = new THREE.Shape(blockProfile(l).map(([y, z]) => new THREE.Vector2(y, z))), g = new THREE.ExtrudeGeometry(s, { depth: l.w0, bevelEnabled: false });
      g.translate(0, 0, -l.w0 / 2); g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));   // profile (y, z), width along x
      const m = new THREE.Mesh(g, F && F.satin); m.rotation.x = l.heading; m.position.set(0, l.A[0], l.A[1]); h.add(m);
    }
    group.add(h);
  }
  return { group };
}

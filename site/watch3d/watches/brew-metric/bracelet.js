// PLACEHOLDER: the links as bare extruded profiles, until their builder writes them. Runs in node without M or F.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, plateProfile, tongueProfile, widthAt } from './band.js';
export const BRACELET = { ...BAND };
export function buildBracelet({ F, report }) {
  const o = BRACELET, group = new THREE.Group();
  let B;
  try { B = solveBand(o); } catch (err) { B = { failures: [err.message], summary: { failures: [err.message], pin0: [...o.pin0] } }; }
  if (report) { report.bracelet = B.summary; (report.warnings || (report.warnings = [])).push(...B.failures.map(f => `bracelet: ${f}`)); }
  if (!B.up) return { group };
  for (const [H, down] of [[B.up, false], [B.down, true]]) for (let k = 0; k < H.n; k++) for (const [prof, w] of [[plateProfile(o), widthAt(k * o.pitch + 2, o)], [tongueProfile(o), o.tongue]]) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(prof.map(p => new THREE.Vector2(p[0], p[1]))), { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2); g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));   // (y, z, x)
    const m = new THREE.Matrix4().makeTranslation(0, ...H.pins[k]).multiply(new THREE.Matrix4().makeRotationX(H.heading[k]));
    g.applyMatrix4(down ? new THREE.Matrix4().makeRotationZ(Math.PI).multiply(m) : m);
    group.add(new THREE.Mesh(g, F ? F.polished : undefined));
  }
  return { group };
}

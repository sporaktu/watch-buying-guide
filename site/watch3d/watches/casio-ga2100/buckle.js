import * as THREE from '../../vendor/three.module.js';
import { solveStrap, STRAP } from './band.js';
export async function buildBuckle({ M }) {
  const group = new THREE.Group(), { P, F } = solveStrap().buckle, o = STRAP.frame;
  for (const [p, r] of [[P, o.pivotR], [F, o.t / 2]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, o.out * 2, 16), M.polished); m.rotation.z = Math.PI / 2; m.position.set(0, p[0], p[1]); group.add(m); }
  return { group };
}

// Stand-in. Replaced by the clasp's builder.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, blockProfile } from './band.js';
export async function buildClasp({ F }) {
  const group = new THREE.Group(), l = solveBand().head;
  for (const half of [0, 1]) { const h = new THREE.Group(); h.rotation.z = half * Math.PI; const g = new THREE.ExtrudeGeometry(new THREE.Shape(blockProfile(l).map(([y, z]) => new THREE.Vector2(y, z))), { depth: l.w1, bevelEnabled: false }); g.translate(0, 0, -l.w1 / 2); g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); const m = new THREE.Mesh(g, F.satin); m.rotation.x = l.heading; m.position.set(0, l.A[0], l.A[1]); h.add(m); group.add(h); }
  return { group };
}

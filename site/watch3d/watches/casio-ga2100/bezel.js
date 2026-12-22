import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildBezel({ F }) {
  const group = new THREE.Group(), q = D.oct, pts = [q[0], q[1], [q[1][0], -q[1][1]], [q[0][0], -q[0][1]], [-q[0][0], -q[0][1]], [-q[1][0], -q[1][1]], [-q[1][0], q[1][1]], [-q[0][0], q[0][1]]].reverse();
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path().absarc(0, 0, D.openR, 0, Math.PI * 2, true));
  const g = new THREE.ExtrudeGeometry(s, { depth: D.bezelTop - D.octFoot, bevelEnabled: false, curveSegments: 64 }); g.translate(0, 0, D.octFoot); group.add(new THREE.Mesh(g, F.resin));
  return { group };
}

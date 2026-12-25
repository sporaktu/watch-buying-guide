// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D, creaseZ, flankLowZ, smoothQuarter, CASE_Q } from './dims.js';
export function buildCase({ F, look }) {
  const group = new THREE.Group(), q = smoothQuarter(CASE_Q, 24), s = new THREE.Shape();
  const P = [...q.map((p) => [p.x, p.y]), [D.lugIn, D.endY], [-D.lugIn, D.endY], ...q.slice().reverse().map((p) => [-p.x, p.y])];
  const Q = [...P, ...P.slice().reverse().map(([x, y]) => [x, -y])];
  Q.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const hole = new THREE.Path(); hole.absarc(0, 0, 17, 0, 2 * Math.PI, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false });
  group.add(new THREE.Mesh(g, F.metals[look.shell].satin));
  return { group };
}

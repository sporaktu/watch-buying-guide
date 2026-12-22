// Stand-in: the case as a plain barrel. Replaced by the case's builder.
import * as THREE from '../../vendor/three.module.js';
import { D, caseEdgeX } from './dims.js';
export async function buildCase({ F }) {
  const group = new THREE.Group(), s = new THREE.Shape(), ys = []; for (let y = -D.endTopY; y <= D.endTopY + 1e-6; y += 0.5) ys.push(y);
  ys.forEach((y, i) => (i ? s.lineTo(caseEdgeX(y), y) : s.moveTo(caseEdgeX(y), y))); ys.reverse().forEach(y => s.lineTo(-caseEdgeX(y), y));
  const h = new THREE.Path(); h.absarc(0, 0, 16, 0, Math.PI * 2, true); s.holes.push(h);
  group.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: D.caseTop, bevelEnabled: false }), F.polished));
  const c = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 40), F.polished); c.rotation.z = Math.PI / 2; c.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); group.add(c);
  return { group };
}

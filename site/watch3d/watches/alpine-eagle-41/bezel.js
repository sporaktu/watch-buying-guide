// Stand-in. Replaced by the bezel's builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildBezel({ F, M }) {
  const group = new THREE.Group(), v = (r, z) => new THREE.Vector2(r, z);
  const l = new THREE.LatheGeometry([v(D.rehautR0, D.dialZ), v(D.rehautR1, D.glassUnder), v(D.bezelInnerR, D.bezelTop), v(D.bezelFlatR, D.bezelTop), v(D.bezelR, D.bezelEdgeZ), v(D.bezelR, D.bezelUnder), v(16, D.caseTop - 0.3)], 120); l.rotateX(Math.PI / 2); l.scale(1, 1, 1);
  const m = F.polished.clone(); m.side = THREE.DoubleSide; group.add(new THREE.Mesh(l, m));
  const g = new THREE.Mesh(new THREE.CircleGeometry(D.glassR, 90), M.crystal); g.name = 'crystal'; g.position.z = D.glassTop; group.add(g);
  return { group };
}

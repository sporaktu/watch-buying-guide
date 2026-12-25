// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D, ringOf, BEZEL_Q } from './dims.js';
export function buildBezel({ F, look }) {
  const group = new THREE.Group(), s = new THREE.Shape(ringOf(BEZEL_Q, 24).map((p) => new THREE.Vector2(p.x, p.y))), hole = new THREE.Path();
  hole.absarc(0, 0, D.bevelIn, 0, 2 * Math.PI, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false }); g.translate(0, 0, 5.6);
  group.add(new THREE.Mesh(g, F.bezels[look.bezel].top));
  return { group };
}

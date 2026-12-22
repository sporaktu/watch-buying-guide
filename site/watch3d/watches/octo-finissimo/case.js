// PLACEHOLDER, to be replaced by the case builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { Faces, circle } from './solid.js';
export function buildCase({ F }) {
  const g = new THREE.Group(), s = D.s0, X = D.flankX, Y = D.hoodY, f = new Faces();
  const loop = [[X, -(s - X)], [X, s - X], [s - Y, Y], [Y - s, Y], [-X, s - X], [-X, X - s], [Y - s, -Y], [s - Y, -Y]];
  f.face(loop.map(([x, y]) => [x, y, D.topZ]), [0, 0, 1], [0, 1, 0], { holes: [circle(18.6, 96, D.topZ)] });
  loop.forEach(([x, y], i) => { const [a, b] = loop[(i + 1) % 8], n = [b - y, x - a, 0]; f.face([[x, y, D.topZ], [a, b, D.topZ], [a, b, 0], [x, y, 0]], n, [0, 0, 1]); });
  g.add(f.mesh(F.brushed, 'case'));
  const c = new THREE.Mesh(new THREE.CylinderGeometry(D.crownBodyR, D.crownBodyR, D.crownX1 - D.crownX0, 32), F.polished);
  c.rotation.z = Math.PI / 2; c.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); g.add(c);
  return { group: g };
}

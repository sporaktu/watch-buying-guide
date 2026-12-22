// PLACEHOLDER, to be replaced by the back builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { Faces } from './solid.js';
export function buildBack({ F, M }) {
  const g = new THREE.Group(), f = new Faces();
  f.turned([[D.backOpenR, 0, 0, -1], [19.9, 0, 0, -1]]);
  g.add(f.mesh(F.brushed, 'plate'));
  const c = new THREE.Mesh(new THREE.CircleGeometry(D.backGlassR, 64), M.crystal); c.rotation.x = Math.PI; c.position.z = D.backGlassZ0; c.name = 'crystal back'; g.add(c);
  return { group: g };
}

// PLACEHOLDER, to be replaced by the bezel builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { Faces } from './solid.js';
export function buildBezel({ F, M }) {
  const g = new THREE.Group(), f = new Faces();
  f.turned([[D.bezelInR, D.bezelInZ, 0.26, 0.97], [D.bezelR, D.bezelZ1, 0.26, 0.97]], 128, { radial: true });
  f.turned([[D.bezelR, D.bezelZ1, 1, 0], [D.bezelR, D.octZ0, 1, 0]]);
  g.add(f.mesh(F.brushed, 'bezel'));
  const c = new THREE.Mesh(new THREE.CircleGeometry(D.glassR, 64), M.crystal); c.position.z = D.glassTop; c.name = 'crystal'; g.add(c);
  return { group: g };
}

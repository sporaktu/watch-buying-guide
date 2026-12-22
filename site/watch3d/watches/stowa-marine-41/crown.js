// PLACEHOLDER: plain shapes in the right places.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildCrown({ M, F, S }) {
  const group = new THREE.Group();
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  const g = lathe([D.crownLine.map(([x, r]) => [r, x])]); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2); g.translate(0, 0, D.crownZ); add(g, F.steel, 'crown');
  return { group };
}
